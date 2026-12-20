import { addDays } from './day';

export const INTERVALS = [1, 2, 4, 8, 16];

export interface PhraseCard { phraseId: string; box: 1 | 2 | 3 | 4 | 5; due: string }

export function newCard(phraseId: string, today: string): PhraseCard {
  return { phraseId, box: 1, due: today };
}

export function review(card: PhraseCard, correct: boolean, today: string): PhraseCard {
  const box = (correct ? Math.min(5, card.box + 1) : 1) as PhraseCard['box'];
  return { phraseId: card.phraseId, box, due: addDays(today, correct ? INTERVALS[box - 1] : 1) };
}

export function dueCards(cards: PhraseCard[], today: string): PhraseCard[] {
  return cards.filter((c) => c.due <= today);
}
