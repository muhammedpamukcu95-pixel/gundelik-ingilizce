import { afterEach, describe, expect, it } from 'vitest';
import { isTtsAvailable, pickVoices } from '../../src/speech/tts';

const v = (name: string, lang: string, localService = true) =>
  ({ name, lang, localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;

describe('pickVoices', () => {
  it('uses the requested accent for both speakers', () => {
    const voices = [v('Samantha', 'en-US'), v('Daniel', 'en-GB'), v('Kate', 'en-GB')];
    const { A, B } = pickVoices(voices, 'en-GB');
    expect(A?.lang).toBe('en-GB');
    expect(B?.lang).toBe('en-GB');
  });

  it('gives the two speakers different voices when two fit', () => {
    const { A, B } = pickVoices([v('Samantha', 'en-US'), v('Alex', 'en-US')], 'en-US');
    expect(A).not.toBe(B);
  });

  it('reuses the only fitting voice for both speakers', () => {
    const only = v('Samantha', 'en-US');
    const { A, B } = pickVoices([only, v('Yelda', 'tr-TR')], 'en-US');
    expect(A).toBe(only);
    expect(B).toBe(only);
  });

  it('falls back to another English accent', () => {
    const { A } = pickVoices([v('Karen', 'en-AU'), v('Yelda', 'tr-TR')], 'en-GB');
    expect(A?.lang).toBe('en-AU');
  });

  it('returns nulls when there is no English voice', () => {
    expect(pickVoices([v('Yelda', 'tr-TR')], 'en-US')).toEqual({ A: null, B: null });
  });

  it('accepts underscore language tags used by some Android voices', () => {
    const { A } = pickVoices([v('x', 'en_US')], 'en-US');
    expect(A?.name).toBe('x');
  });
});

describe('isTtsAvailable', () => {
  const original = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
  afterEach(() => {
    if (original) Object.defineProperty(window, 'speechSynthesis', original);
    else delete (window as any).speechSynthesis;
  });

  it('is false without speechSynthesis', () => {
    delete (window as any).speechSynthesis;
    expect(isTtsAvailable()).toBe(false);
  });

  it('is true when speechSynthesis exists', () => {
    Object.defineProperty(window, 'speechSynthesis', { value: {}, configurable: true });
    expect(isTtsAvailable()).toBe(true);
  });
});

import { speak } from '../../src/speech/tts';
import { vi } from 'vitest';

describe('speak', () => {
  it('still finishes when the browser never reports the end of speech', async () => {
    vi.useFakeTimers();
    (globalThis as any).SpeechSynthesisUtterance = class { text: string; constructor(t: string) { this.text = t; } };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: vi.fn(), cancel: vi.fn() } });
    let done = false;
    speak('Hello there, how are you?', { voice: null, rate: 1 }).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(2000);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(10000);
    expect(done).toBe(true);
    vi.useRealTimers();
    delete (window as any).speechSynthesis;
  });
});
