import { addDays } from './gun';

/** Days until the next review for each box. */
export const DAYS = [1, 3, 7, 16, 35];
export type Grade = 'no' | 'hard' | 'yes';
export interface Card { id: string; box: number; due: string }

export function grade(old: Card | undefined, id: string, g: Grade, today: string): Card {
  if (g === 'no') return { id, box: 0, due: addDays(today, 1) };
  if (!old) return { id, box: g === 'yes' ? 1 : 0, due: addDays(today, g === 'yes' ? DAYS[1] : DAYS[0]) };
  if (g === 'hard') return { id, box: old.box, due: addDays(today, Math.max(1, Math.round(DAYS[old.box] / 2))) };
  const box = Math.min(DAYS.length - 1, old.box + 1);
  return { id, box, due: addDays(today, DAYS[box]) };
}
