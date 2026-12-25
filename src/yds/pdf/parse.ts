import { areasOf, toLines, type Area, type PdfLine, type PdfPage } from './lines';

export type Letter = 'A' | 'B' | 'C' | 'D' | 'E';
export interface ParsedQuestion {
  no: number;
  stem: string;
  options: string[];
  /** Shared text of cloze and reading questions. */
  passage: string | null;
  answer: Letter | null;
  /** Answer explanation printed in the document, if any. */
  explain: string | null;
  /** Where the question, and the passage it belongs to, are printed; shown as a cut-out of the page. */
  areas: Area[];
  passageAreas: Area[];
  /** False when some text is missing (scanned page, broken layout); the app then shows the original page. */
  complete: boolean;
}
export type ExamKind = 'yds' | 'yokdil' | 'list';
export interface ParsedExam { kind: ExamKind; title: string; firstPage: number; lastPage: number; questions: ParsedQuestion[]; keyFound: boolean }

const LETTERS: Letter[] = ['A', 'B', 'C', 'D', 'E'];
const GROUP = /^(\d{1,2})\s*\.?\s*[-–—]\s*(\d{1,2})\s*[.:]?\s*(?=.*(soru|question))/i;
const GROUP_END = /(bulunuz|cevaplayınız|işaretleyiniz|accordingly|passage(?: below)?|sentence|space(?:s|\(s\))?(?: in the passage)?|paragraph|dialogue|given|meaning)\s*[.:]\s*$/i;
const NOISE = /(www\.|https?:|yayınları|diğer sayfaya|^ösym$|^-?\s*\d{1,3}\s*-?$|^(20\d\d|yds|yökdil|eylül|aralık)\b.*(yds|yökdil|ingilizce|english|mart|kasım|test of english)|test of english|this test consists|bu testte)/i;
/** Second and third lines of a Turkish or English instruction. */
const HEAD_REST = /(uygun düşen|numaralanmış|boş bırakılan|bırakılan kısmı|anlam bütünlüğünü|verilen|getirilebilecek|tamamlayabilecek|ya da ifadeyi|expression|rephrased|option to|missing part|best)/i;
const isDash = (s: string) => /^[.\s·…]+$/.test(s);

const clean = (s: string) => s.replace(/(\w)-\s*\n\s*(?=[a-zçğıöşü])/g, '$1-').replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();

const KEY_LINE = /^(\d{1,2}\s*[.)]?\s*[A-E]\s*)+$/;
const KEY_PAIR = /(?<![\d/])(\d{1,2})\s*[.)\-:]?\s*([A-E])(?![\w)])/g;

const KEY_PAIR_ONCE = /(?<![\d/])\d{1,2}\s*[.)\-:]?\s*[A-E](?![\w)])/;

/** Answer key of one page: number → letter. Empty when the page is not a key page. */
export function readKey(page: PdfPage): Map<number, Letter> {
  const key = new Map<number, Letter>();
  const text = toLines([page], true).map((l) => l.text).join('\n');
  const count = text.split(/\s+/).filter(Boolean).length;
  for (const m of text.matchAll(KEY_PAIR)) {
    const n = +m[1];
    if (n >= 1 && n <= 200 && !key.has(n)) key.set(n, m[2] as Letter);
  }
  if ((key.size >= 40 && count < 260) || (key.size >= 20 && count < key.size * 7)) return key;
  // Keys whose two-digit numbers are broken over two lines: use the 20 x 4 grid of letters.
  const letters = page.items.flatMap((i) => (/^[A-E]$/.test(i.s.trim()) ? [{ l: i.s.trim() as Letter, x: i.x, y: i.y }] : []));
  if (letters.length !== 80 || count >= 400) return new Map();
  const grid = letters.sort((a, b) => a.y - b.y);
  const out = new Map<number, Letter>();
  for (let r = 0; r < 20; r++) {
    grid.slice(r * 4, r * 4 + 4).sort((a, b) => a.x - b.x).forEach((c, k) => out.set(k * 20 + r + 1, c.l));
  }
  return out;
}

