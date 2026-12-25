// Turns the plain text files in content/ into src/icerik.json and refuses anything incomplete.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const fail = (m) => { throw new Error(m); };
const sources = [];

/** Every file must say where its text comes from; content without a licence never gets into the app. */
function read(name) {
  const text = readFileSync(new URL(`content/${name}`, root), 'utf8');
  const m = /Özgün(?: metin)?: ([^,\n]+), (CC BY(?:-SA)? 4\.0|CC0)/.exec(text.split('\n').filter((l) => l.startsWith('#')).join('\n'));
  if (!m) fail(`${name}: kaynak ve lisans satırı yok`);
  sources.push({ file: name, source: m[1], licence: m[2] });
  return text.split('\n').filter((l) => !l.startsWith('#'));
}
const cells = (l, n, where) => {
  const c = l.split(' | ').map((s) => s.trim());
  return c.length === n && c.every(Boolean) ? c : fail(`${where}: ${n} dolu alan bekleniyor: ${l}`);
};
const unique = (list, what) => new Set(list).size === list.length || fail(`${what}: tekrar eden kayıt`);

// --- words
const IRREGULAR = { came: 'come', brought: 'bring', drew: 'draw', gave: 'give', took: 'take', taken: 'take', made: 'make', got: 'get', getting: 'get', gets: 'get', did: 'do', done: 'do', does: 'do', laid: 'lay', sought: 'seek', overcame: 'overcome', withdrew: 'withdraw', withdrawn: 'withdraw', ran: 'run', stood: 'stand', left: 'leave', fell: 'fall', fallen: 'fall', kept: 'keep' };
const missing = [];
function split(sentence, word) {
  const [head, ...rest] = word.split(' ');
  const tail = rest.length ? ` ${rest.join(' ')}` : '';
  const stem = head.replace(/e$/, '').slice(0, Math.max(3, head.length - 2));
  // The exact word first; only then its inflected forms ("so" must not find "some").
  for (const fits of [(w) => w === head, (w) => IRREGULAR[w] === head, (w) => head.length > 3 && w.startsWith(stem)]) for (const m of sentence.matchAll(/[A-Za-z-]+/g)) {
    const w = m[0].toLowerCase();
    if (fits(w) && sentence.slice(m.index + w.length).startsWith(tail)) {
      const end = m.index + w.length + tail.length;
      return [sentence.slice(0, m.index), sentence.slice(m.index, end), sentence.slice(end)];
    }
  }
  missing.push(word); return ['', '', ''];
}
const extra = new Map(read('kelime-ek.txt').filter(Boolean).map((l) => { const [w, ant, col] = cells(l, 3, 'kelime-ek.txt'); return [w, { ant: ant === '-' ? '' : ant, col }]; }));
const KINDS = ['fiil', 'isim', 'sıfat', 'zarf', 'phrasal verb', 'kalıp', 'bağlaç', 'edat'];
const words = ['kelimeler.txt', 'baglac-edat.txt'].flatMap((file) => read(file).filter(Boolean).map((l) => {
  const [text, kind, meaning, syn, ex, tr] = cells(l, 6, file);
  KINDS.includes(kind) || fail(`${text}: bilinmeyen tür ${kind}`);
  return { id: `w:${text.replace(/ /g, '-')}`, text, kind, meaning, syn: syn === '-' ? '' : syn, ...(extra.get(text) ?? { ant: '', col: '' }), ex: split(ex, text), tr };
}));
if (missing.length) fail(`örnek cümlesinde kendisi geçmeyen kelimeler: ${missing.join(', ')}`);
for (const w of extra.keys()) words.some((x) => x.text === w) || fail(`kelime-ek.txt: "${w}" listede yok`);
unique(words.map((w) => w.id), 'kelimeler');

