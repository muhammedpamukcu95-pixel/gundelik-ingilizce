import { describe, expect, it } from 'vitest';
import { BOOKLETS } from '../../src/yds/booklets';
import { answerNow, byType, correctFor, isMistake, scoreOf } from '../../src/yds/score';
import { typeOf } from '../../src/yds/types';

describe('YDS scoring', () => {
  it('gives 1.25 points per correct answer', () => {
    expect(scoreOf(61)).toBe(76.25);
    expect(correctFor(90)).toBe(72);
    expect(correctFor(91)).toBe(73);
  });
  it('knows the section of each question number', () => {
    const at = (n: number) => typeOf('yds', n);
    expect([1, 6, 7, 16, 17, 26, 27, 36, 37, 42, 43, 62, 63, 67, 68, 71, 72, 75, 76, 80].map(at)).toEqual([
      'vocab', 'vocab', 'grammar', 'grammar', 'cloze', 'cloze', 'completion', 'completion', 'translation', 'translation',
      'reading', 'reading', 'dialogue', 'dialogue', 'restatement', 'restatement', 'paragraph', 'paragraph', 'irrelevant', 'irrelevant',
    ]);
    expect([20, 21, 53, 54, 60, 66].map((n) => typeOf('yokdil', n))).toEqual(['grammar', 'cloze', 'translation', 'paragraph', 'irrelevant', 'reading']);
    expect(typeOf('list', 99)).toBe('vocab');
  });
  it('drops a mistake after two right answers in a row', () => {
    const base = { id: 'x:1', type: 'vocab', choice: 'A', day: '2026-12-24' } as const;
    let a = answerNow(undefined, { ...base, correct: false });
    expect(isMistake(a)).toBe(true);
    a = answerNow(a, { ...base, correct: true });
    expect(isMistake(a)).toBe(true);
    a = answerNow(a, { ...base, correct: true });
    expect(isMistake(a)).toBe(false);
    expect(isMistake(answerNow(undefined, { ...base, correct: true }))).toBe(false);
  });
  it('sorts types from weakest to strongest', () => {
    const mk = (id: string, type: 'vocab' | 'cloze', correct: boolean) => answerNow(undefined, { id, type, correct, choice: 'A', day: 'd' });
    expect(byType([mk('1', 'vocab', true), mk('2', 'cloze', false)])).toEqual([{ type: 'cloze', asked: 1, correct: 0 }, { type: 'vocab', asked: 1, correct: 1 }]);
  });
  it('links only to ÖSYM', () => {
    expect(BOOKLETS).toHaveLength(29);
    expect(new Set(BOOKLETS.map((b) => b.url)).size).toBe(29);
    expect(BOOKLETS.every((b) => b.url.startsWith('https://dokuman.osym.gov.tr/'))).toBe(true);
  });
});
