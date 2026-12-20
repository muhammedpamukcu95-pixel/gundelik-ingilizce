import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/speech/tts', () => ({
  unlockSpeech: vi.fn(),
  isTtsAvailable: () => true,
  getVoices: () => Promise.resolve([{ name: 'Samantha', lang: 'en-US', localService: true }]),
  pickVoices: (v: any[]) => ({ A: v[0], B: v[0] }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));
const mic = { fail: null as null | 'denied' };
vi.mock('../../../src/speech/recorder', async (orig) => {
  const real = await orig<typeof import('../../../src/speech/recorder')>();
  return {
    ...real,
    startRecording: () =>
      mic.fail ? Promise.reject(new real.MicError(mic.fail)) : Promise.resolve({ stop: () => Promise.resolve(new Blob(['x'], { type: 'audio/mp4' })) }),
  };
});
vi.mock('../../../src/speech/audio', () => ({ blobToPcm16k: () => Promise.resolve(new Float32Array(16000)) }));

import * as tts from '../../../src/speech/tts';
import { DialogScreen } from '../../../src/screens/dialog/DialogScreen';
import { DEFAULT_SETTINGS } from '../../../src/storage/db';
import type { SpeechRecognizer } from '../../../src/speech/stt';
import { renderWithApp, testStore } from '../../helpers';

function readyRecognizer(text: string) {
  return {
    state: 'ready', size: 'base',
    load: vi.fn(() => Promise.resolve()),
    transcribe: vi.fn(() => Promise.resolve({ text, ms: 800 })),
  } as unknown as SpeechRecognizer;
}

async function start(opts: { modelReady: boolean; recognizer?: SpeechRecognizer }) {
  const store = await testStore();
  await store.putSettings({ ...DEFAULT_SETTINGS, sttModelReady: opts.modelReady ? 'base' : null });
  const r = await renderWithApp(<DialogScreen dialogId="cafe-01" step="roleplay" />, { store, recognizer: opts.recognizer });
  fireEvent.click(screen.getByRole('button', { name: /Sen/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Başla' }));
  return r;
}

const say = async () => {
  const btn = await screen.findByRole('button', { name: /Basılı tut ve söyle/ });
  fireEvent.pointerDown(btn);
  await screen.findByRole('button', { name: /Dinliyorum/ });
  fireEvent.pointerUp(btn);
};

beforeEach(() => { mic.fail = null; vi.mocked(tts.speak).mockClear(); });

describe('Role-play step', () => {
  it('speaks the other role, then scores what the user says', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const rec = readyRecognizer('Hi, can I get a medium latte please');
    await start({ modelReady: true, recognizer: rec });
    await waitFor(() => expect(tts.speak).toHaveBeenCalledWith('Hi there! What can I get you?', expect.anything()));
    await say();
    expect(await screen.findByText('Harika!')).toBeInTheDocument();
    expect(screen.getByText('%100')).toBeInTheDocument();
    expect(rec.transcribe).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Kaydımı dinle' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Doğrusunu dinle' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kaydı telefona kaydet' })).toHaveAttribute('download');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('marks missed words', async () => {
    await start({ modelReady: true, recognizer: readyRecognizer('hi latte') });
    await say();
    expect(await screen.findByText('Tekrar dene')).toBeInTheDocument();
    expect(screen.getByText('medium')).toHaveClass('missed');
  });

  it('offers the model download and still records without a score', async () => {
    await start({ modelReady: false });
    expect(await screen.findByText(/modeli bir kez indirmeniz gerekiyor \(yaklaşık \d+ MB, Wi-Fi önerilir\)/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modeli indir' })).toBeInTheDocument();
    await say();
    expect(await screen.findByRole('button', { name: 'Kaydımı dinle' })).toBeInTheDocument();
    expect(screen.queryByText('Harika!')).toBeNull();
  });

  it('explains a refused microphone and lets the user carry on', async () => {
    mic.fail = 'denied';
    await start({ modelReady: true, recognizer: readyRecognizer('') });
    await say().catch(() => {});
    expect(await screen.findByText(/Mikrofon izni verilmedi\. Ayarlar › Safari › Mikrofon'dan izin verebilirsiniz\. Şimdilik satırları sesli okuyarak devam edebilirsiniz\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sıradaki' })).toBeInTheDocument();
  });

  it('finishes the dialog and marks the step done', async () => {
    mic.fail = 'denied';
    const { store } = await start({ modelReady: true, recognizer: readyRecognizer('') });
    await say().catch(() => {});
    for (let i = 0; i < 4; i++) {
      const next = await screen.findByRole('button', { name: 'Sıradaki' });
      fireEvent.click(next);
    }
    await waitFor(async () => expect((await store.getProgress('cafe-01')).done.roleplay).toBe(true));
    expect(await screen.findByText('Tamamlandı ✓')).toBeInTheDocument();
  });
});

describe('Role-play robustness', () => {
  it('unlocks speech from the Başla tap (iOS needs a tap before speaking)', async () => {
    await start({ modelReady: true, recognizer: readyRecognizer('') });
    expect(tts.unlockSpeech).toHaveBeenCalled();
  });

  it('lets the user skip a line the app is stuck speaking', async () => {
    vi.mocked(tts.speak).mockImplementation(() => new Promise(() => {}));
    await start({ modelReady: true, recognizer: readyRecognizer('') });
    fireEvent.click(await screen.findByRole('button', { name: 'Geç' }));
    expect(tts.cancelSpeech).toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: /Basılı tut ve söyle/ })).toBeInTheDocument();
    vi.mocked(tts.speak).mockImplementation(() => Promise.resolve());
  });

  it('does not offer the next line while the recording is still being checked', async () => {
    const rec = { state: 'ready', size: 'base', load: vi.fn(() => Promise.resolve()), transcribe: vi.fn(() => new Promise(() => {})) } as unknown as SpeechRecognizer;
    await start({ modelReady: true, recognizer: rec });
    await say();
    expect(await screen.findByText('Yazıya dökülüyor…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sıradaki' })).toBeNull();
  });

  it('asks to download again when the saved model is missing', async () => {
    const rec = { state: 'none', size: null, load: vi.fn(() => Promise.reject(new Error('offline'))), transcribe: vi.fn() } as unknown as SpeechRecognizer;
    const { store } = await start({ modelReady: true, recognizer: rec });
    await say();
    expect(await screen.findByRole('button', { name: 'Modeli indir' })).toBeInTheDocument();
    expect((await store.getSettings()).sttModelReady).toBeNull();
    expect(screen.getByRole('button', { name: 'Sıradaki' })).toBeInTheDocument();
  });
});
