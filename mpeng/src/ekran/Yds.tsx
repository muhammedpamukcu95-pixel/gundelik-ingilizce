import { useState } from 'preact/hooks';
import { content, TYPES, TYPE_KEYS, type QType } from '../icerik';
import { save } from '../depo';
import { daysUntil } from '../gun';
import { dueWords, makePlan, mistakes, newWords, type Step } from '../plan';
import { BOOKLETS } from '../osym';
import { Bar, Nav, Room, start, today, useStore } from './ortak';

const minutes = (n: number) => `${Math.max(1, Math.round(n))} dk`;

export function Yds() {
  const s = useStore();
  const day = today();
  const left = daysUntil(s.settings.examDay, day);
  const plan = makePlan(content, s, s.settings.minutes, day);
  const run = s.session;
  const seen = plan.focus ? content.questions.filter((q) => q.type === plan.focus && s.answers[q.id]) : [];
  const ok = seen.filter((q) => s.answers[q.id].ok).length;
  return (
    <main class="page">
      <div class="head blue">
        <Bar />
        <h1>Yolculuk kaç dakika?</h1>
        <div class="thirds">
          {[10, 20, 40].map((m) => <button class="time" aria-pressed={s.settings.minutes === m} onClick={() => save('settings', { ...s.settings, minutes: m })} key={m}>{`${m} dk`}</button>)}
        </div>
      </div>
      <div class="body stack">
        {run && run.back === '#/' && (
          <a class="big open" href="#/calis">{`Yarım kalan yolculuğa dön (${run.at}/${run.steps.length})`}</a>
        )}
        <section class="card stack">
          {plan.steps.length ? (
            <>
              <ul class="stops">{plan.stops.map((x) => <li key={x.name}><span class="semi">{x.name}</span><span class="dim small">{minutes(x.min)}</span></li>)}</ul>
              <button class="big" onClick={() => start(plan.steps, `${s.settings.minutes} dakikalık yolculuk`, '#/')}>Başla</button>
            </>
          ) : <p>Bugünlük her şeyi bitirdin. Tekrar edilecek kelimeler yarın gelecek; istersen aşağıdan yeniden çözebilirsin.</p>}
        </section>
        <div class="halves">
          <a class="tile" href="#/kelimeler"><b>Kelimeler</b><span class="dim small">{`${content.words.length - newWords(content, s).length} / ${content.words.length} başladın`}</span></a>
          <a class="tile" href="#/sorular"><b>Sorular</b><span class="dim small">{`${Object.keys(s.answers).length} / ${content.questions.length} çözdün`}</span></a>
        </div>
        <p class="dim small">
          {left > 0 ? `Sınava ${left} gün var. ` : left === 0 ? 'Sınav bugün. Başarılar! ' : ''}
          {plan.focus && (seen.length
            ? `${TYPES[plan.focus].name} sorularında ${seen.length} soruda ${ok} doğrun var; sana en çok puanı şimdi bu tip getirir.`
            : `${TYPES[plan.focus].name} sorularının sınavdaki payı ${TYPES[plan.focus].exam}/80; bugünün soruları oradan başlıyor.`)}
        </p>
      </div>
      <Nav side="yds" />
    </main>
  );
}

const fold = (t: string) => t.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const steps = (k: Step['k'], list: { id: string }[]): Step[] => list.map((x) => ({ k, id: x.id }));

const KINDS = [['', 'Hepsi'], ['fiil', 'Fiil'], ['isim', 'İsim'], ['sıfat', 'Sıfat'], ['zarf', 'Zarf'], ['phrasal verb', 'Phrasal verb'], ['bağlaç', 'Bağlaç'], ['edat', 'Edat'], ['kalıp', 'Kalıp']] as const;