interface Draft { no: number; stem: string[]; opts: Map<Letter, PdfLine[]>; last: Letter | null; passage: string | null; passageLines: PdfLine[]; lines: PdfLine[] }

/** Splits "A) foo  B) bar" at option letters not used yet (some booklets print them out of order). */
function splitOptions(line: string, used: Set<Letter>): { before: string; parts: [Letter, string][] } | null {
  const marks = [...line.matchAll(/(?:^|\s)([A-Ea-e])\s?\)(?=\s|$|\S)/g)]
    .map((m) => ({ l: m[1].toUpperCase() as Letter, at: m.index!, end: m.index! + m[0].length }))
    .filter((m, i, all) => !used.has(m.l) && all.findIndex((x) => x.l === m.l) === i);
  if (!marks.length) return null;
  return {
    before: line.slice(0, marks[0].at).trim(),
    parts: marks.map((m, i) => [m.l, line.slice(m.end, marks[i + 1]?.at).trim()]),
  };
}

/** In booklets without headings the next passage sticks to option E; cut it off. */
function cutPassage(e: PdfLine[], others: PdfLine[][]): PdfLine[] {
  const words = (x: PdfLine[]) => x.map((l) => l.text).join(' ').split(/\s+/).length;
  if (e.length < 4 || words(e) < 60 || words(e) < 2.5 * Math.max(...others.map(words))) return [];
  const longest = Math.max(...e.map((l) => l.text.length));
  const k = e.findIndex((l, i) => i + 1 < e.length && l.text.length < longest * 0.85 && /^["“'‘(]?[A-Z0-9]/.test(e[i + 1].text));
  return k < 0 ? [] : e.splice(k + 1);
}

const textOfLines = (ls: PdfLine[]) => clean(ls.map((l) => l.text).join('\n'));

interface Open { drafts: Draft[]; first: number; key: Map<number, Letter>; explain: Map<number, string[]> }

/** Removes headers and footers: the same short line (digits aside) on many pages. */
function dropRunningHeads(lines: PdfLine[], pages: PdfPage[]): PdfLine[] {
  const edge = (l: PdfLine) => l.y < pages[l.page].h * 0.1 || l.y > pages[l.page].h * 0.9;
  const shape = (t: string) => t.replace(/\d+/g, '#').toLowerCase();
  const seen = new Map<string, Set<number>>();
  for (const l of lines) {
    if (!edge(l) || l.text.length > 70 || /^\d{1,3}\s*\.\s/.test(l.text) || !/[a-zçğıöşü]{3}/i.test(l.text) || /^[A-Ea-e]\s?\)/.test(l.text)) continue;
    const k = shape(l.text);
    seen.set(k, (seen.get(k) ?? new Set()).add(l.page));
  }
  return lines.filter((l) => !edge(l) || /^\d{1,3}\s*\.\s/.test(l.text) || (seen.get(shape(l.text))?.size ?? 0) < 6 || /soru|question/i.test(l.text));
}

/** Finds every exam in a PDF (one booklet or a whole collection) and matches its answer key. */
export function parseBooklets(pages: PdfPage[]): ParsedExam[] {
  const keys = pages.map(readKey);
  const lines = dropRunningHeads(toLines(pages).filter((l) => keys[l.page].size === 0), pages);
  const exams: Open[] = [];
  let exam: Open | null = null;
  let cur: Draft | null = null;
  let group: { from: number; to: number; head: boolean; lines: PdfLine[] } | null = null;

  let loose: { from: number; text: string; lines: PdfLine[] } | null = null;

  const start = (no: number, line: PdfLine) => {
    const { page } = line;
    if (no === 1) { exam = { drafts: [], first: page, key: new Map(), explain: new Map() }; exams.push(exam); loose = null; }
    const inGroup = group && no >= group.from && no <= group.to;
    let passageLines = inGroup ? group!.lines : [];
    if (!inGroup && cur && cur.opts.size === 5) {
      const e = cur.opts.get('E')!;
      const cut = cutPassage(e, [...cur.opts].filter(([l]) => l !== 'E').map(([, v]) => v));
      if (cut.length) {
        loose = { from: no, text: textOfLines(cut), lines: cut };
        cur.lines = cur.lines.filter((l) => !cut.includes(l));
      }
    }
    // Reading passages carry at most 4 questions, cloze passages 5.
    if (!inGroup && loose && no < loose.from + (/\(\d+\)/.test(loose.text) ? 5 : 4)) passageLines = loose.lines;
    const passage = textOfLines(passageLines);
    const real = passage.split(' ').length >= 25;
    cur = { no, stem: [], opts: new Map(), last: null, passage: real ? passage : null, passageLines: real ? passageLines : [], lines: [line] };
    exam!.drafts.push(cur);
  };
  const addText = (d: Draft, t: string, line: PdfLine) => {
    // Nothing belongs to the last question of a booklet after its options: notes and the next cover follow.
    const end = d.lines[d.lines.length - 1];
    if (d.no === 80 && d.opts.size === 5 && line !== end && (line.page !== end.page || line.col !== end.col || line.y - end.y > 30)) return;
    if (!d.lines.includes(line)) d.lines.push(line);
    const at = (text: string): PdfLine => (text === line.text ? line : { ...line, text });
    const o = d.opts.size < 5 ? splitOptions(t, new Set(d.opts.keys())) : null;
    const before = o ? o.before : t;
    if (before) { if (d.last) d.opts.get(d.last)!.push(at(before)); else d.stem.push(before); }
    for (const [l, p] of o?.parts ?? []) { d.opts.set(l, p ? [at(p)] : []); d.last = l; }
  };

  let solving: string[] | null = null;
  let keyMode = false;
  for (const l of lines) {
    const t = l.text;
    const want = expected(exam, cur);
    // "81. Doğru Cevap: C) accurately (…)" solution pages.
    const sol = /^(\d{1,3})\s*\.\s*(?:Doğru Cevap|Cevap|Answer)\s*:\s*([A-E])\b/i.exec(t);
    if (sol && exam) {
      const e = exam as Open;
      if (!e.key.has(+sol[1])) e.key.set(+sol[1], sol[2].toUpperCase() as Letter);
      solving = [t.replace(/^\d+\s*\.\s*/, '')];
      e.explain.set(+sol[1], solving);
      cur = null;
      continue;
    }
    if (solving && /^(Doğru|Kelime)\b/.test(t)) solving = [];
    if (solving && !/^\d{1,3}\s*\./.test(t)) { if (solving.length < 14) solving.push(t); continue; }
    if (exam && /^(cevap anahtarı|cevaplar|yanıt anahtarı|answer key|answers)\s*:?$/i.test(t)) { keyMode = true; cur = null; continue; }
    if (keyMode && !KEY_PAIR_ONCE.test(t)) keyMode = false;
    if (exam && (keyMode || (KEY_LINE.test(t) && want > 75))) {
      for (const m of t.matchAll(KEY_PAIR)) if (!(exam as Open).key.has(+m[1])) (exam as Open).key.set(+m[1], m[2] as Letter);
      continue;
    }
    // A lone number can be a page number or a question heading ("17").
    if (NOISE.test(t) || isDash(t)) {
      const lone = /^(\d{1,2})$/.exec(t);
      if (!lone || +lone[1] !== want) continue;
    }
    const g = GROUP.exec(t);
    if (g && +g[2] > +g[1] && +g[2] <= 80) {
      group = { from: +g[1], to: +g[2], head: !GROUP_END.test(t), lines: [] };
      cur = null;
      continue;
    }
    if (group?.head) {
      if (GROUP_END.test(t)) { group.head = false; continue; }
      if (HEAD_REST.test(t)) continue;
      group.head = false;
    }
    const q = /^(\d{1,3})\s*[.)]\s*(.*)$/.exec(t) ?? /^(\d{1,2})()$/.exec(t);
    if (q) {
      const n = +q[1];
      const done: boolean = !cur || (cur as Draft).opts.size === 5;
      const false1 = !!exam && (exam as Open).drafts.length === 1 && (exam as Open).drafts[0].opts.size === 0;
      if (n === 1 && false1) exams.pop();
      const first = n === 1 && (!exam || false1 || ((exam as Open).drafts.length >= 5 && done && want > 40));
      if (n === want || first || (exam && done && n > want && n <= want + 2)) {
        start(n, l);
        if (q[2]) addText(cur!, q[2], l);
        continue;
      }
    }
    if (cur) addText(cur, t, l);
    else if (group) {
      // Some booklets forget to print the first number after a heading.
      if (group.from === want && splitOptions(t, new Set())?.parts[0][0] === 'A') {
        const stem = group.lines.splice(0);
        start(want, l);
        cur!.stem = stem.map((x) => x.text);
        cur!.lines = [...stem, l];
        addText(cur!, t, l);
      } else group.lines.push(l);
    }
  }

  return exams
    .filter((e) => e.drafts.length >= 5 && e.drafts.filter((d) => d.opts.size >= 4).length > e.drafts.length / 2)
    .map((e, i, all) => {
      const until = all[i + 1]?.first ?? pages.length;
      const key = new Map(e.key);
      for (let p = e.first; p < Math.max(until, e.first + 1); p++) for (const [n, l] of keys[p] ?? []) if (!key.has(n)) key.set(n, l);
      const questions = e.drafts.map((d): ParsedQuestion => {
        const stem = clean(d.stem.join('\n'));
        const options = LETTERS.map((x) => textOfLines(d.opts.get(x) ?? []));
        return {
          no: d.no, stem, options, passage: d.passage, answer: key.get(d.no) ?? null, areas: areasOf(d.lines), passageAreas: areasOf(d.passageLines),
          explain: e.explain.has(d.no) ? clean(e.explain.get(d.no)!.join('\n')) : null,
          complete: options.every((o) => o.length > 0) && new Set(options).size === 5 && (stem.length > 0 || d.passage !== null),
        };
      });
      const seen = new Set(questions.map((q) => q.no));
      const lastNo = Math.max(questions[questions.length - 1].no, key.size >= 75 && key.size <= 80 ? 80 : 0);
      for (let n = 1; n <= lastNo; n++) {
        if (seen.has(n)) continue;
        const near = (questions.find((q) => q.no > n) ?? questions[questions.length - 1]).areas[0];
        const whole: Area[] = near ? [{ page: near.page, x0: 0, x1: pages[near.page].w, y0: 0, y1: pages[near.page].h, scan: true }] : [];
        questions.push({ no: n, stem: '', options: ['', '', '', '', ''], passage: null, answer: key.get(n) ?? null, explain: null, areas: whole, passageAreas: [], complete: false });
      }
      questions.sort((a, b) => a.no - b.no);
      completeAreas(questions, e.drafts, pages);
      const textOf = (a: number, b: number) => toLines(pages.slice(Math.max(0, a), b)).map((l) => l.text).join('\n');
      const text = textOf(e.first, until);
      const kind: ExamKind = questions.length !== 80 ? 'list' : /YÖKDİL/i.test(text) ? 'yokdil' : 'yds';
      const cover = keys[e.first - 1]?.size === 0 ? textOf(e.first - 1, e.first) : '';
      return { kind, title: titleOf([cover, textOf(e.first, e.first + 2), text], kind, i), firstPage: e.first, lastPage: until - 1, questions, keyFound: key.size > 0 };
    });
}

