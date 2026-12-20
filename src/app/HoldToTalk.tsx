import { useRef, useState } from 'preact/hooks';
import { MicError, startRecording } from '../speech/recorder';

type Props = { onRecorded: (blob: Blob) => void; onError?: (e: MicError) => void; disabled?: boolean };

/** Press and hold to record; release to stop. Recording never leaves the device. */
export function HoldToTalk({ onRecorded, onError, disabled }: Props) {
  const [recording, setRecording] = useState(false);
  const rec = useRef<Promise<{ stop(): Promise<Blob> } | null> | null>(null);

  const down = (e: Event) => {
    e.preventDefault();
    if (disabled || rec.current) return;
    rec.current = startRecording()
      .then((r) => {
        setRecording(true);
        return r;
      })
      .catch((err) => {
        rec.current = null;
        onError?.(err instanceof MicError ? err : new MicError('unavailable'));
        return null;
      });
  };

  const up = async (e: Event) => {
    e.preventDefault();
    const pending = rec.current;
    if (!pending) return;
    rec.current = null;
    const r = await pending;
    setRecording(false);
    if (r) onRecorded(await r.stop());
  };

  return (
    <button
      class={`talk ${recording ? 'primary' : ''}`}
      disabled={disabled}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={(e) => recording && up(e)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {recording ? '🔴 Dinliyorum… bırakınca biter' : '🎙️ Basılı tut ve söyle'}
    </button>
  );
}
