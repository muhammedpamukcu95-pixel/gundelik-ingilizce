import { parseLine } from '../content/markup';
import type { Dialog } from '../content/types';
import { normalize } from './compare';

export interface Blank { line: number; seg: number; phraseId: string; answer: string }

/** Every marked phrase of a dialog, in reading order. */
export function blanksOf(d: Pick<Dialog, 'lines'>): Blank[] {
  const out: Blank[] = [];
  d.lines.forEach((l, line) => parseLine(l.en).forEach((s, seg) => {
    if (s.kind === 'phrase') out.push({ line, seg, phraseId: s.phraseId, answer: s.text });
  }));
  return out;
}

const key = (s: string) => normalize(s).join(' ');

/** The right answer plus up to three different distractors from the pool, shuffled. */
export function makeChoices(correct: string, pool: string[], rng: () => number): string[] {
  const seen = new Set([key(correct)]);
  const distractors: string[] = [];
  for (const p of pool) {
    const k = key(p);
    if (!seen.has(k)) { seen.add(k); distractors.push(p); }
  }
  for (let i = distractors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
  }
  const options = [correct, ...distractors.slice(0, 3)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
