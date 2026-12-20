const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const SPECIAL: Record<string, string[]> = {
  "can't": ['can', 'not'], "won't": ['will', 'not'], "shan't": ['shall', 'not'], "ain't": ['is', 'not'],
  ok: ['okay'], gonna: ['going', 'to'], wanna: ['want', 'to'], gotta: ['got', 'to'],
};
const SUFFIXES: [string, string][] = [["n't", 'not'], ["'m", 'am'], ["'re", 'are'], ["'s", 'is'], ["'ll", 'will'], ["'ve", 'have'], ["'d", 'would']];

function numberWord(w: string): string | null {
  const o = ONES.indexOf(w);
  if (o >= 0) return String(o);
  const t = TENS.indexOf(w);
  return t >= 2 ? String(t * 10) : null;
}

function normalizeToken(raw: string): string[] {
  const t = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\$(\d+(?:[.,]\d+)?)/g, '$1 dollars')
    .replace(/€(\d+(?:[.,]\d+)?)/g, '$1 euros')
    .replace(/£(\d+(?:[.,]\d+)?)/g, '$1 pounds')
    .replace(/(\d)\s*%/g, '$1 percent')
    .replace(/\b([ap])\.m\.?/g, '$1m')
    .replace(/(\d+)[:.,](\d+)/g, '$1 $2')
    .replace(/[^a-z0-9']+/g, ' ')
    .trim();
  const out: string[] = [];
  for (const piece of t.split(/\s+/)) {
    const w = piece.replace(/^'+|'+$/g, '');
    if (!w) continue;
    if (SPECIAL[w]) { out.push(...SPECIAL[w]); continue; }
    const n = numberWord(w);
    if (n !== null) { out.push(n); continue; }
    const suf = SUFFIXES.find(([s]) => w.endsWith(s) && w.length > s.length);
    if (suf) { out.push(w.slice(0, -suf[0].length), suf[1]); continue; }
    out.push(w.replace(/'/g, ''));
  }
  return out;
}

/** "twenty" + "five" → "25", keeping track of which original words each piece came from. */
function mergeTens<T extends { text: string; owners: number[] }>(items: T[]): T[] {
  const out: T[] = [];
  for (const it of items) {
    const prev = out[out.length - 1];
    if (prev && /^[2-9]0$/.test(prev.text) && /^[1-9]$/.test(it.text)) {
      out[out.length - 1] = { ...prev, text: String(Number(prev.text) + Number(it.text)), owners: [...prev.owners, ...it.owners] };
    } else {
      out.push(it);
    }
  }
  return out;
}

/** Words of a sentence in a comparable form: lower case, no punctuation, contractions spelled out, numbers as digits. */
export function normalize(s: string): string[] {
  return mergeTens(s.split(/\s+/).flatMap((w) => normalizeToken(w).map((text) => ({ text, owners: [] as number[] })))).map((x) => x.text);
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
  const exp = mergeTens(originals.flatMap((o, idx) => normalizeToken(o).map((text) => ({ text, owners: [idx] }))));
  const matched = lcsMatched(exp.map((e) => e.text), normalize(heard));
  const words = originals.map((text, idx) => {
    const parts = exp.map((e, k) => ({ e, k })).filter(({ e }) => e.owners.includes(idx));
    const ok = parts.length === 0 || parts.every(({ k }) => matched[k]);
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