// --- questions
const TYPES = { kelime: 6, dilbilgisi: 10, cloze: 10, tamamlama: 10, ceviri: 6, paragraf: 20, diyalog: 5, yakin: 4, parcatamamlama: 4, butunluk: 5 };
const passages = [];
const questions = [];
let type = ''; let q = null; let passage = null;
const close = () => {
  if (!q) return;
  const where = `soru ${questions.length + 1}`;
  if (type === 'butunluk') {
    q.sentences.length === 5 || fail(`${where}: 5 cümle olmalı`);
    q.a >= 0 && q.note || fail(`${where}: fazla cümle ya da açıklama yok`);
    q.opts = ['I', 'II', 'III', 'IV', 'V'].map((t) => ({ t, n: '' }));
  } else {
    q.opts.length === 5 || fail(`${where}: 5 şık olmalı, ${q.opts.length} var`);
    q.opts.filter((o) => o.right).length === 1 || fail(`${where}: tek doğru şık olmalı`);
    unique(q.opts.map((o) => o.t), where);
  }
  questions.push({ ...q, no: questions.length + 1, id: `d1-${questions.length + 1}`, type });
  q = null;
};
for (const line of [...read('sorular-1.txt'), '', ...read('sorular-2.txt'), '']) {
  const rest = line.slice(2).trim();
  if (line.startsWith('@ ')) { close(); type = rest; passage = null; TYPES[type] || fail(`bilinmeyen tip ${type}`); }
  else if (line.startsWith('P ')) { close(); passages.push(rest); passage = passages.length - 1; }
  else if (line.startsWith('Q ')) { close(); q = { stem: rest, opts: [], a: -1, ...(passage === null ? {} : { p: passage }) }; }
  else if (line.startsWith('+ ') || line.startsWith('- ')) { const [t, n] = cells(rest, 2, `soru ${questions.length + 1}`); q.opts.push({ t, n, right: line[0] === '+' }); }
  else if (/^S\*? /.test(line)) {
    q ??= { stem: 'Hangi cümle parçanın anlam bütünlüğünü bozuyor?', opts: [], a: -1, sentences: [] };
    if (line[1] === '*') q.a = q.sentences.length;
    q.sentences.push(line.replace(/^S\*? /, '').trim());
  } else if (line.startsWith('N ')) { q.note = rest; close(); } else if (line.trim()) fail(`anlaşılmayan satır: ${line}`);
}
close();
for (const [t, n] of Object.entries(TYPES)) questions.filter((x) => x.type === t).length === n || fail(`${t}: ${n} soru olmalı`);
unique(questions.map((x) => x.stem + (x.sentences ?? []).join('')), 'sorular');
for (const x of questions.filter((y) => y.type === 'cloze')) (x.stem === `(${x.no})` && passages[x.p].includes(`(${x.no})----`)) || fail(`cloze ${x.no}: boşluk numarası tutmuyor`);

// The right answer is written first in the source, so its place is dealt out here: every letter equally often.
let seed = 20261225;
const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const free = questions.filter((x) => x.type !== 'butunluk');
const places = shuffle(free.map((_, i) => i % 5));
free.forEach((x, i) => {
  const wrong = shuffle(x.opts.filter((o) => !o.right));
  wrong.splice(places[i], 0, x.opts.find((o) => o.right));
  x.opts = wrong.map(({ t, n }) => ({ t, n }));
  x.a = places[i];
});

// --- patterns and dialogues
const patterns = [];
for (const l of read('kaliplar.txt').filter(Boolean)) {
  if (l.startsWith('= ')) { const [id, topic, frame, use] = cells(l.slice(2), 4, 'kaliplar.txt'); frame.includes('{}') || fail(`${id}: boşluk yok`); patterns.push({ id: `k:${id}`, topic, frame, use, slots: [] }); }
  else { const [en, tr] = cells(l.slice(2), 2, 'kaliplar.txt'); patterns.at(-1).slots.push({ en, tr }); }
}
patterns.every((p) => p.slots.length === 5) || fail('kaliplar.txt: her kalıpta 5 boşluk olmalı');
unique(patterns.map((p) => p.id), 'kaliplar');
const dialogs = [];
for (const l of read('diyaloglar.txt').filter(Boolean)) {
  if (l.startsWith('= ')) { const [id, topic, level, title, other] = cells(l.slice(2), 5, 'diyaloglar.txt'); dialogs.push({ id: `d:${id}`, topic, level, title, other, lines: [] }); continue; }
  const m = /^(Sen|O): (.+?) = (.+)$/.exec(l) ?? fail(`diyaloglar.txt: ${l}`);
  dialogs.at(-1).lines.push({ me: m[1] === 'Sen', en: m[2], tr: m[3] });
}
dialogs.every((d) => d.lines.filter((x) => x.me).length >= 3) || fail('diyaloglar.txt: en az 3 sıra senin olmalı');

writeFileSync(new URL('src/icerik.json', root), JSON.stringify({ words, passages, questions, patterns, dialogs, sources }));
console.log(`${words.length} kelime, ${questions.length} soru, ${patterns.length} kalıp, ${dialogs.length} diyalog; ${sources.length} dosyanın hepsinde lisans var`);
console.log('doğru şık dağılımı', [0, 1, 2, 3, 4].map((i) => 'ABCDE'[i] + questions.filter((x) => x.a === i).length).join(' '), '| doğru şık en uzun olan:', free.filter((x) => x.opts.every((o, i) => i === x.a || o.t.length < x.opts[x.a].t.length)).length, '/', free.length);