export function Words() {
  const s = useStore();
  const [kind, setKind] = useState('');
  const [limit, setLimit] = useState(60);
  const [find, setFind] = useState('');
  const [open, setOpen] = useState('');
  const due = dueWords(content, s, today());
  const inKind = (w: { kind: string }) => !kind || w.kind === kind;
  const fresh = newWords(content, s).filter(inKind).slice(0, 10);
  const all = content.words.filter(inKind);
  const list = all.filter((w) => !find || fold(w.text).includes(fold(find)) || fold(w.meaning).includes(fold(find)));
  return (
    <Room side="yds" title="Kelimeler">
      {!!due.length && <button class="big" onClick={() => start(steps('w', due), 'Kelime tekrarı', '#/kelimeler')}>{`${due.length} kelimeyi tekrar et`}</button>}
      {!!fresh.length && <button class={`big ${due.length ? 'open' : ''}`} onClick={() => start(steps('w', fresh), 'Yeni kelimeler', '#/kelimeler')}>{`${fresh.length} yeni ${kind ? KINDS.find((k) => k[0] === kind)![1].toLocaleLowerCase('tr') : 'kelime'} öğren`}</button>}
      <input class="field" type="search" aria-label="Kelime ara" placeholder="İngilizce ya da Türkçe ara" value={find} onInput={(e) => setFind(e.currentTarget.value)} />
      <div class="scroller" role="group" aria-label="Kelime türü">{KINDS.map(([k, name]) => <button class="chip" aria-pressed={kind === k} onClick={() => { setKind(k); setLimit(60); }} key={k}>{name}</button>)}</div>
      <p class="dim small">{`${list.length} kelime, ${all.filter((w) => s.cards[w.id]).length} tanesine başladın`}</p>
      <div class="rows">
        {list.slice(0, limit).map((w) => (
          <div key={w.id}>
            <button class="row" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? '' : w.id)}>
              <span><b lang="en">{w.text}</b><span class="dim small">{w.meaning}</span></span>
              <span class="dim small end">{s.cards[w.id] ? (s.cards[w.id].box >= 3 ? 'oturdu' : 'çalışılıyor') : 'yeni'}</span>
            </button>
            {open === w.id && <div class="stack" style="padding-bottom:16px"><p lang="en">{w.ex.join('')}</p><p class="dim">{w.tr}</p><WordFacts w={w} /></div>}
          </div>
        ))}
        {!list.length && <p class="row dim">Bu aramayla eşleşen kelime yok.</p>}
      </div>
      {list.length > limit && <button class="big open" onClick={() => setLimit(limit + 100)}>Daha fazla göster</button>}
    </Room>
  );
}

export function WordFacts({ w }: { w: (typeof content.words)[number] }) {
  return (
    <dl class="facts">
      {w.syn && <><dt>Eş anlamlı</dt><dd lang="en">{w.syn}</dd></>}
      {w.ant && <><dt>Karşıt</dt><dd lang="en">{w.ant}</dd></>}
      {w.col && <><dt>Birlikte</dt><dd lang="en">{w.col}</dd></>}
      <dt>Tür</dt><dd>{w.kind}</dd>
    </dl>
  );
}

export function Questions() {
  const s = useStore();
  const wrong = mistakes(content, s, today());
  const of = (t: QType) => content.questions.filter((q) => q.type === t);
  const go = (t: QType) => {
    const all = of(t);
    const fresh = all.filter((q) => !s.answers[q.id]);
    void start(steps('q', fresh.length ? fresh : all), TYPES[t].name, '#/sorular');
  };
  return (
    <Room side="yds" title="Sorular">
      <button class="big" onClick={() => start(steps('q', content.questions), 'Deneme 1', '#/sorular')}>Deneme 1: 80 soru, sınav sırasıyla</button>
      {!!wrong.length && <button class="big open" onClick={() => start(steps('q', wrong), 'Yanlışlarım', '#/sorular')}>{`${wrong.length} yanlışımı yeniden çöz`}</button>}
      <div class="rows">
        {TYPE_KEYS.map((t) => {
          const done = of(t).filter((q) => s.answers[q.id]);
          return (
            <button class="row" onClick={() => go(t)} key={t}>
              <span><b>{TYPES[t].name}</b><span class="dim small">{`Sınavda ${TYPES[t].exam} soru`}</span></span>
              <span class="dim small end">{done.length ? `${done.filter((q) => s.answers[q.id].ok).length} doğru / ${done.length}` : 'başlamadın'}</span>
            </button>
          );
        })}
      </div>
      <a class="tile" href="#/osym"><b>Çıkmış sınavlar</b><span class="dim small">ÖSYM'nin kendi sitesindeki kitapçıklar</span></a>
    </Room>
  );
}

export function Osym() {
  return (
    <Room side="yds" title="Çıkmış sınavlar">
      <p class="dim">Kitapçıkların telifi ÖSYM'ye ait olduğu için uygulamada yer almaz. Dokununca ÖSYM'nin sitesinde açılır; internet gerekir.</p>
      {([['Tam kitapçıklar', true], ["Soruların %10'u yayımlananlar", false]] as const).map(([title, full]) => (
        <section class="stack" key={title}>
          <h2 class="semi">{title}</h2>
          <div class="rows">{BOOKLETS.filter((b) => b.full === full).map((b) => <a class="row" href={b.url} target="_blank" rel="noopener noreferrer" key={b.url}><b>{b.title}</b><span class="dim small end">PDF</span></a>)}</div>
        </section>
      ))}
    </Room>
  );
}
