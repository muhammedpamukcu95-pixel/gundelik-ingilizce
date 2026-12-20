import { describe, expect, it } from 'vitest';
import { checkTyped, compareSpoken, normalize } from '../../src/practice/compare';

describe('normalize', () => {
  it('lowercases, drops punctuation, expands contractions and unifies okay', () => {
    expect(normalize("I'm OK, thanks!")).toEqual(['i', 'am', 'okay', 'thanks']);
  });
  it('writes spoken numbers as digits', () => {
    expect(normalize('Gate two')).toEqual(['gate', '2']);
    expect(normalize('Platform 12')).toEqual(['platform', '12']);
    expect(normalize('sixty dollars')).toEqual(['60', 'dollars']);
    expect(normalize('twenty-five')).toEqual(['25']);
    expect(normalize('twenty five')).toEqual(['25']);
  });
  it('reads currency, percent, times and a.m./p.m. like the words', () => {
    expect(normalize("It's $60.")).toEqual(['it', 'is', '60', 'dollars']);
    expect(normalize('30%')).toEqual(['30', 'percent']);
    expect(normalize('at 6 p.m.')).toEqual(['at', '6', 'pm']);
    expect(normalize('at 6 PM')).toEqual(['at', '6', 'pm']);
    expect(normalize('4:30')).toEqual(['4', '30']);
    expect(normalize('5.50')).toEqual(['5', '50']);
  });
  it('expands negative contractions', () => {
    expect(normalize("can't")).toEqual(['can', 'not']);
    expect(normalize("won't")).toEqual(['will', 'not']);
    expect(normalize("don't")).toEqual(['do', 'not']);
  });
  it('treats curly apostrophes like straight ones', () => {
    expect(normalize('That’s it')).toEqual(['that', 'is', 'it']);
  });
});

describe('compareSpoken', () => {
  it('scores a perfect match', () => {
    const r = compareSpoken('Can I get it to go?', 'can i get it to go');
    expect(r.score).toBe(1);
    expect(r.verdict).toBe('great');
  });
  it('marks missed words', () => {
    const r = compareSpoken('Could I get a latte, please?', 'could i get latte');
    const missed = r.words.filter((w) => w.status === 'missed').map((w) => w.text);
    expect(missed).toEqual(['a', 'please?']);
    expect(r.score).toBeCloseTo(4 / 6);
    expect(r.verdict).toBe('good');
  });
  it('keeps the original wording for display', () => {
    const r = compareSpoken("I'm fine.", 'i am fine');
    expect(r.words.map((w) => w.text)).toEqual(["I'm", 'fine.']);
    expect(r.score).toBe(1);
  });
  it('asks to retry on a mismatch', () => {
    expect(compareSpoken('Where is the platform?', 'hello').verdict).toBe('retry');
  });
  it('accepts digits Whisper writes for spoken numbers', () => {
    expect(compareSpoken('It leaves from gate two.', 'It leaves from gate 2.').score).toBe(1);
    expect(compareSpoken("It's sixty dollars.", "It's $60.").score).toBe(1);
    expect(compareSpoken('Everything is thirty percent off.', 'Everything is 30% off.').score).toBe(1);
    expect(compareSpoken('I can do 6 p.m.', 'I can do 6 PM.').score).toBe(1);
    expect(compareSpoken("That'll be five fifty.", "That'll be $5.50.").score).toBe(1);
  });
  it('handles empty input', () => {
    expect(compareSpoken('Hello there', '').verdict).toBe('retry');
  });
});

describe('checkTyped', () => {
  it('ignores case and punctuation', () => {
    expect(checkTyped('get it to go', 'Get it to go.')).toBe('correct');
  });
  it('is lenient with small typos', () => {
    expect(checkTyped('get it to go', 'get it too go')).toBe('almost');
  });
  it('rejects different answers', () => {
    expect(checkTyped('get it to go', 'take away')).toBe('wrong');
  });
  it('rejects an empty answer', () => {
    expect(checkTyped('in a sec', '')).toBe('wrong');
  });
});