function expected(exam: { drafts: Draft[] } | null, cur: Draft | null): number {
  if (!exam) return 1;
  return (cur ?? exam.drafts[exam.drafts.length - 1]).no + 1;
}

const MONTHS = 'OCAK|ŞUBAT|MART|NİSAN|MAYIS|HAZİRAN|TEMMUZ|AĞUSTOS|EYLÜL|EKİM|KASIM|ARALIK';
function titleOf(texts: string[], kind: ExamKind, i: number): string {
  if (kind === 'list') return `Soru listesi ${i + 1}`;
  const up = texts.map((t) => t.toLocaleUpperCase('tr'));
  const name = kind === 'yokdil' ? `YÖKDİL ${/YÖKDİL\s+(FEN|SAĞLIK|SOSYAL)/.exec(up.join('\n'))?.[1] ?? ''}`.trim() : 'YDS';
  const patterns = [
    new RegExp(`\\d{1,2}[ ]+(?:${MONTHS})[ ]+20\\d\\d`),
    new RegExp(`20\\d\\d[ ]+(?:YDS[ ]+)?(?:${MONTHS}|SONBAHAR|İLKBAHAR|SPRİNG|SPRING)`),
    new RegExp(`(?:${MONTHS})[ ]+20\\d\\d`),
  ];
  const day = up.flatMap((t) => patterns.map((p) => p.exec(t)?.[0])).find(Boolean) ?? `${i + 1}`;
  return `${name} · ${day.replace(/\s*YDS\s*/, ' ').replace(/SPR[İI]NG/, 'İLKBAHAR').toLocaleLowerCase('tr').replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('tr'))}`;
}

