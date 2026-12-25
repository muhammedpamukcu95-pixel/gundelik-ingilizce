import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/content';
import { cardIdOf, findExamWord, makeQuiz, todaysNew } from '../../src/words/exam';

const { examWords } = loadContent();

describe('YDS words', () => {
  it('puts words that were real correct answers first', () => {
    expect(examWords.length).toBeGreaterThan(400);
    expect(examWords.slice(0, 20).every((w) => w.answered >= 2)).toBe(true);
    expect(new Set(examWords.map((w) => w.id)).size).toBe(examWords.length);
  });
  it('uses each own word in its example', () => {
    const missing = examWords.filter((w) => w.source === 'mpeng' && !w.example!.en.toLowerCase().split(/[^a-z-]+/).some((t) => findExamWord([t, ...w.text.split(' ').slice(1)].join(' '), examWords)?.id === w.id));
    expect(missing.map((w) => w.text)).toEqual([]);
  });
  it('gives 20 a day and only what is left later the same day', () => {
    expect(todaysNew(examWords, [], 20, 0)).toHaveLength(20);
    const card = { phraseId: cardIdOf(examWords[0]), box: 1 as const, due: 'd' };
    const later = todaysNew(examWords, [card], 20, 1);
    expect(later).toHaveLength(19);
    expect(later[0].id).toBe(examWords[1].id);
    expect(todaysNew(examWords, [], 20, 25)).toEqual([]);
  });
  it('never offers a second right answer', () => {
    let seed = 7;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const w of examWords) {
      const q = makeQuiz(w, examWords, rng);
      expect(new Set(q.options).size).toBe(4);
      const right = q.options[q.answerIndex];
      expect(q.mode === 'synonym' ? w.synonyms : [w.meaningTr]).toContain(right);
      if (q.mode === 'synonym') expect(q.options.filter((o) => w.synonyms.includes(o) || o === w.text)).toEqual([right]);
    }
  });
  it('finds the word behind an inflected option', () => {
    const find = (o: string) => findExamWord(o, examWords)?.text;
    expect(find('triggered')).toBe('trigger');
    expect(find('handed down')).toBe('hand down');
    expect(find('took up')).toBe('take up');
    expect(find('stems from')).toBe('stem from');
    expect(find('zzz')).toBeUndefined();
  });
});
