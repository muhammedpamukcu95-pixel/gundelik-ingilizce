import { TYPES, TYPE_KEYS, type Content, type QType, type Question } from './icerik';
import type { State } from './depo';

export type Step = { k: 'w' | 'q'; id: string };
export interface Stop { name: string; min: number }
export interface Plan { steps: Step[]; stops: Stop[]; focus: QType | null }

const REVIEW = 0.5;
const NEW = 0.6;

export const dueWords = (c: Content, s: State, today: string) => c.words.filter((w) => s.cards[w.id] && s.cards[w.id].due <= today).sort((a, b) => s.cards[a.id].due.localeCompare(s.cards[b.id].due));
export const newWords = (c: Content, s: State) => c.words.filter((w) => !s.cards[w.id]);
/** Wrong answers come back from the next day on. */
export const mistakes = (c: Content, s: State, today: string) => c.questions.filter((q) => s.answers[q.id] && !s.answers[q.id].ok && s.answers[q.id].day < today);

/** How much a type can still bring: its share of the exam times how often it goes wrong. */
export function gain(c: Content, s: State, t: QType): number {
  const done = c.questions.filter((q) => q.type === t && s.answers[q.id]);
  const ok = done.filter((q) => s.answers[q.id].ok).length;
  return TYPES[t].exam * (1 - (ok + 1) / (done.length + 2));
}

/** Questions that belong together (one passage) are never split. */
function groups(list: Question[]): Question[][] {
  const out: Question[][] = [];
  for (const q of list) {
    const last = out.at(-1);
    if (last && q.p !== undefined && last[0].p === q.p) last.push(q);
    else out.push([q]);
  }
  return out;
}

export function makePlan(c: Content, s: State, minutes: number, today: string): Plan {
  const steps: Step[] = [];
  const stops: Stop[] = [];
  let left = minutes;
  const add = (name: string, n: number, each: number, list: Step[]) => { if (n) { steps.push(...list); stops.push({ name: `${n} ${name}`, min: n * each }); left -= n * each; } };

  const review = dueWords(c, s, today).slice(0, Math.round((minutes * 0.4) / REVIEW));
  add('kelime tekrarı', review.length, REVIEW, review.map((w) => ({ k: 'w', id: w.id })));
  const fresh = newWords(c, s).slice(0, minutes <= 10 ? Math.max(0, 5 - review.length) : 10);
  add('yeni kelime', fresh.length, NEW, fresh.map((w) => ({ k: 'w', id: w.id })));

  if (minutes >= 40) {
    const wrong = mistakes(c, s, today).filter((q) => q.p === undefined).slice(0, 6);
    add('eski yanlış', wrong.length, 1, wrong.map((q) => ({ k: 'q', id: q.id })));
  }
  let focus: QType | null = null;
  const order = [...TYPE_KEYS].sort((a, b) => gain(c, s, b) - gain(c, s, a));
  for (const t of order) {
    const take: Question[] = [];
    for (const g of groups(c.questions.filter((q) => q.type === t && !s.answers[q.id]))) {
      if ((take.length + g.length) * TYPES[t].min > left + 0.5) break;
      take.push(...g);
      if (take.length >= 8 && minutes < 40) break;
    }
    if (take.length < 2) continue;
    focus ??= t;
    add(TYPES[t].one, take.length, TYPES[t].min, take.map((q) => ({ k: 'q', id: q.id })));
    if (left < 2) break;
  }
  // Everything has been answered once: the old mistakes fill the ride.
  if (left >= 2) {
    const used = new Set(steps.map((x) => x.id));
    const wrong = mistakes(c, s, today).filter((q) => !used.has(q.id)).slice(0, Math.floor(left / 1.5));
    add('eski yanlış', wrong.length, 1.5, wrong.map((q) => ({ k: 'q', id: q.id })));
  }
  return { steps, stops, focus };
}
