import { useEffect, useRef, useState } from 'preact/hooks';
import { getVoices, isTtsAvailable, pickVoices, speak } from '../speech/tts';
import { MicError, startRecording } from '../speech/recorder';
import { blobToPcm16k } from '../speech/audio';
import { MODEL_MB, type ModelSize, type SpeechRecognizer } from '../speech/stt';
import { HoldToTalk } from '../app/HoldToTalk';

const SAMPLE = 'Hi! Could I get a latte to go, please?';

const yesNo = (v: boolean | null) => (v === null ? '…' : v ? 'Evet ✓' : 'Hayır');

function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
}

export function DeviceCheck({ recognizer }: { recognizer: SpeechRecognizer }) {
  const [offline, setOffline] = useState<boolean | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);
  const [mic, setMic] = useState('Henüz denenmedi');

  useEffect(() => {
    setOffline(!!navigator.serviceWorker?.controller);
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(false));
    getVoices().then((all) => setVoices(all.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('en'))));
  }, []);

  const sayIt = async () => {
    const { A } = pickVoices(voices ?? [], 'en-US');
    await speak(SAMPLE, { voice: A, rate: 1 });
  };

  const testMic = async () => {
    try {
      const rec = await startRecording();
      await new Promise((r) => setTimeout(r, 300));
      await rec.stop();
      setMic('Çalışıyor ✓');
    } catch (e) {
      setMic(e instanceof MicError && e.reason === 'denied' ? 'İzin verilmedi' : 'Bulunamadı');
    }
  };

  return (
    <main class="screen">
      <h1>Cihaz testi</h1>
      <p class="muted">Bu ekran, uygulamanın telefonunuzda internetsiz çalışıp çalışmadığını gösterir.</p>
      <section class="card">
        <Row label="Çevrimdışı hazır" value={yesNo(offline)} />
        <Row label="Ana ekrandan açıldı" value={yesNo(isStandalone())} />
        <Row label="Kalıcı depolama" value={yesNo(persisted)} />
        <Row label={`İngilizce sesler: ${voices?.length ?? '…'}`} value={isTtsAvailable() ? '' : 'Seslendirme yok'} />
        {voices && voices.length > 0 && <p class="muted">{voices.slice(0, 6).map((v) => `${v.name} (${v.lang})`).join(', ')}</p>}
        <button onClick={sayIt} disabled={!isTtsAvailable()}>Sesli oku</button>
      </section>
      <section class="card">
        <Row label="Mikrofon" value={mic} />
        <button onClick={testMic}>Mikrofonu dene</button>
      </section>
      <ModelTest size="tiny" recognizer={recognizer} />
      <ModelTest size="base" recognizer={recognizer} />
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div class="spread">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ModelTest({ size, recognizer }: { size: ModelSize; recognizer: SpeechRecognizer }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ text: string; ms: number; seconds: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const audioUrl = useRef<string | null>(null);
  const [, force] = useState(0);

  const download = async () => {
    setStatus('loading');
    setError('');
    try {
      await recognizer.load(size, setProgress);
      setStatus('ready');
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onRecorded = async (blob: Blob) => {
    setBusy(true);
    try {
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
      audioUrl.current = URL.createObjectURL(blob);
      force((n) => n + 1);
      if (recognizer.size !== size || recognizer.state !== 'ready') await recognizer.load(size, setProgress);
      const pcm = await blobToPcm16k(blob);
      const r = await recognizer.transcribe(pcm);
      setResult({ ...r, seconds: Math.round((pcm.length / 16000) * 10) / 10 });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section class="card">
      <div class="spread">
        <span>{`Konuşma modeli (${size})`}</span>
        <strong>
          {status === 'idle' && `~${MODEL_MB[size]} MB`}
          {status === 'loading' && `%${Math.round(progress * 100)}`}
          {status === 'ready' && 'Hazır ✓'}
          {status === 'error' && 'Hata'}
        </strong>
      </div>
      {status !== 'ready' && (
        <button onClick={download} disabled={status === 'loading'}>
          {status === 'error' ? 'Tekrar dene' : 'İndir'}
        </button>
      )}
      {status === 'ready' && (
        <>
          <p class="muted">Butona basılı tutup şunu söyleyin: “{SAMPLE}”</p>
          <HoldToTalk onRecorded={onRecorded} disabled={busy} />
          {busy && <p class="muted">Yazıya dökülüyor…</p>}
          {audioUrl.current && <audio controls src={audioUrl.current} />}
          {result && (
            <p>
              <strong>Duyulan:</strong> {result.text || '(boş)'}
              <br />
              <span class="muted">{`${result.seconds} sn ses → ${result.ms} ms'de yazıya döküldü`}</span>
            </p>
          )}
        </>
      )}
      {error && <p class="bad">{error}</p>}
    </section>
  );
}
