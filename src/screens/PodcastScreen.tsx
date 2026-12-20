import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp } from '../app/AppContext';
import { toHash } from '../app/router';
import { useVoices } from '../app/useVoices';
import { parseLine, plainText } from '../content/markup';
import type { Phrase } from '../content/types';
import { shuffle } from '../practice/blanks';
import { cancelSpeech, speak } from '../speech/tts';
import type { Settings } from '../storage/db';
import { PhraseSheet } from './dialog/PhraseSheet';

const RATES: Settings['rate'][] = [0.75, 1, 1.25];

export function PodcastScreen({ dialogId }: { dialogId: string }) {
  const { content, settings, setSettings, completeStep } = useApp();
  const ep = content.dialogs.find((d) => d.id === dialogId && d.kind === 'podcast');
  const voices = useVoices();
  const [playing, setPlaying] = useState<number | null>(null);
  const [showText, setShowText] = useState(true);
  const [open, setOpen] = useState<Phrase | null>(null);
  const run = useRef(0);
  const lineRefs = useRef<(HTMLElement | null)[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>(() => (ep?.questions ?? []).map(() => null));
  const orders = useMemo(() => (ep?.questions ?? []).map((q) => shuffle(q.options.map((_, i) => i), Math.random)), [ep]);
  const allAnswered = answers.length > 0 && answers.every((a) => a !== null);

  // Layout effect: registered at once, so speech stops even if the screen is left right away.
  useLayoutEffect(() => () => { run.current++; cancelSpeech(); }, []);
  useEffect(() => { if (allAnswered && ep) completeStep(ep.id, 'listen'); }, [allAnswered]);
  useEffect(() => { if (playing !== null) lineRefs.current[playing]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }, [playing]);

  if (!ep) return <main class="screen"><p>Bölüm bulunamadı.</p><a href="#/">Ana ekran</a></main>;
  const place = content.places.find((p) => p.id === ep.placeId);

  const play = async (from = 0) => {
    const id = ++run.current;
    for (let i = from; i < ep.lines.length; i++) {
      if (run.current !== id) return;
      setPlaying(i);
      const l = ep.lines[i];
      await speak(plainText(l.en), { voice: voices[l.speaker], rate: settings.rate });
    }
    if (run.current === id) setPlaying(null);
  };
  const stop = () => { run.current++; cancelSpeech(); setPlaying(null); };
  const correct = answers.filter((a, i) => a === ep.questions[i].answerIndex).length;

  return (
    <main class="screen">
      <a class="back" href={toHash({ name: 'place', placeId: ep.placeId })}>{`‹ ${place?.titleTr ?? 'Geri'}`}</a>
      <div class="spread"><h1>{`🎧 ${ep.titleTr}`}</h1><span class="badge">{ep.level}</span></div>
      <p class="muted">{`Sunucular: ${ep.speakers.A} ve ${ep.speakers.B} · ${ep.lines.length} satır`}</p>
      <div class="card answer-box">
        <div class="row">
          {playing === null ? (
            <button class="primary" disabled={!voices.available} onClick={() => play(0)}>▶ Baştan oynat</button>
          ) : (
            <button class="primary" onClick={stop}>■ Durdur</button>
          )}
          <span class="segmented" role="group" aria-label="Hız">
            {RATES.map((r) => (
              <button class={settings.rate === r ? 'on' : ''} aria-pressed={settings.rate === r} onClick={() => setSettings({ ...settings, rate: r })} key={r}>{`${r}×`}</button>
            ))}
          </span>
          <button onClick={() => setShowText(!showText)}>{showText ? 'Metni gizle' : 'Metni göster'}</button>
        </div>
        {voices.ready && !voices.available && <p class="warn">Bu cihazda İngilizce ses bulunamadı; metni okuyarak devam edebilirsiniz.</p>}
      </div>
      {showText ? (
        ep.lines.map((line, i) => (
          <div ref={(el) => { lineRefs.current[i] = el; }} class={`bubble ${line.speaker === 'B' ? 'me' : ''} ${playing === i ? 'playing' : ''}`} key={i}>
            <div class="spread">
              <span class="speaker">{ep.speakers[line.speaker]}</span>
              <button class="mini" aria-label="Buradan oynat" onClick={() => play(i)}>▶</button>
            </div>
            <p lang="en" class="en">
              {parseLine(line.en).map((s, k) =>
                s.kind === 'text' ? <span key={k}>{s.text}</span> : (
                  <button class="phrase" key={k} onClick={() => setOpen(content.phrases.find((p) => p.id === s.phraseId) ?? null)}>{s.text}</button>
                ),
              )}
            </p>
            {settings.showTr && <p class="tr">{line.tr}</p>}
          </div>
        ))
      ) : (
        <p class="card muted">{playing === null ? 'Metin gizli. Önce dinleyin, sonra soruları cevaplayın.' : `${playing + 1}/${ep.lines.length} · ${ep.speakers[ep.lines[playing].speaker]}`}</p>
      )}
      {open && <PhraseSheet phrase={open} voice={voices.A} onClose={() => setOpen(null)} />}

      <h2>Anladınız mı?</h2>
      {ep.questions.map((q, qi) => (
        <div class="card" key={qi}>
          <p><strong>{q.promptTr}</strong></p>
          <div class="options">
            {orders[qi].map((oi) => {
              const picked = answers[qi];
              const state = picked === null ? '' : oi === q.answerIndex ? 'right' : oi === picked ? 'wrong' : '';
              return (
                <button class={`option ${state}`} disabled={picked !== null} onClick={() => setAnswers((a) => a.map((x, k) => (k === qi ? oi : x)))} key={oi}>
                  {q.options[oi]}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {allAnswered && <p class="score">{`${ep.questions.length} sorudan ${correct} doğru · Bölüm tamamlandı ✓`}</p>}
    </main>
  );
}
