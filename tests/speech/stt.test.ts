import { describe, expect, it } from 'vitest';
import { SpeechRecognizer } from '../../src/speech/stt';

/** Minimal stand-in for the speech worker: records messages, lets the test reply. */
class FakeWorker {
  sent: any[] = [];
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  postMessage(msg: any) { this.sent.push(msg); }
  reply(data: any) { this.onmessage?.({ data } as MessageEvent); }
  terminate() {}
}

function setup() {
  const workers: FakeWorker[] = [];
  const rec = new SpeechRecognizer(() => {
    const w = new FakeWorker();
    workers.push(w);
    return w as unknown as Worker;
  });
  return { rec, workers, last: () => workers[workers.length - 1] };
}

describe('SpeechRecognizer', () => {
  it('becomes ready after progress then ready', async () => {
    const { rec, last } = setup();
    const fractions: number[] = [];
    const p = rec.load('tiny', (f) => fractions.push(f));
    expect(rec.state).toBe('loading');
    expect(last().sent[0]).toMatchObject({ type: 'load', size: 'tiny' });
    last().reply({ type: 'progress', loaded: 50, total: 100 });
    last().reply({ type: 'ready' });
    await p;
    expect(rec.state).toBe('ready');
    expect(fractions).toContain(0.5);
    expect(fractions.every((f) => f >= 0 && f <= 1)).toBe(true);
  });

  it('rejects and goes to error when the download breaks', async () => {
    const { rec, last } = setup();
    const p = rec.load('base', () => {});
    last().reply({ type: 'progress', loaded: 10, total: 100 });
    last().reply({ type: 'error', message: 'network' });
    await expect(p).rejects.toThrow('network');
    expect(rec.state).toBe('error');
  });

  it('can retry after an error', async () => {
    const { rec, last } = setup();
    const p1 = rec.load('base', () => {});
    last().reply({ type: 'error', message: 'network' });
    await expect(p1).rejects.toThrow();
    const p2 = rec.load('base', () => {});
    last().reply({ type: 'ready' });
    await p2;
    expect(rec.state).toBe('ready');
  });

  it('routes concurrent transcriptions by id', async () => {
    const { rec, last } = setup();
    const p = rec.load('tiny', () => {});
    last().reply({ type: 'ready' });
    await p;
    const a = rec.transcribe(new Float32Array(10));
    const b = rec.transcribe(new Float32Array(20));
    const [m1, m2] = last().sent.filter((m) => m.type === 'transcribe');
    last().reply({ type: 'result', id: m2.id, text: 'second', ms: 5 });
    last().reply({ type: 'result', id: m1.id, text: 'first', ms: 7 });
    expect(await a).toEqual({ text: 'first', ms: 7 });
    expect(await b).toEqual({ text: 'second', ms: 5 });
  });

  it('a failed transcription rejects only that request and keeps the model ready', async () => {
    const { rec, last } = setup();
    const p = rec.load('tiny', () => {});
    last().reply({ type: 'ready' });
    await p;
    const a = rec.transcribe(new Float32Array(10));
    const [m] = last().sent.filter((x) => x.type === 'transcribe');
    last().reply({ type: 'error', id: m.id, message: 'bad audio' });
    await expect(a).rejects.toThrow('bad audio');
    expect(rec.state).toBe('ready');
  });

  it('refuses to transcribe before the model is ready', async () => {
    const { rec } = setup();
    await expect(rec.transcribe(new Float32Array(1))).rejects.toThrow();
  });

  it('switching model size loads in a fresh worker', async () => {
    const { rec, workers, last } = setup();
    const p1 = rec.load('tiny', () => {});
    last().reply({ type: 'ready' });
    await p1;
    const p2 = rec.load('base', () => {});
    expect(workers.length).toBe(2);
    last().reply({ type: 'ready' });
    await p2;
    expect(rec.size).toBe('base');
  });
});

import { ortWasmPaths } from '../../src/speech/stt';

describe('ortWasmPaths', () => {
  const base = 'https://x.test/app/ort/';
  it('uses the asyncify runtime on current Safari', () => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
    expect(ortWasmPaths(base, ua, false)).toEqual({
      mjs: base + 'ort-wasm-simd-threaded.asyncify.mjs',
      wasm: base + 'ort-wasm-simd-threaded.asyncify.wasm',
    });
  });
  it('uses the plain runtime on older Safari without WebGPU', () => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1';
    expect(ortWasmPaths(base, ua, false).wasm).toBe(base + 'ort-wasm-simd-threaded.wasm');
  });
  it('uses asyncify on Chrome', () => {
    const ua = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36';
    expect(ortWasmPaths(base, ua, false).wasm).toBe(base + 'ort-wasm-simd-threaded.asyncify.wasm');
  });
});

describe('SpeechRecognizer.unload', () => {
  it('forgets the loaded model', async () => {
    const { rec, last } = setup();
    const p = rec.load('tiny', () => {});
    last().reply({ type: 'ready' });
    await p;
    rec.unload();
    expect(rec.state).toBe('none');
    expect(rec.size).toBeNull();
    await expect(rec.transcribe(new Float32Array(1))).rejects.toThrow();
  });
});
