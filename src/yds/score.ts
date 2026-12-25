import type { StoredAnswer, YdsType } from './types';

export const scoreOf = (correct: number): number => correct * 1.25;

/** Correct answers needed (of 80) to reach a score. */
export const correctFor = (score: number): number => Math.ceil(score / 1.25);

export function byType(answers: StoredAnswer[]): { type: YdsType; asked: number; correct: number }[] {
  const m = new Map<YdsType, { type: YdsType; asked: number; correct: number }>();
  for (const a of answers) {
    const t = m.get(a.type) ?? { type: a.type, asked: 0, correct: 0 };
    t.asked++;
    if (a.correct) t.correct++;
    m.set(a.type, t);
  }
  return [...m.values()].sort((a, b) => a.correct / a.asked - b.correct / b.asked);
}

export const isMistake = (a: StoredAnswer): boolean => a.missed && a.streak < 2;

export function answerNow(prev: StoredAnswer | undefined, next: Pick<StoredAnswer, 'id' | 'type' | 'choice' | 'correct' | 'day'>): StoredAnswer {
  return { ...next, streak: next.correct ? (prev?.streak ?? 0) + 1 : 0, missed: !!prev?.missed || !next.correct };
}
