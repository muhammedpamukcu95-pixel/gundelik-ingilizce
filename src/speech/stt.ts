export type ModelSize = 'tiny' | 'base';
export const modelId = (size: ModelSize) => `onnx-community/whisper-${size}.en`;
/** Approximate download sizes (model + runtime) shown to the user before downloading. */
export const MODEL_MB: Record<ModelSize, number> = { tiny: 60, base: 110 };

type Out =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready' }
  | { type: 'error'; message: string; id?: number }
  | { type: 'result'; id: number; text: string; ms: number };

/** Runs Whisper in a Web Worker, on the device. Nothing is sent to a server. */
export class SpeechRecognizer {
  state: 'none' | 'loading' | 'ready' | 'error' = 'none';
  size: ModelSize | null = null;
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, { resolve: (r: { text: string; ms: number }) => void; reject: (e: Error) => void }>();
  private loadWaiter: { resolve: () => void; reject: (e: Error) => void; onProgress: (f: number) => void } | null = null;

  constructor(private createWorker: () => Worker, private ortBase = '') {}

  load(size: ModelSize, onProgress: (fraction: number) => void): Promise<void> {
    if (this.state === 'ready' && this.size === size) return Promise.resolve();
    this.worker?.terminate();
    this.rejectAll(new Error('reloading'));
    this.worker = this.createWorker();
    this.worker.onmessage = (e) => this.handle(e.data as Out);
    this.worker.onerror = (e) => this.fail(e.message || 'worker error');
    this.state = 'loading';
    this.size = size;
    return new Promise<void>((resolve, reject) => {
      this.loadWaiter = { resolve, reject, onProgress };
      this.worker!.postMessage({ type: 'load', size, ortBase: this.ortBase });
    });
  }

  /** Forgets the loaded model (e.g. after it was deleted from the phone). */
  unload(): void {
    this.worker?.terminate();
    this.worker = null;
    this.rejectAll(new Error('unloaded'));
    this.loadWaiter?.reject(new Error('unloaded'));
    this.loadWaiter = null;
    this.state = 'none';
    this.size = null;
  }

  transcribe(pcm: Float32Array): Promise<{ text: string; ms: number }> {
    if (this.state !== 'ready' || !this.worker) return Promise.reject(new Error('model not ready'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker!.postMessage({ type: 'transcribe', id, pcm });
    });
  }

  private handle(msg: Out) {
    if (msg.type === 'progress') {
      if (msg.total > 0) this.loadWaiter?.onProgress(Math.min(1, Math.max(0, msg.loaded / msg.total)));
    } else if (msg.type === 'ready') {
      this.state = 'ready';
      this.loadWaiter?.resolve();
      this.loadWaiter = null;
    } else if (msg.type === 'error') {
      if (msg.id !== undefined) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        p?.reject(new Error(msg.message));
      } else {
        this.fail(msg.message);
      }
    } else if (msg.type === 'result') {
      const p = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      p?.resolve({ text: msg.text, ms: msg.ms });
    }
  }

  private fail(message: string) {
    this.state = 'error';
    this.loadWaiter?.reject(new Error(message));
    this.loadWaiter = null;
    this.rejectAll(new Error(message));
  }

  private rejectAll(err: Error) {
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }
}

export function createSttWorker(): Worker {
  return new Worker(new URL('./sttWorker.ts', import.meta.url), { type: 'module' });
}

/**
 * The onnxruntime files bundled with the app (mirrors transformers.js' own choice:
 * the asyncify build, except the plain build on Safari < 26 without WebGPU).
 */
export function ortWasmPaths(base: string, userAgent: string, hasWebGpu: boolean): { mjs: string; wasm: string } {
  const safari = /Version\/(\d+)[.\d]* .*Safari/.exec(userAgent);
  const oldSafari = !!safari && !/Chrome|CriOS|Android/.test(userAgent) && Number(safari[1]) < 26;
  const suffix = oldSafari && !hasWebGpu ? '' : '.asyncify';
  return {
    mjs: `${base}ort-wasm-simd-threaded${suffix}.mjs`,
    wasm: `${base}ort-wasm-simd-threaded${suffix}.wasm`,
  };
}
