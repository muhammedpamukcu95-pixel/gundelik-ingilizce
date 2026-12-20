import { describe, expect, it } from 'vitest';
import { addDays, localDay } from '../../src/progress/day';
import { INTERVALS, dueCards, newCard, review } from '../../src/progress/srs';
import { recordActivity } from '../../src/progress/streak';

describe('days', () => {
  it('adds days across a year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('uses the local calendar date', () => {
    expect(localDay(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-20');
  });
});

describe('Leitner cards', () => {
  it('uses the agreed intervals', () => {
    expect(INTERVALS).toEqual([1, 2, 4, 8, 16]);
  });
  it('starts a new card in box 1, due today', () => {
    expect(newCard('x', '2026-12-20')).toEqual({ phraseId: 'x', box: 1, due: '2026-12-20' });
  });
  it('moves up a box when known', () => {
    expect(review({ phraseId: 'x', box: 1, due: '2026-12-20' }, true, '2026-12-20')).toEqual({ phraseId: 'x', box: 2, due: '2026-12-22' });
  });
  it('stays in box 5 with the longest interval', () => {
    expect(review({ phraseId: 'x', box: 5, due: '2026-12-20' }, true, '2026-12-20').due).toBe('2027-01-05');
  });
  it('goes back to box 1 when missed', () => {
    expect(review({ phraseId: 'x', box: 4, due: '2026-12-20' }, false, '2026-12-20')).toEqual({ phraseId: 'x', box: 1, due: '2026-12-21' });
  });
  it('lists cards that are due', () => {
    const cards = [
      { phraseId: 'a', box: 1 as const, due: '2026-12-19' },
      { phraseId: 'b', box: 2 as const, due: '2026-12-20' },
      { phraseId: 'c', box: 3 as const, due: '2026-12-21' },
    ];
    expect(dueCards(cards, '2026-12-20').map((c) => c.phraseId)).toEqual(['a', 'b']);
  });
});

describe('streak', () => {
  const s = (current: number, best: number, lastDay: string | null) => ({ current, best, lastDay });
  it('starts at one', () => {
    expect(recordActivity(s(0, 0, null), '2026-12-20')).toEqual(s(1, 1, '2026-12-20'));
  });
  it('does not change twice on the same day', () => {
    expect(recordActivity(s(3, 5, '2026-12-20'), '2026-12-20')).toEqual(s(3, 5, '2026-12-20'));
  });
  it('grows on the next day and updates the best', () => {
    expect(recordActivity(s(5, 5, '2026-12-19'), '2026-12-20')).toEqual(s(6, 6, '2026-12-20'));
  });
  it('restarts after a missed day', () => {
    expect(recordActivity(s(5, 7, '2026-12-18'), '2026-12-20')).toEqual(s(1, 7, '2026-12-20'));
  });
});
