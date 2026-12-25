import { describe, expect, it } from 'vitest';
import type { PdfItem, PdfPage } from '../../src/yds/pdf/lines';
import { parseBooklets } from '../../src/yds/pdf/parse';

// All text here is invented for the tests; no real exam question is stored in this repository.
const W = 600;
const line = (s: string, x: number, y: number): PdfItem => ({ s, x, y, w: s.length * 4, h: 10 });
/** Two columns of lines, like a printed booklet. */
const page = (left: string[], right: string[] = [], top = 100): PdfPage => ({
  w: W, h: 900, items: [...left.map((s, i) => line(s, 40, top + i * 14)), ...right.map((s, i) => line(s, 320, top + i * 14))],
});
const question = (n: number, answer = 'mavi') => [`${n}. The sky over town ${n} was ---- that day.`, `A) red${n}   B) ${answer}${n}`, `C) wide${n}`, `D) slow${n}`, `E) thin${n}`];
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const LETTERS = 'ABCDE';
const keyPage = (n: number): PdfPage => ({
  w: W, h: 900, items: range(1, n).flatMap((k) => {
    const col = Math.floor((k - 1) / 20);
    const y = 100 + ((k - 1) % 20) * 14;
    return [line(`${k}.`, 40 + col * 120, y), line(LETTERS[k % 5], 80 + col * 120, y)];
  }),
});
const booklet = (n = 80): PdfPage[] => {
  const out: PdfPage[] = [];
  for (let k = 1; k <= n; k += 8) out.push(page(range(k, Math.min(n, k + 3)).flatMap((i) => question(i)), range(k + 4, Math.min(n, k + 7)).flatMap((i) => question(i))));
  return out;
};

describe('parseBooklets', () => {
  it('reads both columns in order and matches the key', () => {
    const [e, ...rest] = parseBooklets([...booklet(), keyPage(80)]);
    expect(rest).toEqual([]);
    expect(e.kind).toBe('yds');
    expect(e.questions.map((q) => q.no)).toEqual(range(1, 80));
    expect(e.questions.every((q) => q.complete)).toBe(true);
    expect(e.questions.map((q) => q.answer)).toEqual(range(1, 80).map((n) => LETTERS[n % 5]));
    expect(e.questions[4].options).toEqual(['red5', 'mavi5', 'wide5', 'slow5', 'thin5']);
  });

  it('keeps the keys of two booklets in one file apart', () => {
    const other = keyPage(80);
    other.items.forEach((i) => { if (/^[A-E]$/.test(i.s)) i.s = 'E'; });
    const [a, b] = parseBooklets([...booklet(), keyPage(80), ...booklet(), other]);
    expect(a.questions[0].answer).toBe('B');
    expect(new Set(b.questions.map((q) => q.answer))).toEqual(new Set(['E']));
  });

  it('gives a passage to every question of its group and to no other', () => {
    const passage = Array.from({ length: 6 }, (_, i) => `Bees in row ${i} carry pollen between the many flowers of the valley`);
    const p = page([...question(1), ...question(2)], ['3. - 4. soruları aşağıdaki parçaya göre cevaplayınız.', ...passage, ...question(3), ...question(4)]);
    const rest = page([...question(5), ...question(6)]);
    const [e] = parseBooklets([p, rest]);
    expect(e.questions.map((q) => q.passage !== null)).toEqual([false, false, true, true, false, false]);
    expect(e.questions[2].passage).toMatch(/^Bees in row 0/);
    const [cut] = e.questions[2].passageAreas;
    expect(cut.y1).toBeLessThanOrEqual(e.questions[2].areas[0].y0 + 1);
    expect(e.questions[4].passageAreas).toEqual([]);
  });

  it('reads word lists longer than 80 with "Doğru Cevap" explanations', () => {
    const sol = range(1, 90).map((n) => `${n}. Doğru Cevap: ${LETTERS[n % 5]}) kelime${n} (açıklama ${n})`);
    const [e] = parseBooklets([...booklet(90), page(sol.slice(0, 45)), page(sol.slice(45))]);
    expect(e.kind).toBe('list');
    expect(e.questions).toHaveLength(90);
    expect(e.questions[89].answer).toBe('A');
    expect(e.questions[89].explain).toMatch(/kelime90/);
  });

  it('marks questions without readable text so the page can be shown', () => {
    const scan = range(1, 80).flatMap((n) => [String(n), 'A)', 'B)', 'C)', 'D)', 'E)']);
    const pages = Array.from({ length: 10 }, (_, i) => page(scan.slice(i * 48, i * 48 + 24), scan.slice(i * 48 + 24, i * 48 + 48)));
    const [e] = parseBooklets([...pages, keyPage(80)]);
    expect(e.questions).toHaveLength(80);
    expect(e.questions.some((q) => q.complete)).toBe(false);
    expect(e.questions[79].answer).toBe('A');
    const q5 = e.questions[4];
    expect(q5.areas).toHaveLength(1);
    expect(q5.areas[0].x0).toBeGreaterThan(200);
    expect(q5.areas[0].y1).toBeLessThanOrEqual(e.questions[5].areas[0].y0);
  });

  it('leaves the pages after the last question out of its cut-out', () => {
    const [e] = parseBooklets([...booklet(), page(['Sınav bitti, cevaplarınızı gözden geçiriniz.', 'Bu sayfada soru yoktur.']), keyPage(80)]);
    expect(e.questions[79].areas).toHaveLength(1);
    expect(e.questions[79].options[4]).toBe('thin80');
  });

  it('keeps a place for questions whose number could not be read', () => {
    const pages = booklet();
    pages[9].items = pages[9].items.filter((i) => !/^80\./.test(i.s) && !/80/.test(i.s));
    const [e] = parseBooklets([...pages, keyPage(80)]);
    expect(e.kind).toBe('yds');
    expect(e.questions).toHaveLength(80);
    expect(e.questions[79]).toMatchObject({ no: 80, complete: false, answer: 'A' });
  });

  it('finds nothing in an ordinary document', () => {
    expect(parseBooklets([page(['1. Süt', '2. Ekmek', '3. Peynir'])])).toEqual([]);
    expect(parseBooklets([])).toEqual([]);
  });
});
