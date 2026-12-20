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

export function speak(text: string, opts: { voice: SpeechSynthesisVoice | null; rate: number }): Promise<void> {
  if (!isTtsAvailable()) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    if (opts.voice) {
      u.voice = opts.voice;
      u.lang = opts.voice.lang;
    } else {
      u.lang = 'en-US';
    }
    u.rate = opts.rate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function cancelSpeech(): void {
  if (isTtsAvailable()) window.speechSynthesis.cancel();
}
