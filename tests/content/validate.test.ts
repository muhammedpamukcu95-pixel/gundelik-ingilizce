import { describe, expect, it } from 'vitest';
import { validateContent } from '../../src/content/validate';
import type { ContentBundle, Dialog, Phrase } from '../../src/content/types';

const phrase = (id: string): Phrase => ({
  id, text: id, kind: 'pattern', meaningTr: 'anlam', noteTr: 'not',
  example: { en: `Example for ${id}.`, tr: 'Örnek.' }, placeIds: ['cafe'],
});

const line = (en: string, speaker: 'A' | 'B' = 'A') => ({ speaker, en, tr: 'çeviri' });

function dialog(over: Partial<Dialog> = {}): Dialog {
  return {
    id: 'cafe-01', placeId: 'cafe', titleTr: 'Kahve', level: 'A2', speakers: { A: 'Barista', B: 'Sen' },
    lines: [
      line('Hi, [[p1|p1]] here.'), line('[[p2|p2]] sure.', 'B'), line('And [[p3|p3]].'),
      line('Okay.', 'B'), line('Thanks.'), line('Bye.', 'B'),
    ],
    questions: [{ promptTr: 'Soru?', options: ['a', 'b'], answerIndex: 0 }],
    ...over,
  };
}

function bundle(over: Partial<ContentBundle> = {}): ContentBundle {
  return {
    places: [{ id: 'cafe', titleTr: 'Kafe', icon: '☕', order: 1 }],
    phrases: [phrase('p1'), phrase('p2'), phrase('p3')],
    dialogs: [dialog()],
    practice: [],
    readings: [],
    words: [],
    examWords: [],
    ...over,
  };
}

describe('validateContent', () => {
  it('accepts a valid bundle', () => {
    expect(validateContent(bundle())).toEqual([]);
  });
  it('flags duplicate ids', () => {
    expect(validateContent(bundle({ dialogs: [dialog(), dialog()] })).join()).toMatch(/duplicate/);
    expect(validateContent(bundle({ phrases: [phrase('p1'), phrase('p1'), phrase('p2'), phrase('p3')] })).join()).toMatch(/duplicate/);
  });
  it('flags unknown phrase ids', () => {
    const d = dialog();
    d.lines[0] = line('[[nope|nope]] hi');
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/unknown phrase "nope"/);
  });
  it('needs at least 3 distinct phrases', () => {
    const d = dialog();
    d.lines[2] = line('And more.');
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/at least 3/);
  });
  it('needs 6 to 12 lines', () => {
    const d = dialog();
    d.lines = d.lines.slice(0, 5);
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/6–16 lines/);
  });
  it('flags unknown places', () => {
    expect(validateContent(bundle({ dialogs: [dialog({ placeId: 'moon' })] })).join()).toMatch(/unknown place/);
  });
  it('flags out of range answers', () => {
    const d = dialog({ questions: [{ promptTr: 'S?', options: ['a', 'b'], answerIndex: 2 }] });
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/answerIndex/);
  });
  it('flags empty translations', () => {
    const d = dialog();
    d.lines[3] = { ...d.lines[3], tr: ' ' };
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/empty tr/);
  });
  it('flags an example sentence copied from a dialog', () => {
    const p = { ...phrase('p1'), example: { en: 'Thanks.', tr: 'Sağ ol.' } };
    expect(validateContent(bundle({ phrases: [p, phrase('p2'), phrase('p3')] })).join()).toMatch(/example/);
  });
  it('flags profanity', () => {
    const d = dialog();
    d.lines[4] = line('What the fuck.');
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/profanity/);
  });
  it('flags an unknown speaker', () => {
    const d = dialog();
    (d.lines[4] as any).speaker = 'C';
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/speaker/);
  });
});

describe('validateContent — advanced', () => {
  const podcast = (n: number): Dialog => dialog({
    id: 'cafe-p1', kind: 'podcast', level: 'C1',
    lines: Array.from({ length: n }, (_, i) => line(i % 6 === 0 ? `[[p${(i / 6) % 5 + 1}|x]] ok` : 'ok')),
    questions: [0, 1, 2, 3].map(() => ({ promptTr: 'S?', options: ['a', 'b'], answerIndex: 0 })),
  });
  const five = () => [1, 2, 3, 4, 5].map((i) => phrase(`p${i}`));
  it('accepts C1 dialogs with up to 16 lines', () => {
    const d = dialog({ level: 'C1' });
    d.lines = [...d.lines, ...d.lines, ...d.lines.slice(0, 4)];
    expect(validateContent(bundle({ dialogs: [d] }))).toEqual([]);
  });
  it('needs 30–70 lines for a podcast', () => {
    expect(validateContent(bundle({ phrases: five(), dialogs: [podcast(40)] }))).toEqual([]);
    expect(validateContent(bundle({ phrases: five(), dialogs: [podcast(12)] })).join()).toMatch(/30–70 lines/);
  });
  it('reports reading words missing from the dictionary', () => {
    const r = { id: 'r1', placeId: 'cafe', level: 'B1' as const, titleTr: 't', titleEn: 't', source: { kind: 'adapted' as const, author: 'a', year: '1900', note: 'n' }, names: ['Watson'], paragraphs: ['Watson drank the coffee.', 'It was strange.'], questions: [{ promptTr: 'S?', options: ['a', 'b'], answerIndex: 0 }, { promptTr: 'S2?', options: ['a', 'b'], answerIndex: 1 }] };
    const coffee = { lemma: 'coffee', pos: 'isim', forms: [], everyday: 'kahve', formal: null, technical: null, example: null };
    const drink = { lemma: 'drink', pos: 'fiil', forms: ['drank'], everyday: 'içmek', formal: null, technical: null, example: null };
    expect(validateContent(bundle({ readings: [r], words: [coffee, drink] })).join()).toMatch(/reading r1: unknown word "strange"/);
    const strange = { lemma: 'strange', pos: 'sıfat', forms: [], everyday: 'tuhaf', formal: null, technical: null, example: null };
    expect(validateContent(bundle({ readings: [r], words: [coffee, drink, strange] }))).toEqual([]);
  });
  it('flags a word form claimed by two lemmas', () => {
    const a = { lemma: 'lie', pos: 'fiil', forms: ['lay'], everyday: 'uzanmak', formal: null, technical: null, example: null };
    const b = { lemma: 'lay', pos: 'fiil', forms: [], everyday: 'sermek', formal: null, technical: null, example: null };
    expect(validateContent(bundle({ words: [a, b] })).join()).toMatch(/word form "lay"/);
  });
});
