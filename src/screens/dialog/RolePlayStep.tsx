import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../../app/AppContext';
import { HoldToTalk } from '../../app/HoldToTalk';
import { useVoices } from '../../app/useVoices';
import { plainText } from '../../content/markup';
import type { Dialog } from '../../content/types';
import { compareSpoken, type SpokenResult } from '../../practice/compare';
import { blobToPcm16k } from '../../speech/audio';
import { MicError } from '../../speech/recorder';
import { MODEL_MB } from '../../speech/stt';
import { cancelSpeech, speak, unlockSpeech } from '../../speech/tts';
import { NextStep } from './NextStep';

const VERDICT = { great: 'Harika!', good: 'İyi', retry: 'Tekrar dene' } as const;

type Attempt = { url: string; ext: string; result: SpokenResult | null; error?: string };

export function RolePlayStep({ dialog }: { dialog: Dialog }) {
  const { settings, setSettings, recognizer, completeStep } = useApp();
  const voices = useVoices();
  const [role, setRole] = useState<'A' | 'B' | null>(null);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [showText, setShowText] = useState(true);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [busy, setBusy] = useState(false);
  const [micDenied, setMicDenied] = useState<null | 'denied' | 'unavailable'>(null);
  const [download, setDownload] = useState<{ state: 'idle' | 'loading' | 'error'; progress: number }>({ state: 'idle', progress: 0 });
  const [finished, setFinished] = useState(false);
  const alive = useRef(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  // Changes whenever the line moves on or a new attempt starts, so late results are dropped.
  const turn = useRef(0);

  const modelReady = settings.sttModelReady !== null;
  const line = dialog.lines[index];
  const myTurn = started && !finished && line?.speaker === role;

  useEffect(() => () => { alive.current = false; cancelSpeech(); }, []);

  // The app speaks the other role's lines, then moves on.
  useEffect(() => {
    if (!started || finished || !line || line.speaker === role) return;
    const myTurn = turn.current;
    speak(plainText(line.en), { voice: voices[line.speaker], rate: settings.rate }).then(() => {
      if (turn.current === myTurn && alive.current) advance();
    });
  }, [started, index, finished]);

  const advance = () => {
    turn.current++;
    setAttempt(null);
    setBusy(false);
    if (index + 1 >= dialog.lines.length) {
      setFinished(true);
      completeStep(dialog.id, 'roleplay');
    } else {
      setIndex((i) => i + 1);
    }
  };

  const downloadModel = async () => {
    setDownload({ state: 'loading', progress: 0 });
    try {
      await recognizer.load(settings.sttModel, (p) => alive.current && setDownload({ state: 'loading', progress: p }));
      await setSettings({ ...settings, sttModelReady: settings.sttModel });
      setDownload({ state: 'idle', progress: 1 });
    } catch {
      setDownload({ state: 'error', progress: 0 });
    }
  };

  const onRecorded = async (blob: Blob) => {
    const myTurn = ++turn.current;
    const current = () => alive.current && turn.current === myTurn;
    const url = URL.createObjectURL(blob);
    const ext = blob.type.includes('webm') ? 'webm' : 'm4a';
    setAttempt({ url, ext, result: null });
    if (!modelReady) return;
    setBusy(true);
    try {
      if (recognizer.state !== 'ready' || recognizer.size !== settings.sttModelReady) {
        try {
          await recognizer.load(settings.sttModelReady!, () => {});
        } catch {
          // The saved model is gone (deleted, cleared by the phone, or never on this phone).
          await setSettings({ ...settings, sttModelReady: null });
          if (current()) setAttempt({ url, ext, result: null, error: 'Konuşma modeli bu telefonda bulunamadı. Değerlendirme için modeli yeniden indirin.' });
          return;
        }
      }
      const { text } = await recognizer.transcribe(await blobToPcm16k(blob));
      if (current()) setAttempt({ url, ext, result: compareSpoken(plainText(line.en), text) });
    } catch {
      if (current()) setAttempt({ url, ext, result: null, error: 'Ses yazıya dökülemedi. Bir daha deneyin.' });
    } finally {
      if (current()) setBusy(false);
    }
  };

  const skipSpeaking = () => {
    cancelSpeech();
    advance();
  };

  const onMicError = (e: MicError) => setMicDenied(e.reason);

  if (finished) return <NextStep dialogId={dialog.id} step={null} placeId={dialog.placeId} />;

  if (!started) {
    return (
      <section>
        <p>Hangi rolü oynamak istersiniz? Diğer rolü uygulama seslendirir.</p>
        <div class="options">
          {(['A', 'B'] as const).map((r) => (
            <button class={`option ${role === r ? 'right' : ''}`} aria-pressed={role === r} onClick={() => setRole(r)} key={r}>
              {`${r} rolü: ${dialog.speakers[r]}`}
            </button>
          ))}
        </div>
        {modelNotice()}
        <button class="primary block" disabled={!role} onClick={() => { unlockSpeech(); setStarted(true); }}>Başla</button>
      </section>
    );
  }

  function modelNotice() {
    if (modelReady) return null;
    return (
      <div class="card">
        <p>{`Konuşma alıştırması için modeli bir kez indirmeniz gerekiyor (yaklaşık ${MODEL_MB[settings.sttModel]} MB, Wi-Fi önerilir). Model telefonunuzda kalır, sesiniz hiçbir yere gönderilmez.`}</p>
        <p class="muted">İndirmeden de kaydedip kendi sesinizi dinleyebilirsiniz.</p>
        {download.state === 'loading' ? (
          <progress value={download.progress} max={1} style="width:100%" />
        ) : (
          <button onClick={downloadModel}>{download.state === 'error' ? 'Tekrar dene' : 'Modeli indir'}</button>
        )}
        {download.state === 'error' && <p class="bad">İndirme tamamlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.</p>}
      </div>
    );
  }

  return (
    <section>
      {modelNotice()}
      {dialog.lines.slice(0, index + 1).map((l, i) => {
        const mine = l.speaker === role;
        const hide = mine && i === index && !showText;
        return (
          <div class={`bubble ${mine ? 'me' : ''} ${i === index ? 'playing' : ''}`} key={i}>
            <div class="speaker">{mine ? `${dialog.speakers[l.speaker]} (siz)` : dialog.speakers[l.speaker]}</div>
            <p lang="en" class="en">{hide ? '• • •' : plainText(l.en)}</p>
          </div>
        );
      })}
      {started && !finished && line && line.speaker !== role && (
        <div class="row" style="justify-content:flex-end">
          <span class="muted">🔊 Dinleyin…</span>
          <button onClick={skipSpeaking}>Geç</button>
        </div>
      )}
      {myTurn && (
        <div class="card answer-box">
          <label class="row muted"><input type="checkbox" checked={!showText} onChange={() => setShowText(!showText)} /> Metni gizle</label>
          {micDenied ? (
            <p class="warn">
              {micDenied === 'denied'
                ? "Mikrofon izni verilmedi. Ayarlar › Safari › Mikrofon'dan izin verebilirsiniz. Şimdilik satırları sesli okuyarak devam edebilirsiniz."
                : 'Mikrofon bulunamadı. Şimdilik satırları sesli okuyarak devam edebilirsiniz.'}
            </p>
          ) : (
            !attempt && <HoldToTalk onRecorded={onRecorded} onError={onMicError} disabled={busy} />
          )}
          {busy && <p class="muted">Yazıya dökülüyor…</p>}
          {attempt?.result && (
            <div>
              <p class="spoken">
                {attempt.result.words.map((w, k) => <span class={w.status === 'ok' ? 'hit' : 'missed'} key={k}>{w.text}</span>)}
              </p>
              <p class="score">
                <span>{VERDICT[attempt.result.verdict]}</span> · <span>{`%${Math.round(attempt.result.score * 100)}`}</span>
              </p>
            </div>
          )}
          {attempt?.error && <p class="bad">{attempt.error}</p>}
          {attempt && (
            <div class="row">
              <button onClick={() => { audio.current?.pause(); audio.current = new Audio(attempt.url); audio.current.play().catch(() => {}); }}>Kaydımı dinle</button>
              <button onClick={() => speak(plainText(line.en), { voice: voices[line.speaker], rate: settings.rate })}>Doğrusunu dinle</button>
              <a class="button" href={attempt.url} download={`kayit-${dialog.id}-${index + 1}.${attempt.ext}`}>Kaydı telefona kaydet</a>
              {!busy && <button onClick={() => { turn.current++; setAttempt(null); }}>Yeniden söyle</button>}
            </div>
          )}
          {(attempt || micDenied) && !busy && <button class="primary block" onClick={() => { unlockSpeech(); advance(); }}>Sıradaki</button>}
        </div>
      )}
    </section>
  );
}
