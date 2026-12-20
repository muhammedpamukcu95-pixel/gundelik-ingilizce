import { describe, expect, it } from 'vitest';
import { blanksOf, makeChoices } from '../../src/practice/blanks';

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('makeChoices', () => {
  const pool = ['in a sec', 'No problem', "That's it", 'Anything else', 'Can I get'];
  it('gives four different options including the right one', () => {
    const c = makeChoices('in a sec', pool, seeded(1));
    expect(c).toHaveLength(4);
    expect(new Set(c).size).toBe(4);
    expect(c).toContain('in a sec');
    c.forEach((o) => expect(pool).toContain(o));
  });
  it('gives at least two options from a tiny pool', () => {
    expect(makeChoices('in a sec', ['in a sec', 'No problem'], seeded(1)).sort()).toEqual(['No problem', 'in a sec']);
  });
  it('ignores distractors that only differ in case or punctuation', () => {
    const c = makeChoices('No problem', ['no problem!', 'No problem', 'in a sec'], seeded(3));
    expect(c.sort()).toEqual(['No problem', 'in a sec']);
  });
  it('is repeatable with the same random source', () => {
    expect(makeChoices('in a sec', pool, seeded(7))).toEqual(makeChoices('in a sec', pool, seeded(7)));
  });
});

describe('blanksOf', () => {
  it('lists every marked phrase in reading order', () => {
    const d: any = { lines: [{ en: 'Hi, [[a|aa]] and [[b|bb]].' }, { en: '[[c|cc]]!' }] };
    expect(blanksOf(d)).toEqual([
      { line: 0, seg: 1, phraseId: 'a', answer: 'aa' },
      { line: 0, seg: 3, phraseId: 'b', answer: 'bb' },
      { line: 1, seg: 0, phraseId: 'c', answer: 'cc' },
    ]);
  });
});
