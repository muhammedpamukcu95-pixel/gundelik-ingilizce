import { useEffect, useRef, useState } from 'preact/hooks';
import { content, questionById, TYPES, wordById, type Question, type Word } from '../icerik';
import { save, state } from '../depo';
import { grade, type Grade } from '../tekrar';
import { today, useStore } from './ortak';
import { WordFacts } from './Yds';

const next = (good: boolean) => { const r = state.session!; return save('session', { ...r, at: r.at + 1, good: r.good + (good ? 1 : 0) }); };

/** Runs through the stored list of cards and questions. */
export function Work() {
  const { session: run } = useStore();
  if (!run) return <main class="page"><div class="body stack"><p>Açık bir çalışma yok.</p><a class="big" href="#/">Ana ekrana dön</a></div></main>;
  const step = run.steps[run.at];
  if (!step) return <Finish />;
  const word = step.k === 'w' ? wordById.get(step.id) : undefined;
  const question = step.k === 'q' ? questionById.get(step.id) : undefined;
  return (
    <main class="page white">
      <div class="top">
        <div class="bar"><a href={run.back}>Kapat</a><span class="dim small">{question ? `${TYPES[question.type].name}, ` : ''}{`${run.at + 1} / ${run.steps.length}`}</span></div>
        <div class="track" aria-hidden="true"><i style={{ width: `${(run.at / run.steps.length) * 100}%` }} /></div>
      </div>
      {word ? <WordStep w={word} key={run.at} /> : question ? <QuestionStep q={question} before={run.steps[run.at - 1]?.id} key={run.at} /> : <Missing />}
    </main>
  );
}

/** Content that a later version no longer has. */
function Missing() {
  return <div class="body stack"><p>Bu kart artık yok.</p><button class="big" onClick={() => next(false)}>Sonraki</button></div>;
}

function Finish() {
  const run = useStore().session!;
  const words = run.steps.filter((x) => x.k === 'w').length;
  const qs = run.steps.filter((x) => x.k === 'q').map((x) => state.answers[x.id]).filter(Boolean);
  const close = () => { location.hash = run.back; void save('session', null); };
  return (
    <main class="page">
      <div class="head blue"><div class="bar"><span class="semi">{run.title}</span></div><h1>Bitti, iyi iş.</h1></div>
      <div class="body stack">
        <ul class="card stops">
          {!!words && <li><span class="semi">Çalıştığın kelime</span><span>{words}</span></li>}
          {!!qs.length && <li><span class="semi">Doğru cevap</span><span>{`${qs.filter((a) => a.ok).length} / ${qs.length}`}</span></li>}
        </ul>
        <p class="dim">Bilemediğin kelimeler ve yanlış soruların yarından itibaren yeniden karşına çıkar.</p>
        <button class="big" onClick={close}>Tamam</button>
      </div>
    </main>
  );
}

function WordStep({ w }: { w: Word }) {
  const [open, setOpen] = useState(false);
  // Not awaited: the screen changes at once, so a quick second tap cannot skip a card.
  const done = (g: Grade) => {
    void save('cards', { ...state.cards, [w.id]: grade(state.cards[w.id], w.id, g, today()) });
    void next(g === 'yes');
  };
  return (
    <>
      <div class="body stack" style="gap:22px;padding-top:26px">
        <p class="sentence" lang="en">{w.ex[0]}<b>{w.ex[1]}</b>{w.ex[2]}</p>
        {open ? (
          <>
            <div class="stack" style="gap:6px">
              {w.ex[1].toLowerCase() !== w.text && <p class="semi" lang="en">{w.text}</p>}
              <p class="meaning">{w.meaning}</p>
              <p class="dim">{w.tr}</p>
            </div>
            <WordFacts w={w} />
          </>
        ) : <p class="dim">Cümleden anlamını çıkarmayı dene.</p>}
      </div>
      <div class="foot">
        {open ? (
          <div class="thirds">
            <button class="big open" onClick={() => done('no')}>Bilmedim</button>
            <button class="big open" onClick={() => done('hard')}>Zorlandım</button>
            <button class="big" onClick={() => done('yes')}>Bildim</button>
          </div>
        ) : <button class="big" onClick={() => setOpen(true)}>Anlamını göster</button>}
      </div>
    </>
  );
}

