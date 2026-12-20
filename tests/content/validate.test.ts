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
    expect(validateContent(bundle({ dialogs: [d] })).join()).toMatch(/6–12 lines/);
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
