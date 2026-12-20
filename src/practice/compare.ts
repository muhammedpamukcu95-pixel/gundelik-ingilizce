const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

const SPECIAL: Record<string, string[]> = {
  "can't": ['can', 'not'], "won't": ['will', 'not'], "shan't": ['shall', 'not'], "ain't": ['is', 'not'],
  ok: ['okay'], gonna: ['going', 'to'], wanna: ['want', 'to'], gotta: ['got', 'to'],
};
const SUFFIXES: [string, string][] = [["n't", 'not'], ["'m", 'am'], ["'re", 'are'], ["'s", 'is'], ["'ll", 'will'], ["'ve", 'have'], ["'d", 'would']];

function normalizeToken(raw: string): string[] {
  const t = raw.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();
  const out: string[] = [];
  for (const piece of t.split(/\s+/)) {
    const w = piece.replace(/^'+|'+$/g, '');
    if (!w) continue;
    if (SPECIAL[w]) { out.push(...SPECIAL[w]); continue; }
    if (/^\d+$/.test(w) && Number(w) <= 20) { out.push(NUMBERS[Number(w)]); continue; }
    const suf = SUFFIXES.find(([s]) => w.endsWith(s) && w.length > s.length);
    if (suf) { out.push(w.slice(0, -suf[0].length), suf[1]); continue; }
    out.push(w.replace(/'/g, ''));
  }
  return out;
}

/** Words of a sentence in a comparable form: lower case, no punctuation, contractions and small numbers spelled out. */
export function normalize(s: string): string[] {
  return s.split(/\s+/).flatMap(normalizeToken);
}

/** Longest common subsequence; returns which indices of `a` are matched. */
function lcsMatched(a: string[], b: string[]): boolean[] {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const matched = new Array<boolean>(a.length).fill(false);
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { matched[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return matched;
}

export type SpokenResult = {
  words: { text: string; status: 'ok' | 'missed' }[];
  score: number;
  verdict: 'great' | 'good' | 'retry';
};

export function compareSpoken(expected: string, heard: string): SpokenResult {
  const originals = expected.split(/\s+/).filter(Boolean);
  const owner: number[] = [];
  const expNorm: string[] = [];
  originals.forEach((o, idx) => normalizeToken(o).forEach((n) => { expNorm.push(n); owner.push(idx); }));
  const matched = lcsMatched(expNorm, normalize(heard));
  const words = originals.map((text, idx) => {
    const parts = expNorm.map((_, k) => k).filter((k) => owner[k] === idx);
    const ok = parts.length === 0 || parts.every((k) => matched[k]);
    return { text, status: ok ? ('ok' as const) : ('missed' as const) };
  });
  const score = words.length ? words.filter((w) => w.status === 'ok').length / words.length : 0;
  const verdict = score >= 0.85 ? 'great' : score >= 0.6 ? 'good' : 'retry';
  return { words, score, verdict };
}

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

export function checkTyped(expected: string, typed: string): 'correct' | 'almost' | 'wrong' {
  const e = normalize(expected).join(' ');
  const t = normalize(typed).join(' ');
  if (!t) return 'wrong';
  if (e === t) return 'correct';
  return levenshtein(e, t) <= Math.max(1, Math.floor(e.length / 8)) ? 'almost' : 'wrong';
}
