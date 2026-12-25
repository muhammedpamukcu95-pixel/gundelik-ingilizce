import { useEffect, useState } from 'preact/hooks';
import { useApp, useStored } from '../../app/AppContext';
import { toHash } from '../../app/router';
import { localDay } from '../../progress/day';
import { newCard } from '../../progress/srs';
import { cardIdOf, findExamWord } from '../../words/exam';
import { Cutout } from '../../yds/Cutout';
import type { ParsedQuestion } from '../../yds/pdf/parse';
import { answerNow, isMistake } from '../../yds/score';
import { TYPE_TR, typeOf, type StoredAnswer, type StoredExam, type YdsType } from '../../yds/types';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
interface Item { exam: StoredExam; q: ParsedQuestion; type: YdsType; id: string }

export function Solve({ set, type }: { set: string; type: string }) {
  const { content, store, recordToday, refresh } = useApp();
  // The list is fixed when the screen opens, so a mistake does not vanish while it is being read.
  const [items, setItems] = useState<Item[] | null>(null);
  const [answers, setAnswers] = useState<Map<string, StoredAnswer>>(new Map());
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [asText, setAsText] = useState(false);
  const cards = useStored(async () => new Set((await store.getCards()).map((c) => c.phraseId)));

  useEffect(() => {
    Promise.all([store.getExams(), store.getAnswers()]).then(([exams, given]) => {
      const m = new Map(given.map((a) => [a.id, a]));
      const list = exams
        .filter((e) => set === 'all' || set === 'mistakes' || e.id === set)
        .sort((a, b) => a.fileName.localeCompare(b.fileName) || a.firstPage - b.firstPage)
        .flatMap((exam) => exam.questions.map((q): Item => ({ exam, q, type: typeOf(exam.kind, q.no), id: `${exam.id}:${q.no}` })))
        .filter((i) => type === 'all' || i.type === type)
        .filter((i) => set !== 'mistakes' || (m.has(i.id) && isMistake(m.get(i.id)!)));
      setAnswers(m);
      setItems(list);
      const next = set === 'mistakes' ? 0 : list.findIndex((i) => !m.has(i.id));
      setAt(Math.max(0, next));
    });
  }, []);

  const back = <a class="back" href={toHash({ name: 'yds' })}>‹ Sorular</a>;
  if (!items) return <main class="screen">{back}<p class="muted">Yükleniyor…</p></main>;
  if (!items.length) return <main class="screen">{back}<p>{set === 'mistakes' ? 'Yanlış listen boş.' : 'Burada soru yok. Sorular sekmesinden bir belge ekle.'}</p></main>;

  const { exam, q, type: t, id } = items[at];
  const before = set === 'mistakes' ? undefined : answers.get(id);
  const chosen = picked ?? before?.choice ?? null;
  const shown = chosen !== null;
  const go = (n: number) => { setPicked(null); setAt(n); window.scrollTo?.(0, 0); };

  const choose = async (letter: string) => {
    if (!q.answer) return;
    setPicked(letter);
    const a = answerNow(answers.get(id), { id, type: t, choice: letter, correct: letter === q.answer, day: localDay(new Date()) });
    setAnswers(new Map(answers).set(id, a));
    await store.putAnswer(a);
    await recordToday();
  };
  const again = () => { setPicked(null); const m = new Map(answers); m.delete(id); setAnswers(m); };

  const picture = !!q.areas?.length && (!asText || !q.complete);
  const words = shown && t === 'vocab' && q.complete ? q.options.map((o) => findExamWord(o, content.examWords)) : [];
  const correct = items.filter((i) => answers.get(i.id)?.correct).length;
  const solved = items.filter((i) => answers.has(i.id)).length;

  return (
    <main class="screen">
      {back}
      <div class="spread"><h1>{set === 'mistakes' ? 'Yanlışlarım' : set === 'all' ? TYPE_TR[type as YdsType] : exam.title}</h1><span class="muted">{`${at + 1}/${items.length}`}</span></div>
      <p class="muted">{`${exam.title} · Soru ${q.no} · ${TYPE_TR[t]}`}</p>
      {picture ? (
        <>
          {!!q.passageAreas.length && <Cutout fileId={exam.fileId} areas={q.passageAreas} label={`${q.no}. sorunun parçası`} />}
          <Cutout fileId={exam.fileId} areas={q.areas} label={`${q.no}. soru`} />
        </>
      ) : (
        <>
          {q.passage && <article class="card passage" lang="en">{q.passage}</article>}
          {q.stem && <p class="stem" lang="en">{q.stem}</p>}
        </>
      )}
      <div class={picture ? 'options letters' : 'options'}>
        {LETTERS.map((l, i) => (
          <button class={`option ${shown ? (l === q.answer ? 'right' : l === chosen ? 'wrong' : '') : ''}`} disabled={shown || !q.answer} onClick={() => choose(l)} key={l}>
            <strong>{l}</strong>{!picture && <span>{q.options[i]}</span>}
          </button>
        ))}
      </div>
      {q.complete && !!q.areas?.length && <button class="mini" onClick={() => setAsText(!asText)}>{asText ? 'Görüntü olarak göster' : 'Metin olarak göster'}</button>}
      {!q.answer && <p class="warn">Bu sorunun cevabı belgede bulunamadı.</p>}
      {shown && (
        <section class="card" aria-live="polite">
          <p class={chosen === q.answer ? 'ok' : 'bad'}><strong>{chosen === q.answer ? 'Doğru' : `Yanlış. Doğru cevap ${q.answer}`}</strong></p>
          {q.explain && !words.every(Boolean) && <p class="explain">{q.explain.replace(/\s*Diğer Şıklar:\s*/, '\n').replace(/\s*\|\s*/g, '\n')}</p>}
          {words.some(Boolean) && (
            <ul class="word-rows">
              {words.map((w, i) => w && (
                <li key={i}>
                  <span><strong lang="en">{w.text}</strong> {w.meaningTr}</span>
                  {cards?.has(cardIdOf(w)) ? <span class="ok">Listede</span> : (
                    <button class="mini" aria-label={`${w.text} tekrar listeme ekle`} onClick={async () => { await store.putCard(newCard(cardIdOf(w), localDay(new Date()))); refresh(); }}>Ekle</button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {before && !picked && <button onClick={again}>Yeniden çöz</button>}
        </section>
      )}
      <div class="row solve-nav">
        <button disabled={at === 0} onClick={() => go(at - 1)}>‹ Önceki</button>
        <span class="muted">{`${solved} çözüldü, ${correct} doğru`}</span>
        <button class="primary" disabled={at + 1 >= items.length} onClick={() => go(at + 1)}>Sonraki ›</button>
      </div>
      <details class="card">
        <summary>Soruya git</summary>
        <div class="grid-nav">
          {items.slice(0, 400).map((i, n) => {
            const a = answers.get(i.id);
            return <button class={`${a ? (a.correct ? 'right' : 'wrong') : ''} ${n === at ? 'on' : ''}`} aria-label={`Soru ${n + 1}`} onClick={() => go(n)} key={i.id}>{set === 'all' || set === 'mistakes' ? n + 1 : i.q.no}</button>;
          })}
        </div>
      </details>
    </main>
  );
}
