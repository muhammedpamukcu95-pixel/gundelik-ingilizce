/// <reference lib="webworker" />
import { env, pipeline } from '@huggingface/transformers';
import { modelId, ortWasmPaths, type ModelSize } from './stt';

type Transcriber = (audio: Float32Array) => Promise<{ text: string } | { text: string }[]>;
let transcriber: Transcriber | null = null;

const post = (m: unknown) => (self as DedicatedWorkerGlobalScope).postMessage(m);

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  if (msg.type === 'load') {
    try {
      env.allowLocalModels = false;
      // Use the runtime files shipped with the app, never a CDN.
      if (env.backends.onnx?.wasm) {
        env.backends.onnx.wasm.wasmPaths = ortWasmPaths(msg.ortBase, navigator.userAgent, 'gpu' in navigator);
        env.backends.onnx.wasm.numThreads = 1;
      }
      const files = new Map<string, { loaded: number; total: number }>();
      transcriber = (await pipeline('automatic-speech-recognition', modelId(msg.size as ModelSize), {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p: any) => {
          if (p.status === 'progress' && p.file) {
            files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
            let loaded = 0, total = 0;
            for (const f of files.values()) { loaded += f.loaded; total += f.total; }
            post({ type: 'progress', loaded, total });
          }
        },
      } as any)) as unknown as Transcriber;
      post({ type: 'ready' });
    } catch (err) {
      post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
    }
  } else if (msg.type === 'transcribe') {
    if (!transcriber) return post({ type: 'error', id: msg.id, message: 'model not loaded' });
    const t0 = performance.now();
    try {
      const out = await transcriber(msg.pcm);
      const text = Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text;
      post({ type: 'result', id: msg.id, text: text.trim(), ms: Math.round(performance.now() - t0) });
    } catch (err) {
      post({ type: 'error', id: msg.id, message: err instanceof Error ? err.message : String(err) });
    }
  }
};