/** Marks the blank that is being asked, also when the passage holds several. */
function Passage({ text, no }: { text: string; no: number }) {
  const hole = `(${no})----`;
  const i = text.indexOf(hole);
  return <p class="passage" lang="en">{i < 0 ? text : <>{text.slice(0, i)}<mark>{`(${no}) ----`}</mark>{text.slice(i + hole.length)}</>}</p>;
}

function QuestionStep({ q, before }: { q: Question; before?: string }) {
  const { flags } = useStore();
  const [pick, setPick] = useState<number | null>(null);
  const ask = useRef<HTMLDivElement>(null);
  const why = useRef<HTMLDivElement>(null);
  const again = q.p !== undefined && q.type === 'paragraf' && questionById.get(before ?? '')?.p === q.p;
  // The passage has just been read: go straight to the next question about it.
  useEffect(() => { if (again) ask.current?.scrollIntoView({ block: 'start' }); else scrollTo(0, 0); }, []);
  useEffect(() => { if (pick !== null) why.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [pick]);

  const choose = (i: number) => {
    setPick(i);
    const old = state.answers[q.id];
    void save('answers', { ...state.answers, [q.id]: { id: q.id, pick: i, ok: i === q.a, day: today(), tries: (old?.tries ?? 0) + 1 } });
  };
  const flag = () => { const f = { ...flags }; if (f[q.id]) delete f[q.id]; else f[q.id] = true; void save('flags', f); };
  const letter = (i: number) => (q.sentences ? q.opts[i].t : 'ABCDE'[i]);
  const right = pick === q.a;
  return (
    <>
      <div class="body stack">
        {q.p !== undefined && <Passage text={content.passages[q.p]} no={q.no} />}
        <div class="stack" ref={ask} style="scroll-margin-top:76px">
          {again && <button class="text-button" style="align-self:flex-start" onClick={() => scrollTo(0, 0)}>Metne dön</button>}
          <div class="stem semi" lang={q.sentences || q.type === 'ceviri' ? undefined : 'en'}>
            {q.type === 'cloze' ? <p lang="tr">{`${q.no} numaralı boşluğa hangisi gelmeli?`}</p> : q.stem.split(' // ').map((x, i) => <p key={i}>{x}</p>)}
          </div>
          <div class="options">
            {q.opts.map((o, i) => (
              <button class={`option ${pick === null ? '' : i === q.a ? 'right' : i === pick ? 'wrong' : ''}`} disabled={pick !== null} onClick={() => choose(i)} key={o.t}>
                <b>{letter(i)}</b><span lang={q.type === 'ceviri' ? undefined : 'en'}>{q.sentences ? q.sentences[i] : o.t}</span>
                {pick !== null && (i === q.a ? <small>Doğru cevap</small> : i === pick && <small>Senin cevabın</small>)}
              </button>
            ))}
          </div>
        </div>
        {pick !== null && (
          <div class="why" ref={why} role="status" style="scroll-margin-bottom:96px">
            <p class="bold">{right ? 'Doğru' : `Doğru cevap ${letter(q.a)}`}</p>
            {q.note ? <p>{q.note}</p> : (
              <>
                <p>{q.opts[q.a].n}</p>
                {!right && <p><b class="semi">{`${letter(pick)} neden olmaz: `}</b>{q.opts[pick].n}</p>}
                <details>
                  <summary>Öteki şıklar</summary>
                  <ul>{q.opts.map((o, i) => i !== q.a && i !== pick && <li key={o.t}><b class="semi">{`${letter(i)}: `}</b>{o.n}</li>)}</ul>
                </details>
              </>
            )}
            <button class="text-button dim" style="justify-self:start" aria-pressed={!!flags[q.id]} onClick={flag}>{flags[q.id] ? 'İşaretlendi: bu soruda hata var' : 'Bu soruda hata var'}</button>
          </div>
        )}
      </div>
      <div class="foot"><button class="big" disabled={pick === null} onClick={() => next(right)}>{pick === null ? 'Bir şık seç' : 'Devam'}</button></div>
    </>
  );
}
