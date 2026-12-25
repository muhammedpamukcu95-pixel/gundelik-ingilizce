import { parseBooklets, type ParsedExam } from '../yds/pdf/parse';
import { cells, rows, toLines, type PdfLine, type PdfPage } from '../yds/pdf/lines';

export interface FoundWord { text: string; meaningTr: string; synonyms: string[] }
export type Analysis =
  | { kind: 'questions'; exams: ParsedExam[] }
  | { kind: 'words'; words: FoundWord[] }
  | { kind: 'reading'; title: string; paragraphs: string[] }
  | { kind: 'scan' }
  | { kind: 'unknown' };

const ENGLISH = /^(?:to )?[A-Za-z][A-Za-z'’\-/ ()]{1,45}$/;
const TURKISH = /[çğıöşüÇĞİÖŞÜ]|(?:m[ae]k|l[ae]r|l[iu]k|s[iu]z|l[iu])\b/;
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

function asWord(en: string, tr: string): FoundWord | null {
  const text = clean(en.replace(/^[^A-Za-z]+/, '').replace(/\((?:n|v|adj|adv|noun|verb|phr)\.?\)/i, '')).toLowerCase();
  const meaningTr = clean(tr).replace(/^(?:[:=]\s*|[-–]\s+)/, '');
  if (!ENGLISH.test(text) || text.split(' ').length > 6 || meaningTr.length < 2 || meaningTr.length > 160 || !/\p{L}{2}/u.test(meaningTr)) return null;
  return { text, meaningTr, synonyms: [] };
}

interface Column { x: number; texts: string[] }

/**
 * Reads a table without knowing its layout. The meaning is the column with the most Turkish in it, the word
 * is the last English column before it that starts the row, and English after the meaning are synonyms:
 * "No | word | okunuş | anlam" and "No | soru | word | anlam | eş anlam" both work.
 */
function readTable(page: PdfPage): (FoundWord | null)[] {
  const table = rows(page.items).map((r) => ({ y: r[0].y, cells: cells(r) }));
  const columns: Column[] = [];
  for (const c of table.flatMap((r) => r.cells)) {
    const col = columns.find((k) => Math.abs(k.x - c.x) <= 6);
    if (col) col.texts.push(c.text);
    else columns.push({ x: c.x, texts: [c.text] });
  }
  const main = columns.filter((c) => c.texts.length >= Math.max(3, table.length * 0.3)).sort((p, q) => p.x - q.x);
  const share = (c: Column, test: (s: string) => boolean) => c.texts.filter(test).length / c.texts.length;
  const turkish = (c: Column) => share(c, (t) => TURKISH.test(t));
  const meaning = [...main].sort((p, q) => turkish(q) - turkish(p))[0];
  if (!meaning || turkish(meaning) < 0.3) return [];
  const word = main.find((c) => c.x < meaning.x && share(c, (t) => ENGLISH.test(t)) > 0.6);
  if (!word) return [];
  const other = main.find((c) => c.x > meaning.x && turkish(c) < 0.2 && share(c, (t) => /^[A-Za-z]/.test(t)) > 0.6);
  const at = (r: (typeof table)[number], c: Column | undefined) => (c ? r.cells.find((k) => Math.abs(k.x - c.x) <= 6)?.text ?? '' : '');

  const out: (FoundWord | null)[] = [];
  let last: { word: FoundWord; y: number } | null = null;
  for (const r of table) {
    const [en, tr, syn] = [at(r, word), at(r, meaning), at(r, other)];
    if (!en && tr && last && r.y - last.y < 16 && !r.cells.some((c) => /^\d/.test(c.text))) {
      last.word.meaningTr = clean(`${last.word.meaningTr} ${tr}`); // the meaning goes on in the next line
      last.y = r.y;
      continue;
    }
    const w = en && tr ? asWord(en, tr) : null;
    if (w) w.synonyms = syn.split(/[,;]/).map((x) => clean(x).toLowerCase()).filter((x) => ENGLISH.test(x) && x.length <= 40);
    out.push(w);
    last = w && { word: w, y: r.y };
  }
  return out;
}

/** Only pages that really are lists; covers and advertisements around them are skipped. */
const keepLists = (pages: (FoundWord | null)[][]): FoundWord[] =>
  pages.map((p) => p.filter((w) => w !== null)).filter((w, i) => w.length >= Math.max(3, pages[i].length * 0.45)).flat();

/** "word : anlam", "word = anlam", "word - anlam" lines, and "No | word | okunuş | anlam" tables. */
export function findWords(pages: PdfPage[]): FoundWord[] {
  const bySign = keepLists(pages.map((p) => toLines([p]).map((l) => {
    const m = /^(?:\d{1,4}\s*[.)]?\s+)?(.{2,60}?)\s*(?::|=|\s[-–—]\s)\s*(.+)$/.exec(l.text);
    return m ? asWord(m[1], m[2]) : null;
  })));
  const table = keepLists(pages.map(readTable));
  const words = bySign.length >= table.length ? bySign : table;
  const turkish = words.filter((w) => TURKISH.test(w.meaningTr)).length;
  if (words.length < 5 || turkish < words.length * 0.3) return [];
  const seen = new Map<string, FoundWord>();
  for (const w of words) if (!seen.has(w.text)) seen.set(w.text, w);
  return [...seen.values()];
}

