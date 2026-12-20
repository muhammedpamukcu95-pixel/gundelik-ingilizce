import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { shuffle } from '../../practice/blanks';
import { useApp } from '../../app/AppContext';
import { useVoices } from '../../app/useVoices';
import { parseLine, plainText } from '../../content/markup';
import type { Dialog } from '../../content/types';
import { cancelSpeech, speak } from '../../speech/tts';
import type { Settings } from '../../storage/db';
import { NextStep } from './NextStep';

type TextMode = 'full' | 'phrases' | 'hidden';
const MODES: [TextMode, string][] = [['full', 'Tam metin'], ['phrases', 'Kalıplar gizli'], ['hidden', 'Gizli']];
const RATES: Settings['rate'][] = [0.75, 1, 1.25];

export function ListenStep({ dialog }: { dialog: Dialog }) {
  const { settings, setSettings, completeStep } = useApp();
  const voices = useVoices();
  const [mode, setMode] = useState<TextMode>('full');
  const [playing, setPlaying] = useState<number | null>(null);
  const run = useRef(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => dialog.questions.map(() => null));
  // Show options in a random order so the right answer is not always in the same place.
  const orders = useMemo(() => dialog.questions.map((q) => shuffle(q.options.map((_, i) => i), Math.random)), [dialog]);
  const allAnswered = answers.every((a) => a !== null);
  const correct = answers.filter((a, i) => a === dialog.questions[i].answerIndex).length;

  useEffect(() => () => { run.current++; cancelSpeech(); }, []);
  useEffect(() => { if (allAnswered) completeStep(dialog.id, 'listen'); }, [allAnswered]);

  const play = async () => {
    const id = ++run.current;
    for (let i = 0; i < dialog.lines.length; i++) {
      if (run.current !== id) return;
      setPlaying(i);
      const l = dialog.lines[i];
      await speak(plainText(l.en), { voice: voices[l.speaker], rate: settings.rate });
    }
    if (run.current === id) setPlaying(null);
  };
  const stop = () => { run.current++; cancelSpeech(); setPlaying(null); };

  return (
    <section>
      {voices.ready && !voices.available && (
        <p class="card warn">Bu cihazda İngilizce ses bulunamadı. Ayarlar › Erişilebilirlik › Seslendirilen İçerik › Sesler bölümünden İngilizce bir ses indirebilirsiniz. Soruları yine de çözebilirsiniz.</p>
      )}
      <div class="row">
        {playing === null ? (
          <button class="primary" disabled={!voices.available} onClick={play}>▶ Baştan oynat</button>
        ) : (
          <button class="primary" onClick={stop}>■ Durdur</button>
        )}
        <span class="segmented" role="group" aria-label="Hız">
          {RATES.map((r) => (
            <button class={settings.rate === r ? 'on' : ''} aria-pressed={settings.rate === r} onClick={() => setSettings({ ...settings, rate: r })} key={r}>{`${r}×`}</button>
          ))}
        </span>
      </div>
      <span class="segmented wide" role="group" aria-label="Metin">
        {MODES.map(([m, label]) => (
          <button class={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => setMode(m)} key={m}>{label}</button>
        ))}
      </span>
      {mode !== 'hidden' &&
        dialog.lines.map((line, i) => (
          <div class={`bubble ${line.speaker === 'B' ? 'me' : ''} ${playing === i ? 'playing' : ''}`} key={i}>
            <div class="speaker">{dialog.speakers[line.speaker]}</div>
            <p lang="en" class="en">
              {mode === 'full'
                ? plainText(line.en)
                : parseLine(line.en).map((s, k) => (s.kind === 'text' ? <span key={k}>{s.text}</span> : <span class="blank" key={k}>____</span>))}
            </p>
          </div>
        ))}
      {mode === 'hidden' && playing !== null && <p class="muted">{`${playing + 1}. satır: ${dialog.speakers[dialog.lines[playing].speaker]}`}</p>}

      <h2>Anladınız mı?</h2>
      {dialog.questions.map((q, qi) => (
        <div class="card" key={qi}>
          <p><strong>{q.promptTr}</strong></p>
          <div class="options">
            {orders[qi].map((oi) => {
              const o = q.options[oi];
              const picked = answers[qi];
              const state = picked === null ? '' : oi === q.answerIndex ? 'right' : oi === picked ? 'wrong' : '';
              return (
                <button class={`option ${state}`} disabled={picked !== null} onClick={() => setAnswers((a) => a.map((x, k) => (k === qi ? oi : x)))} key={oi}>
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {allAnswered && (
        <>
          <p class="score">{`${dialog.questions.length} sorudan ${correct} doğru`}</p>
          <NextStep dialogId={dialog.id} step="complete" />
        </>
      )}
    </section>
  );
}
