import { useMemo, useState } from 'preact/hooks';
import { useApp, useStored } from '../app/AppContext';
import { AddDocument } from '../docs/AddDocument';
import type { ExamWord } from '../content/types';
import { localDay } from '../progress/day';
import { newCard, review } from '../progress/srs';
import { cardIdOf, makeQuiz, todaysNew } from '../words/exam';

const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const FILTERS: [string, string, (w: ExamWord, studied: Set<string>) => boolean][] = [
  ['all', 'Tüm kelimeler', () => true],
  ['answered', 'Çıkmış sorularda doğru cevap olmuş', (w) => w.answered > 0],
  ['phrasal', 'Phrasal verb', (w) => w.kind === 'phrasal verb'],
  ['own', 'Belgelerimden eklenenler', (w) => w.source === 'mine'],
  ['studied', 'Çalıştıklarım', (w, s) => s.has(cardIdOf(w))],
];

export function ExamWordCard({ w }: { w: ExamWord }) {
  return (
    <>
      <div class="spread"><h2 lang="en">{w.text}</h2>{w.kind && <span class="badge">{w.kind}</span>}</div>
      <p class="meaning">{w.meaningTr}</p>
      {!!w.synonyms.length && <p>Eş anlamlı: <span lang="en">{w.synonyms.join(', ')}</span></p>}
      {w.example && <><p lang="en">{w.example.en}</p><p class="muted">{w.example.tr}</p></>}
      <p class="muted">
        {w.offered > 0 ? `İncelenen çıkmış sorularda ${w.offered} kez şık, ${w.answered} kez doğru cevap.` : w.inTexts > 0 ? `İncelenen çıkmış soru metinlerinde ${w.inTexts} kez geçiyor.` : ''}
      </p>
    </>
  );
}

function Learn({ queue, onEnd }: { queue: ExamWord[]; onEnd: () => void }) {
  const { content, store, recordToday } = useApp();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const w = queue[i];
  const quiz = useMemo(() => w && makeQuiz(w, content.examWords, Math.random), [w]);
  if (!w) return <main class="screen"><h1>Bugünlük tamam</h1><p>{`${queue.length} yeni kelime tekrar listene girdi.`}</p><button class="primary block" onClick={onEnd}>Kelimelere dön</button></main>;

  const pick = async (n: number) => {
    setPicked(n);
    const today = localDay(new Date());
    await store.putCard(review(newCard(cardIdOf(w), today), n === quiz.answerIndex, today));
    await store.addNewWord(today);
    if (i + 1 >= queue.length) await recordToday();
  };
  return (
    <main class="screen">
      <div class="spread"><button class="back-button" onClick={onEnd}>‹ Kelimeler</button><span class="muted">{`${i + 1}/${queue.length}`}</span></div>
      <h1 lang="en">{quiz.prompt}</h1>
      <p class="muted">{quiz.mode === 'meaning' ? 'Anlamı hangisi?' : 'Eş anlamlısı hangisi?'}</p>
      <div class="options">
        {quiz.options.map((o, n) => (
          <button class={`option ${picked === null ? '' : n === quiz.answerIndex ? 'right' : n === picked ? 'wrong' : ''}`} disabled={picked !== null} onClick={() => pick(n)} key={o}>{o}</button>
        ))}
      </div>
      {picked !== null && (
        <>
          <section class="card" aria-live="polite"><ExamWordCard w={w} /></section>
          <button class="primary block" onClick={() => { setPicked(null); setI(i + 1); }}>Sıradaki</button>
        </>
      )}
    </main>
  );
}

export function Words() {
  const { content, store, settings, refresh } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(60);
  const [learning, setLearning] = useState<ExamWord[] | null>(null);
  const today = localDay(new Date());
  const data = useStored(async () => {
    const [cards, started, lists] = await Promise.all([store.getCards(), store.newWordsOn(today), store.getWordLists()]);
    return { cards, lists, mine: new Set(cards.map((c) => c.phraseId)), fresh: todaysNew(content.examWords, cards, settings.newWordsPerDay, started) };
  });
  if (learning) return <Learn queue={learning} onEnd={() => { setLearning(null); refresh(); }} />;

  const chosen = data?.lists.find((l) => `list:${l.name}` === filter);
  const inList = new Set(chosen?.ids);
  // A document's own list can be studied on its own, beyond the daily number.
  const fresh = chosen ? todaysNew(content.examWords.filter((w) => inList.has(w.id)), data!.cards, settings.newWordsPerDay, 0) : data?.fresh ?? [];
  const list = content.examWords
    .filter((w) => (chosen ? inList.has(w.id) : FILTERS.find((f) => f[0] === filter)?.[2](w, data?.mine ?? new Set()) ?? true))
    .filter((w) => !q || fold(w.text).includes(fold(q)) || fold(w.meaningTr).includes(fold(q)));

  return (
    <main class="screen">
      <h1>Kelimeler</h1>
      <button class="primary block" disabled={!fresh.length} onClick={() => setLearning(fresh)}>
        {chosen ? (fresh.length ? `Bu listeden ${fresh.length} yeni kelime çalış` : 'Bu listedeki kelimelerin hepsi tekrarında') : fresh.length ? `Bugünün ${fresh.length} yeni kelimesine başla` : 'Bugünün yeni kelimeleri bitti'}
      </button>
      <input type="search" aria-label="Kelime ara" placeholder="İngilizce ya da Türkçe ara" value={q} onInput={(e) => { setQ((e.target as HTMLInputElement).value); setLimit(60); }} style="width:100%" />
      <select aria-label="Süzgeç" value={filter} onChange={(e) => { setFilter((e.target as HTMLSelectElement).value); setLimit(60); }} style="width:100%;margin-top:8px">
        {FILTERS.map(([f, label]) => <option value={f} key={f}>{label}</option>)}
        {data?.lists.map((l) => <option value={`list:${l.name}`} key={l.name}>{`Belgem: ${l.name}`}</option>)}
      </select>
      <p class="muted">{`${list.length} kelime, sınavda işe yarama sırasıyla`}</p>
      {list.slice(0, limit).map((w) => (
        <div class="card" key={w.id}>
          {open === w.id
            ? <div onClick={() => setOpen(null)}><ExamWordCard w={w} /></div>
            : <button class="plain" aria-expanded={false} onClick={() => setOpen(w.id)}><strong lang="en">{w.text}</strong><span class="muted">{w.meaningTr}</span></button>}
        </div>
      ))}
      {list.length > limit && <button class="block" onClick={() => setLimit(limit + 100)}>Daha fazla göster</button>}
      <AddDocument />
    </main>
  );
}