/** First question of every passage in a YDS booklet. */
const GROUPS: [number, number][] = [[17, 21], [22, 26], [43, 46], [47, 50], [51, 54], [55, 58], [59, 62]];

/**
 * Scanned booklets have no text between the marks "17", "A)", "B)"…: their questions are cut
 * down to the next question, and the passage is whatever is printed before the first question.
 */
function completeAreas(questions: ParsedQuestion[], drafts: Draft[], pages: PdfPage[]): void {
  const starts = drafts.map((d) => d.lines[0]);
  const top = (l: PdfLine) => Math.max(0, l.y - l.h - 4);
  const columnEnd = (l: PdfLine) => Math.min(pages[l.page].h * 0.97, ...starts.filter((s) => s.page === l.page && s.col === l.col && s.y > l.y + 1).map(top));
  for (const q of questions) {
    const d = drafts.find((x) => x.no === q.no);
    if (!d || q.complete || !q.areas.length) continue;
    const last = d.lines[d.lines.length - 1];
    q.areas = q.areas.map((a, i) => {
      const l = d.lines.find((x) => x.page === a.page && a.y0 <= x.y && x.y <= a.y1) ?? last;
      return { page: a.page, x0: l.edges[0], x1: l.edges[1], y0: a.y0, y1: i === q.areas.length - 1 ? columnEnd(last) : a.y1, scan: true };
    });
  }
  for (const [from, to] of GROUPS) {
    const a = drafts.find((x) => x.no === from - 1);
    const b = drafts.find((x) => x.no === from);
    const members = questions.filter((q) => q.no >= from && q.no <= to);
    if (!a || !b || members.some((q) => q.complete || q.passageAreas.length)) continue;
    const end = a.lines[a.lines.length - 1];
    const begin = b.lines[0];
    const areas: Area[] = [];
    for (let k = end.page * 2 + end.col; k <= begin.page * 2 + begin.col && areas.length < 5; k++) {
      const page = k >> 1;
      const col = k % 2;
      const { w, h } = pages[page];
      const like = drafts.flatMap((x) => x.lines).find((l) => l.page === page) ?? begin;
      const gutter = like.edges[1] - like.edges[0] > w * 0.9 ? null : like.col ? like.edges[0] : like.edges[1];
      if (gutter === null && col === 1) continue;
      const y0 = page === end.page && col === end.col ? end.y + 14 : h * 0.03;
      const y1 = page === begin.page && col === begin.col ? top(begin) : h * 0.97;
      if (y1 - y0 > 60) areas.push({ page, x0: gutter !== null && col ? gutter : 0, x1: gutter !== null && !col ? gutter : w, y0, y1, scan: true });
    }
    for (const q of members) q.passageAreas = areas;
  }
}
