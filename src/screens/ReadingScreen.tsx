import { useMemo, useState } from 'preact/hooks';
import { useApp } from '../app/AppContext';
import { toHash } from '../app/router';
import { useVoices } from '../app/useVoices';
import { lookupWord } from '../content/words';
import { shuffle } from '../practice/blanks';
import { findExamWord } from '../words/exam';
import { WordSheet } from './WordSheet';

const SPLIT = /(\p{L}+(?:['’]\p{L}+)*)/u;

// Texts from the user's own documents have no questions.
export function ReadingScreen({ readingId }: { readingId: string }) {
  const { content, completeStep } = useApp();
  const r = content.readings.find((x) => x.id === readingId);
  const voices = useVoices();
  const [open, setOpen] = useState<string | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() => (r?.questions ?? []).map(() => null));
  const orders = useMemo(() => (r?.questions ?? []).map((q) => shuffle(q.options.map((_, i) => i), Math.random)), [r]);
  const [done, setDone] = useState(false);
  if (!r) return <main class="screen"><p>Metin bulunamadı.</p><a href="#/">Ana ekran</a></main>;

  return (
    <main class="screen reading">
      <a class="back" href={toHash({ name: 'readings' })}>‹ Okuma</a>
      <div class="spread"><h1 lang="en">{r.titleEn}</h1>{r.level && <span class="badge">{r.level}</span>}</div>
      <p class="muted">{r.source.kind === 'mine' ? `Eklediğin belge: ${r.source.author}` : `${r.titleTr} · ${r.source.author}, ${r.source.year} · ${r.source.note}`}</p>
      <p class="muted">Anlamını görmek için herhangi bir kelimeye dokunun.</p>
      <article lang="en">
        {r.paragraphs.map((p, pi) => (
          <p key={pi}>
            {p.split(SPLIT).map((part, k) => (k % 2 ? <button class="word" key={k} onClick={() => setOpen(part)}>{part}</button> : part))}
          </p>
        ))}
      </article>
      {open && <WordSheet token={open} found={lookupWord(open, content.words, r.names)} exam={findExamWord(open, content.examWords)} voice={voices.A} onClose={() => setOpen(null)} />}

      {r.questions.length > 0 && <h2>Anladınız mı?</h2>}
      {r.questions.map((q, qi) => (
        <div class="card" key={qi}>
          <p><strong>{q.promptTr}</strong></p>
          <div class="options">
            {orders[qi].map((oi) => {
              const picked = answers[qi];
              const state = picked === null ? '' : oi === q.answerIndex ? 'right' : oi === picked ? 'wrong' : '';
              return <button class={`option ${state}`} disabled={picked !== null} onClick={() => setAnswers((a) => a.map((x, k) => (k === qi ? oi : x)))} key={oi}>{q.options[oi]}</button>;
            })}
          </div>
        </div>
      ))}
      {done ? <p class="score">Tamamlandı ✓</p> : <button class="primary block" onClick={async () => { await completeStep(r.id, 'read'); setDone(true); }}>Okudum</button>}
    </main>
  );
}
