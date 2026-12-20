export type Accent = 'en-US' | 'en-GB';

const norm = (lang: string) => lang.replace('_', '-');

export function isTtsAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && !!window.speechSynthesis;
}

// iOS/macOS novelty and robotic voices: they whisper, sing or sound like old computers.
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const NATURAL = /^(samantha|alex|allison|ava|susan|tom|evan|nathan|joelle|noelle|zoe|nicky|aaron|daniel|kate|serena|arthur|martha|oliver|karen|lee|moira|tessa|rishi|google)/i;

export const isNovelty = (v: SpeechSynthesisVoice) => NOVELTY.test(v.name);

function quality(v: SpeechSynthesisVoice): number {
  const id = `${v.name} ${v.voiceURI ?? ''}`.toLowerCase();
  if (id.includes('premium')) return 0;
  if (id.includes('enhanced')) return 1;
  if (NATURAL.test(v.name)) return 2;
  return 3;
}

/**
 * Picks one voice per speaker: the user's own choice first, then the requested accent,
 * then the best quality (premium > enhanced > natural > other), never a novelty voice.
 */
export function pickVoices(
  voices: SpeechSynthesisVoice[],
  accent: Accent,
  chosen: { A: string | null; B: string | null } = { A: null, B: null },
): { A: SpeechSynthesisVoice | null; B: SpeechSynthesisVoice | null } {
  const english = voices.filter((v) => norm(v.lang).toLowerCase().startsWith('en'));
  const usable = english.filter((v) => !isNovelty(v));
  const pool = usable.length ? usable : english;
  const rank = (v: SpeechSynthesisVoice) =>
    (norm(v.lang).toLowerCase() === accent.toLowerCase() ? 0 : 10) + quality(v) + (v.localService ? 0 : 0.5);
  const sorted = [...pool].sort((a, b) => rank(a) - rank(b));
  const find = (id: string | null) => (id ? english.find((v) => v.voiceURI === id || v.name === id) ?? null : null);
  const A = find(chosen.A) ?? sorted[0] ?? null;
  const B = find(chosen.B) ?? sorted.find((v) => v !== A) ?? A;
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
