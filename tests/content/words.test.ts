import { describe, expect, it } from 'vitest';
import { lookupWord, tokenize } from '../../src/content/words';
import type { Word } from '../../src/content/types';

const words: Word[] = [
  { lemma: 'run', pos: 'fiil', forms: ['runs', 'ran', 'running'], everyday: 'koşmak', formal: 'yönetmek', technical: 'Bilişim: çalıştırmak', example: null },
  { lemma: 'detective', pos: 'isim', forms: ['detectives'], everyday: 'dedektif', formal: null, technical: null, example: null },
];

describe('tokenize', () => {
  it('splits words and keeps apostrophes inside words', () => {
    expect(tokenize('Holmes’s friend didn\'t run — he ran!')).toEqual(['Holmes’s', 'friend', "didn't", 'run', 'he', 'ran']);
  });
});

describe('lookupWord', () => {
  it('finds lemmas and forms regardless of capitals', () => {
    expect(lookupWord('Ran', words, [])).toMatchObject({ kind: 'word', word: { lemma: 'run' } });
    expect(lookupWord('Detectives', words, [])).toMatchObject({ kind: 'word', word: { lemma: 'detective' } });
  });
  it('knows grammar words', () => {
    expect(lookupWord('The', words, [])).toMatchObject({ kind: 'function' });
    expect(lookupWord('didn’t', words, [])).toMatchObject({ kind: 'function' });
  });
  it('recognises declared names and possessives', () => {
    expect(lookupWord('Holmes', words, ['Holmes'])).toEqual({ kind: 'name' });
    expect(lookupWord('Holmes’s', words, ['Holmes'])).toEqual({ kind: 'name' });
    expect(lookupWord("detective's", words, [])).toMatchObject({ kind: 'word', word: { lemma: 'detective' } });
  });
  it('returns null for unknown words', () => {
    expect(lookupWord('xylophone', words, [])).toBeNull();
  });
});
