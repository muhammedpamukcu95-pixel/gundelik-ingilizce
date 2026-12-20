import { addDays } from './day';

export interface Streak { current: number; best: number; lastDay: string | null }

export const EMPTY_STREAK: Streak = { current: 0, best: 0, lastDay: null };

export function recordActivity(s: Streak, today: string): Streak {
  if (s.lastDay === today) return s;
  const current = s.lastDay === addDays(today, -1) ? s.current + 1 : 1;
  return { current, best: Math.max(s.best, current), lastDay: today };
}
