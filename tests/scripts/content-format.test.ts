import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module
import { parseContentText } from '../../scripts/content-format.mjs';

const SAMPLE = `
# comment lines and blank lines are ignored
@ in-a-sec | slang | in a sec | Birazdan | Kısa hali. | I'll be there in a sec! = Hemen geliyorum!
@ no-problem | pattern | No problem | Sorun değil | Karşılık. | Thanks! — No problem. = Sağ ol! — Sorun değil. | work, social
@ pick-up | phrasal | pick up | Almak | Phrasal verb. | I'll pick up the kids. = Çocukları alırım.

== cafe-02 | B1 | Masada sipariş | Garson | Sen
A: Hi, [[no-problem|no problem]] = Merhaba, sorun değil
B: See you [[in-a-sec|in a sec]]. = Birazdan görüşürüz.
? Kim konuşuyor? | Sen | *Garson | Kimse
`;

describe('parseContentText', () => {
  it('reads phrases with their place and optional extra places', () => {
    const { phrases } = parseContentText(SAMPLE, 'cafe');
    expect(phrases[0]).toEqual({
      id: 'in-a-sec', kind: 'slang', text: 'in a sec', meaningTr: 'Birazdan', noteTr: 'Kısa hali.',
      example: { en: "I'll be there in a sec!", tr: 'Hemen geliyorum!' }, placeIds: ['cafe'],
    });
    expect(phrases[1].placeIds).toEqual(['cafe', 'work', 'social']);
    expect(phrases[2].kind).toBe('phrasal_verb');
  });

  it('reads dialogs, lines and questions', () => {
    const { dialogs } = parseContentText(SAMPLE, 'cafe');
    expect(dialogs).toEqual([{
      id: 'cafe-02', placeId: 'cafe', titleTr: 'Masada sipariş', level: 'B1', speakers: { A: 'Garson', B: 'Sen' },
      lines: [
        { speaker: 'A', en: 'Hi, [[no-problem|no problem]]', tr: 'Merhaba, sorun değil' },
        { speaker: 'B', en: 'See you [[in-a-sec|in a sec]].', tr: 'Birazdan görüşürüz.' },
      ],
      questions: [{ promptTr: 'Kim konuşuyor?', options: ['Sen', 'Garson', 'Kimse'], answerIndex: 1 }],
    }]);
  });

  it('reports the line number of a malformed line', () => {
    expect(() => parseContentText('== x | A2 | t | a | b\nA: no translation here', 'cafe')).toThrow(/line 2/);
    expect(() => parseContentText('@ a | pattern | b', 'cafe')).toThrow(/line 1/);
    expect(() => parseContentText('? Soru | a | b', 'cafe')).toThrow(/line 1/);
  });
});
