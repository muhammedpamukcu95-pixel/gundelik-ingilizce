import { useMemo, useRef, useState } from 'preact/hooks';
import { useApp } from '../../app/AppContext';
import { parseLine } from '../../content/markup';
import type { Dialog } from '../../content/types';
import { blanksOf, makeChoices } from '../../practice/blanks';
import { checkTyped } from '../../practice/compare';
import { localDay } from '../../progress/day';
import { newCard, review } from '../../progress/srs';
import { NextStep } from './NextStep';

type Feedback = { kind: 'right' | 'almost' | 'wrong'; text: string } | null;

export function CompleteStep({ dialog }: { dialog: Dialog }) {
  const { content, store, completeStep } = useApp();
  const blanks = useMemo(() => blanksOf(dialog), [dialog]);
  const pool = useMemo(
    () => content.dialogs.filter((d) => d.placeId === dialog.placeId).flatMap((d) => blanksOf(d).map((b) => b.answer)),
    [content, dialog],
  );
  const choices = useMemo(() => blanks.map((b) => makeChoices(b.answer, pool, Math.random)), [blanks, pool]);

  const [round, setRound] = useState<1 | 2 | 3>(1);
  const [index, setIndex] = useState(0);
  const [filled, setFilled] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [typed, setTyped] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const mistakes = useRef(new Set<string>());

  const current = blanks[index];

  const answerChoice = (opt: string) => {
    setPicked(opt);
    if (opt === current.answer) setFeedback({ kind: 'right', text: 'Doğru ✓' });
    else {
      mistakes.current.add(current.phraseId);
      setFeedback({ kind: 'wrong', text: `Doğrusu: ${current.answer}` });
    }
    setFilled((f) => new Set(f).add(index));
  };

  const answerTyped = (e: Event) => {
    e.preventDefault();
    const r = checkTyped(current.answer, typed);
    if (r === 'correct') setFeedback({ kind: 'right', text: 'Doğru ✓' });
    else if (r === 'almost') setFeedback({ kind: 'almost', text: `Neredeyse: ${current.answer}` });
    else {
      mistakes.current.add(current.phraseId);
      setFeedback({ kind: 'wrong', text: `Yanlış: ${current.answer}` });
    }
    setFilled((f) => new Set(f).add(index));
  };

  const finish = async () => {
    const today = localDay(new Date());
    const cards = await store.getCards();
    for (const id of mistakes.current) {
      const existing = cards.find((c) => c.phraseId === id);
      await store.putCard(existing ? review(existing, false, today) : newCard(id, today));
    }
    await completeStep(dialog.id, 'complete');
    setRound(3);
  };

  const next = () => {
    setFeedback(null);
    setPicked(null);
    setTyped('');
    if (index + 1 < blanks.length) return setIndex(index + 1);
    if (round === 1) {
      setRound(2);
      setIndex(0);
      setFilled(new Set());
    } else {
      finish();
    }
  };

  if (round === 3) {
    const n = mistakes.current.size;
    return (
      <section>
        <p class="score">{n ? `${n} ifade tekrar listenize eklendi.` : 'Hepsi doğru, harika!'}</p>
        <NextStep dialogId={dialog.id} step="roleplay" />
      </section>
    );
  }
  if (!current) return <p class="muted">Bu diyalogda boşluk yok.</p>;

  return (
    <section>
      <div class="spread">
        <strong>{round === 1 ? '1. tur: Doğru ifadeyi seçin' : '2. tur: Yazarak doldurun'}</strong>
        <span class="muted">{`${index + 1}/${blanks.length}`}</span>
      </div>
      {dialog.lines.map((line, li) => (
        <div class={`bubble ${line.speaker === 'B' ? 'me' : ''}`} key={li}>
          <div class="speaker">{dialog.speakers[line.speaker]}</div>
          <p lang="en" class="en">
            {parseLine(line.en).map((s, si) => {
              if (s.kind === 'text') return <span key={si}>{s.text}</span>;
              const bi = blanks.findIndex((b) => b.line === li && b.seg === si);
              const isCurrent = bi === index;
              const show = bi < index || filled.has(bi);
              return <span class={`blank-slot ${isCurrent ? 'current' : ''}`} key={si}>{show ? s.text : '_____'}</span>;
            })}
          </p>
        </div>
      ))}
      <div class="card answer-box">
        {round === 1 ? (
          <div class="options">
            {choices[index].map((opt) => (
              <button
                class={`option ${feedback && opt === current.answer ? 'right' : ''} ${feedback && opt === picked && opt !== current.answer ? 'wrong' : ''}`}
                disabled={!!feedback}
                onClick={() => answerChoice(opt)}
                key={opt}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={answerTyped} class="row">
            <input
              type="text" lang="en" autocapitalize="off" autocomplete="off" spellcheck={false}
              value={typed} disabled={!!feedback} aria-label="Cevabınız"
              onInput={(e) => setTyped((e.target as HTMLInputElement).value)}
              style="flex:1"
            />
            {!feedback && <button class="primary" type="submit">Kontrol et</button>}
          </form>
        )}
        {feedback && (
          <>
            <p class={feedback.kind === 'right' ? 'ok' : feedback.kind === 'almost' ? 'warn' : 'bad'}>{feedback.text}</p>
            <button class="primary block" onClick={next}>Devam</button>
          </>
        )}
      </div>
    </section>
  );
}
