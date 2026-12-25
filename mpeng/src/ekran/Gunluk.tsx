import { useEffect, useRef, useState } from 'preact/hooks';
import { content, type Dialog, type Pattern } from '../icerik';
import { save, state, type State } from '../depo';
import { grade } from '../tekrar';
import { Bar, Nav, Room, today, useStore } from './ortak';

const nextDialog = (s: State, not = '') => content.dialogs.find((d) => !s.dialogs[d.id] && d.id !== not) ?? [...content.dialogs].filter((d) => d.id !== not).sort((a, b) => (s.dialogs[a.id] ?? '').localeCompare(s.dialogs[b.id] ?? ''))[0];
const duePatterns = (s: State) => content.patterns.filter((p) => s.cards[p.id] && s.cards[p.id].due <= today());
const say = (p: Pattern, en: string) => p.frame.replace('{}', en);

export function Daily() {
  const s = useStore();
  const d = nextDialog(s);
  const due = duePatterns(s);
  return (
    <main class="page">
      <div class="head yellow">
        <Bar />
        <h1>{`Bugünkü durum: ${d.title.toLocaleLowerCase('tr')}`}</h1>
        <a class="big ink" href={`#/diyalog/${d.id}`}>Diyaloğa başla</a>
      </div>
      <div class="body stack">
        <div class="halves">
          <a class="tile" href="#/kaliplar"><b>Kalıplar</b><span class="dim small">{`${content.patterns.filter((p) => s.cards[p.id]).length} / ${content.patterns.length} denedin`}</span></a>
          <a class="tile" href="#/diyaloglar"><b>Diyaloglar</b><span class="dim small">{`${content.dialogs.filter((x) => s.dialogs[x.id]).length} / ${content.dialogs.length} konuştun`}</span></a>
        </div>
        <h2 class="semi">{due.length ? 'Tekrar zamanı gelen kalıplar' : 'Sıradaki kalıplar'}</h2>
        <PatternRows list={(due.length ? due : [...content.patterns.filter((p) => !s.cards[p.id]), ...content.patterns]).slice(0, 4)} s={s} />
      </div>
      <Nav side="gunluk" />
    </main>
  );
}

function PatternRows({ list, s }: { list: Pattern[]; s: State }) {
  return (
    <div class="rows">
      {list.map((p) => (
        <a class="row" href={`#/kalip/${p.id}`} key={p.id}>
          <span><b lang="en">{p.frame.replace(/\{\}\.?/, '…')}</b><span class="dim small">{p.topic}</span></span>
          <span class="dim small end">{!s.cards[p.id] ? 'yeni' : s.cards[p.id].due <= today() ? 'tekrar et' : 'çalışıldı'}</span>
        </a>
      ))}
    </div>
  );
}

export const Patterns = () => <Room side="gunluk" title="Kalıplar"><PatternRows list={content.patterns} s={useStore()} /></Room>;

export function Dialogs() {
  const s = useStore();
  return (
    <Room side="gunluk" title="Diyaloglar">
      <div class="rows">
        {content.dialogs.map((d) => (
          <a class="row" href={`#/diyalog/${d.id}`} key={d.id}><span><b>{d.title}</b><span class="dim small">{`${d.topic}, ${d.level}`}</span></span><span class="dim small end">{s.dialogs[d.id] ? 'konuştun' : 'yeni'}</span></a>
        ))}
      </div>
    </Room>
  );
}

export function PatternScreen({ id }: { id: string }) {
  const p = content.patterns.find((x) => x.id === id);
  const [i, setI] = useState(0);
  const [test, setTest] = useState<{ at: number; shown: boolean; good: number } | null>(null);
  if (!p) return <Room side="gunluk" title="Bu kalıp artık yok"><a class="big ink" href="#/kaliplar">Kalıplara dön</a></Room>;
  const top = <div class="top plain"><div class="bar"><a href="#/gunluk">Kapat</a><span class="dim small">{test && test.at < p.slots.length ? `${test.at + 1} / ${p.slots.length}` : p.topic}</span></div></div>;

  if (test && test.at >= p.slots.length) {
    return (
      <main class="page white">{top}
        <div class="body stack"><p class="meaning">{`${p.slots.length} cümlenin ${test.good} tanesini söyledin.`}</p><p class="dim">{test.good === p.slots.length ? 'Bu kalıp birkaç gün sonra yeniden karşına çıkar.' : 'Bu kalıp yarın yeniden karşına çıkar.'}</p></div>
        <div class="foot"><button class="big ink open" onClick={() => setTest({ at: 0, shown: false, good: 0 })}>Baştan dene</button><a class="big ink" href="#/gunluk">Tamam</a></div>
      </main>
    );
  }
  if (test) {
    const slot = p.slots[test.at];
    const mark = (ok: boolean) => {
      const good = test.good + (ok ? 1 : 0);
      if (test.at + 1 === p.slots.length) void save('cards', { ...state.cards, [p.id]: grade(state.cards[p.id], p.id, good === p.slots.length ? 'yes' : 'no', today()) });
      setTest({ at: test.at + 1, shown: false, good });
    };
    return (
      <main class="page white">{top}
        <div class="body stack" style="gap:20px"><p class="dim">İngilizcesini sesli söyle</p><p class="meaning">{slot.tr}</p>{test.shown && <div class="frame"><p lang="en">{say(p, slot.en)}</p></div>}</div>
        <div class="foot">{test.shown
          ? <div class="halves"><button class="big ink open" onClick={() => mark(false)}>Bilemedim</button><button class="big ink" onClick={() => mark(true)}>Söyledim</button></div>
          : <button class="big ink" onClick={() => setTest({ ...test, shown: true })}>Söyledim, göster</button>}</div>
      </main>
    );
  }
  return (
    <main class="page white">{top}
      <div class="body stack" style="gap:20px">
        <div class="frame" aria-live="polite"><p lang="en">{say(p, p.slots[i].en)}</p><p>{p.slots[i].tr}</p></div>
        <div class="stack" style="gap:10px">
          <p class="semi">Boşluğu değiştir, cümleyi sesli söyle</p>
          <div class="chips">{p.slots.map((x, n) => <button class="chip" lang="en" aria-pressed={n === i} onClick={() => setI(n)} key={x.en}>{x.en}</button>)}</div>
        </div>
        <div class="stack" style="gap:6px"><p class="semi">Ne zaman kullanılır?</p><p class="dim">{p.use}</p></div>
      </div>
      <div class="foot"><button class="big ink" onClick={() => setTest({ at: 0, shown: false, good: 0 })}>Türkçesinden dene</button></div>
    </main>
  );
}

