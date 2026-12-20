import { describe, expect, it } from 'vitest';
import { parseLine, phraseIdsOf, plainText } from '../../src/content/markup';

describe('parseLine', () => {
  it('splits text and marked phrases', () => {
    expect(parseLine('Can I [[to-go|get it to go]]?')).toEqual([
      { kind: 'text', text: 'Can I ' },
      { kind: 'phrase', text: 'get it to go', phraseId: 'to-go' },
      { kind: 'text', text: '?' },
    ]);
  });
  it('handles several phrases and a phrase at the start', () => {
    const s = parseLine('[[hey|Hey]], [[whats-up|what’s up]]');
    expect(s.map((x) => x.kind)).toEqual(['phrase', 'text', 'phrase']);
  });
  it('leaves broken markup as plain text', () => {
    expect(parseLine('Oops [[x|')).toEqual([{ kind: 'text', text: 'Oops [[x|' }]);
  });
});

describe('plainText', () => {
  it('removes the markup', () => {
    expect(plainText('Can I [[to-go|get it to go]]?')).toBe('Can I get it to go?');
  });
});

describe('phraseIdsOf', () => {
  it('lists distinct phrase ids in order', () => {
    const d: any = { lines: [{ en: '[[a|A]] [[b|B]]' }, { en: '[[a|A]] [[c|C]]' }] };
    expect(phraseIdsOf(d)).toEqual(['a', 'b', 'c']);
  });
});
