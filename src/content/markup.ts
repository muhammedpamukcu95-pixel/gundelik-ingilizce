import type { Dialog } from './types';

export type Segment = { kind: 'text'; text: string } | { kind: 'phrase'; text: string; phraseId: string };

const MARK = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;

export function parseLine(en: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of en.matchAll(MARK)) {
    if (m.index! > last) out.push({ kind: 'text', text: en.slice(last, m.index) });
    out.push({ kind: 'phrase', text: m[2], phraseId: m[1].trim() });
    last = m.index! + m[0].length;
  }
  if (last < en.length) out.push({ kind: 'text', text: en.slice(last) });
  return out;
}

export function plainText(en: string): string {
  return en.replace(MARK, (_, _id, text) => text);
}

export function phraseIdsOf(d: Pick<Dialog, 'lines'>): string[] {
  const ids: string[] = [];
  for (const l of d.lines) for (const s of parseLine(l.en)) if (s.kind === 'phrase' && !ids.includes(s.phraseId)) ids.push(s.phraseId);
  return ids;
}