function Bubble({ d, i, tr }: { d: Dialog; i: number; tr: boolean }) {
  const l = d.lines[i];
  return <div class={`bubble ${l.me ? 'me' : ''}`}><span class="dim small">{l.me ? 'Sen' : d.other}</span><p lang="en">{l.en}</p>{tr && <span class="dim">{l.tr}</span>}</div>;
}

export function DialogScreen({ id }: { id: string }) {
  const { settings } = useStore();
  const d = content.dialogs.find((x) => x.id === id);
  const firstTurn = (from: number) => { let n = from; while (d && n < d.lines.length && !d.lines[n].me) n++; return n; };
  const [at, setAt] = useState(() => firstTurn(0)); // the line the user has to say
  const [stage, setStage] = useState<'say' | 'hint' | 'shown'>('say');
  const [good, setGood] = useState(0);
  const [reading, setReading] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!reading) end.current?.scrollIntoView({ block: 'end' }); }, [at, stage]);
  if (!d) return <Room side="gunluk" title="Bu diyalog artık yok"><a class="big ink" href="#/diyaloglar">Diyaloglara dön</a></Room>;

  const turns = d.lines.filter((l) => l.me).length;
  const over = at >= d.lines.length;
  const upTo = reading ? d.lines.length : over ? d.lines.length : at + (stage === 'shown' ? 1 : 0);
  const mark = (ok: boolean) => {
    const n = firstTurn(at + 1);
    if (ok) setGood(good + 1);
    if (n >= d.lines.length) void save('dialogs', { ...state.dialogs, [d.id]: today() });
    setAt(n); setStage('say');
  };
  const hint = over ? '' : d.lines[at].en.split(' ').slice(0, 3).join(' ') + ' …';
  return (
    <main class="page">
      <div class="top plain white"><div class="bar"><a href="#/gunluk">Kapat</a><button class="text-button" onClick={() => save('settings', { ...settings, translate: !settings.translate })}>{settings.translate ? 'Türkçeyi gizle' : 'Türkçeyi göster'}</button></div></div>
      <div class="body stack" style="gap:12px">
        <h1 class="meaning">{d.title}</h1>
        {!reading && at === firstTurn(0) && stage === 'say' && <button class="text-button" style="align-self:flex-start" onClick={() => setReading(true)}>Önce tamamını oku</button>}
        {!reading && upTo === 0 && <p class="dim">{`Karşında: ${d.other}. Önce sen konuşuyorsun.`}</p>}
        {d.lines.slice(0, upTo).map((_, i) => <Bubble d={d} i={i} tr={settings.translate} key={i} />)}
        <div ref={end} style="scroll-margin-bottom:230px" />
      </div>
      <div class="foot">
        {reading ? <button class="big sun" onClick={() => { setReading(false); scrollTo(0, 0); }}>Şimdi ben konuşayım</button>
          : over ? (
            <>
              <p class="semi">{`Diyalog bitti. ${turns} cümlenin ${good} tanesini söyledin.`}</p>
              <div class="halves"><button class="big ink open" onClick={() => { setAt(firstTurn(0)); setGood(0); setStage('say'); scrollTo(0, 0); }}>Baştan</button><a class="big sun" href={`#/diyalog/${nextDialog(state, d.id).id}`}>Sıradaki</a></div>
            </>
          ) : stage === 'shown' ? (
            <div class="halves"><button class="big ink open" onClick={() => mark(false)}>Bilemedim</button><button class="big sun" onClick={() => mark(true)}>Söyledim</button></div>
          ) : (
            <>
              <p><span class="dim small">Sıra sende, İngilizce söyle:</span><br /><b>{d.lines[at].tr}</b></p>
              {stage === 'hint' && <p lang="en" class="semi">{hint}</p>}
              <div class="hint-row"><button class="big ink open" disabled={stage === 'hint'} onClick={() => setStage('hint')}>İpucu</button><button class="big sun" onClick={() => setStage('shown')}>Söyledim, göster</button></div>
            </>
          )}
      </div>
    </main>
  );
}
