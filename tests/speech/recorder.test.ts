import { afterEach, describe, expect, it } from 'vitest';
import { MicError, startRecording } from '../../src/speech/recorder';

const original = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
afterEach(() => {
  if (original) Object.defineProperty(navigator, 'mediaDevices', original);
  else delete (navigator as any).mediaDevices;
});

describe('startRecording', () => {
  it('reports denied when the user refuses the microphone', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => Promise.reject(new DOMException('no', 'NotAllowedError')) },
    });
    const err = await startRecording().catch((e) => e);
    expect(err).toBeInstanceOf(MicError);
    expect(err.reason).toBe('denied');
  });

  it('reports unavailable when there is no media API', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });
    const err = await startRecording().catch((e) => e);
    expect(err).toBeInstanceOf(MicError);
    expect(err.reason).toBe('unavailable');
  });

  it('reports unavailable when no microphone is found', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => Promise.reject(new DOMException('none', 'NotFoundError')) },
    });
    const err = await startRecording().catch((e) => e);
    expect(err.reason).toBe('unavailable');
  });
});
