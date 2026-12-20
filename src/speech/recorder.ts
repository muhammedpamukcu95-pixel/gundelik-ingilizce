export class MicError extends Error {
  constructor(public reason: 'denied' | 'unavailable') {
    super(`microphone ${reason}`);
    this.name = 'MicError';
  }
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return undefined;
  return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));
}

/** Starts recording from the microphone. Audio stays in memory; it is never uploaded. */
export async function startRecording(): Promise<{ stop(): Promise<Blob> }> {
  const md = navigator.mediaDevices;
  if (!md?.getUserMedia) throw new MicError('unavailable');
  let stream: MediaStream;
  try {
    stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    const name = (e as DOMException)?.name;
    throw new MicError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable');
  }
  if (typeof MediaRecorder === 'undefined') {
    stream.getTracks().forEach((t) => t.stop());
    throw new MicError('unavailable');
  }
  const mimeType = pickMime();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.start();
  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/mp4' }));
        };
        recorder.stop();
      }),
  };
}
