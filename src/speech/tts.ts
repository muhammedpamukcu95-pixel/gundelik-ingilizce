export type Accent = 'en-US' | 'en-GB';

const norm = (lang: string) => lang.replace('_', '-');

export function isTtsAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && !!window.speechSynthesis;
}

/** Picks one voice per speaker: exact accent first, on-device voices first, then any English voice. */
export function pickVoices(
  voices: SpeechSynthesisVoice[],
  accent: Accent,
): { A: SpeechSynthesisVoice | null; B: SpeechSynthesisVoice | null } {
  const english = voices.filter((v) => norm(v.lang).toLowerCase().startsWith('en'));
  const rank = (v: SpeechSynthesisVoice) =>
    (norm(v.lang).toLowerCase() === accent.toLowerCase() ? 0 : 2) + (v.localService ? 0 : 1);
  const sorted = [...english].sort((a, b) => rank(a) - rank(b));
  const A = sorted[0] ?? null;
  const B = sorted[1] ?? A;
  return { A, B };
}

export function getVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  if (!isTtsAvailable()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener?.('voiceschanged', done);
      clearTimeout(timer);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, timeoutMs);
    synth.addEventListener?.('voiceschanged', done);
  });
}

/**
 * Call from a tap handler. iOS only lets a page speak after it has spoken once
 * during a user gesture; a silent utterance unlocks later speech.
 */
export function unlockSpeech(): void {
  if (!isTtsAvailable()) return;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch { /* nothing to unlock */ }
}

/** Speaks the text; always resolves, even if the browser never reports the end. */
export function speak(text: string, opts: { voice: SpeechSynthesisVoice | null; rate: number }): Promise<void> {
  if (!isTtsAvailable()) return Promise.resolve();
  return new Promise((resolve) => {
    const words = text.split(/\s+/).length;
    const timer = setTimeout(() => resolve(), Math.max(4000, (words * 600) / (opts.rate || 1) + 3000));
    const done = () => { clearTimeout(timer); resolve(); };
    const u = new SpeechSynthesisUtterance(text);
    if (opts.voice) {
      u.voice = opts.voice;
      u.lang = opts.voice.lang;
    } else {
      u.lang = 'en-US';
    }
    u.rate = opts.rate;
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  });
}

export function cancelSpeech(): void {
  if (isTtsAvailable()) window.speechSynthesis.cancel();
}