const COMMON = /^(?:the|of|and|to|in|is|a|that|for|it|was|on|are|with|as|by|this|be|from|at|have|they|their|has|not|which)$/i;

function paragraphsOf(lines: PdfLine[], step?: number): string[] {
  const gaps = lines.slice(1).map((l, i) => (l.page === lines[i].page && l.col === lines[i].col ? l.y - lines[i].y : 0)).filter((g) => g > 0).sort((a, b) => a - b);
  const usual = step ?? gaps[Math.floor(gaps.length / 3)] ?? 0;
  const out: string[] = [];
  lines.forEach((l, i) => {
    const p = lines[i - 1];
    const sameColumn = p && p.page === l.page && p.col === l.col;
    const newOne = !p || (sameColumn ? l.y - p.y > usual * 1.5 || (l.x - p.x > 8 && /[.!?”"]$/.test(p.text)) : /[.!?”"]$/.test(p.text) && /^["“A-Z]/.test(l.text) && p.text.length < 60);
    if (newOne) out.push(l.text);
    else out[out.length - 1] = out[out.length - 1].replace(/([a-z])-$/, '$1\u0000') + ' ' + l.text;
  });
  return out.map((s) => clean(s.replace(/\u0000 /g, '')));
}

export function findReading(pages: PdfPage[]): { title: string; paragraphs: string[] } | null {
  const lines = toLines(pages).filter((l) => !/^-?\s*\d{1,4}\s*-?$/.test(l.text));
  const paragraphs = paragraphsOf(lines, pages[0]?.step);
  const words = paragraphs.join(' ').match(/[A-Za-z'’]+/g) ?? [];
  if (words.length < 60 || words.filter((w) => COMMON.test(w)).length < words.length * 0.15) return null;
  const title = paragraphs[0].length <= 90 && !/[.!?]$/.test(paragraphs[0]) && paragraphs.length > 1 ? paragraphs.shift()! : '';
  return { title, paragraphs };
}

/** Decides what a document is: a question bank, a word list or a reading text. */
export function analyze(pages: PdfPage[]): Analysis {
  const items = pages.reduce((n, p) => n + p.items.length, 0);
  if (!pages.some((p) => p.step) && items < pages.length * 2) return { kind: 'scan' };
  const exams = parseBooklets(pages);
  if (exams.length) return { kind: 'questions', exams };
  const words = findWords(pages);
  if (words.length) return { kind: 'words', words };
  const reading = findReading(pages);
  return reading ? { kind: 'reading', ...reading } : { kind: 'unknown' };
}

/** Pasted text, laid out as one tall page so the same rules apply to it. */
export function textToPages(text: string): PdfPage[] {
  let y = 100;
  const items = text.split(/\r?\n/).flatMap((line) => {
    y += line.trim() ? 14 : 12;
    return line.split('\t').map((s, i) => ({ s: s.trim(), x: 40 + i * 1000, y, w: s.trim().length * 5, h: 10 })).filter((i) => i.s);
  });
  return [{ w: 100_000, h: (y + 100) * 1.1, items, step: 14 }];
}
