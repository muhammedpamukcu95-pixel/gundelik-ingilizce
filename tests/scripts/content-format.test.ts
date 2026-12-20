import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module
import { parseContentText, parseReadingsText, parseWordsText } from '../../scripts/content-format.mjs';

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

describe('podcasts', () => {
  it('reads a podcast header', () => {
    const { dialogs } = parseContentText('=P career-p1 | C1 | Maaş pazarlığı | Host Amy | Host Ben\nA: Hi = Selam', 'career');
    expect(dialogs[0]).toMatchObject({ id: 'career-p1', kind: 'podcast', level: 'C1', speakers: { A: 'Host Amy', B: 'Host Ben' } });
  });
});

describe('parseReadingsText', () => {
  it('reads readings with source, names, paragraphs and questions', () => {
    const text = `== read-1 | B2 | Kızıl Saçlılar | The Red-Headed League | adapted | Arthur Conan Doyle | 1891 | Kamu malı eserden uyarlama
N: Holmes, Watson
P: First paragraph.
P: Second paragraph.
? Soru? | a | *b`;
    expect(parseReadingsText(text, 'culture')).toEqual([{
      id: 'read-1', placeId: 'culture', level: 'B2', titleTr: 'Kızıl Saçlılar', titleEn: 'The Red-Headed League',
      source: { kind: 'adapted', author: 'Arthur Conan Doyle', year: '1891', note: 'Kamu malı eserden uyarlama' },
      names: ['Holmes', 'Watson'], paragraphs: ['First paragraph.', 'Second paragraph.'],
      questions: [{ promptTr: 'Soru?', options: ['a', 'b'], answerIndex: 1 }],
    }]);
  });
});

describe('parseWordsText', () => {
  it('reads words; "-" means none', () => {
    const text = '@ run | fiil | runs, ran, running | koşmak | yönetmek (bir şirketi) | Bilişim: çalıştırmak | She runs a café. = Bir kafe işletiyor.\n@ odd | sıfat | - | tuhaf | - | Matematik: tek (sayı) | -';
    expect(parseWordsText(text)).toEqual([
      { lemma: 'run', pos: 'fiil', forms: ['runs', 'ran', 'running'], everyday: 'koşmak', formal: 'yönetmek (bir şirketi)', technical: 'Bilişim: çalıştırmak', example: { en: 'She runs a café.', tr: 'Bir kafe işletiyor.' } },
      { lemma: 'odd', pos: 'sıfat', forms: [], everyday: 'tuhaf', formal: null, technical: 'Matematik: tek (sayı)', example: null },
    ]);
  });
});
