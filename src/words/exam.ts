import type { ExamWord } from '../content/types';
import type { PhraseCard } from '../progress/srs';

export const cardIdOf = (w: ExamWord) => `y:${w.id}`;

/** Next new words in order of usefulness; `started` = how many were begun today. */
export function todaysNew(words: ExamWord[], cards: PhraseCard[], perDay: number, started: number): ExamWord[] {
  const known = new Set(cards.map((c) => c.phraseId));
  return words.filter((w) => !known.has(cardIdOf(w))).slice(0, Math.max(0, perDay - started));
}

export interface WordQuiz { mode: 'meaning' | 'synonym'; prompt: string; options: string[]; answerIndex: number }

const parts = (tr: string) => tr.split(/[,;]|\d\)/).map((s) => s.trim()).filter(Boolean);

/** Up to four options; no wrong option may also be right. */
export function makeQuiz(w: ExamWord, all: ExamWord[], rng: () => number): WordQuiz {
  const mode = w.synonyms.length && rng() < 0.4 ? 'synonym' : 'meaning';
  const mine = new Set(parts(w.meaningTr));
  const related = new Set([w.text, ...w.synonyms]);
  const fits = all.filter((o) =>
    o.id !== w.id && (mode === 'meaning' || o.source === 'mpeng') && !related.has(o.text) &&
    !o.synonyms.some((s) => related.has(s)) && !parts(o.meaningTr).some((m) => mine.has(m)),
  );
  const sameKind = fits.filter((o) => w.kind && o.kind === w.kind);
  const pool = sameKind.length >= 10 ? sameKind : fits;
  const answer = mode === 'synonym' ? w.synonyms[0] : w.meaningTr;
  const picks: string[] = [];
  for (let guard = 0; picks.length < 3 && pool.length && guard < 200; guard++) {
    const o = pool[Math.floor(rng() * pool.length)];
    const text = mode === 'synonym' ? o.text : o.meaningTr;
    if (text !== answer && !picks.includes(text)) picks.push(text);
  }
  const answerIndex = Math.floor(rng() * (picks.length + 1));
  return { mode, prompt: w.text, options: [...picks.slice(0, answerIndex), answer, ...picks.slice(answerIndex)], answerIndex };
}

const IRREGULAR: Record<string, string> = {
  brought: 'bring', took: 'take', taken: 'take', made: 'make', gave: 'give', given: 'give', laid: 'lay', shown: 'show', left: 'leave', fell: 'fall',
  drew: 'draw', drawn: 'draw', ran: 'run', went: 'go', gone: 'go', got: 'get', kept: 'keep', sought: 'seek', withdrew: 'withdraw', overcame: 'overcome', came: 'come', done: 'do', stood: 'stand',
};

function bases(word: string): string[] {
  const out = [word];
  if (IRREGULAR[word]) out.push(IRREGULAR[word]);
  for (const [end, add] of [['ies', 'y'], ['ied', 'y'], ['es', ''], ['s', ''], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e']] as const) {
    if (word.endsWith(end) && word.length - end.length >= 2) out.push(word.slice(0, -end.length) + add);
  }
  const doubled = /^(.+?)([bdgklmnprt])\2(?:ed|ing)$/.exec(word);
  if (doubled) out.push(doubled[1] + doubled[2]);
  return out;
}

const index = new WeakMap<ExamWord[], Map<string, ExamWord>>();

/** Finds the word behind an exam option: "triggered" → trigger, "handed down" → hand down. */
export function findExamWord(option: string, words: ExamWord[]): ExamWord | null {
  let m = index.get(words);
  if (!m) {
    m = new Map([...words].reverse().map((w) => [w.text.toLowerCase(), w]));
    index.set(words, m);
  }
  const [head, ...rest] = option.toLowerCase().trim().split(/\s+/);
  for (const b of bases(head ?? '')) {
    const hit = m.get([b, ...rest].join(' '));
    if (hit) return hit;
  }
  return null;
}
