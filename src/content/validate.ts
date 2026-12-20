import { phraseIdsOf, plainText } from './markup';
import type { ContentBundle } from './types';

const PROFANITY = ['fuck', 'fucking', 'shit', 'bitch', 'asshole', 'dick', 'cunt', 'bastard', 'damn', 'goddamn', 'motherfucker', 'bullshit', 'piss'];
const profane = (s: string) => PROFANITY.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(s));
const LEVELS = ['A2', 'B1', 'B2'];
const KINDS = ['idiom', 'slang', 'phrasal_verb', 'pattern'];

/** Returns a list of problems (empty = valid). Messages are for the developer. */
export function validateContent(b: ContentBundle): string[] {
  const errors: string[] = [];
  const dup = (kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`duplicate ${kind} id "${id}"`);
      seen.add(id);
    }
  };
  dup('place', b.places.map((p) => p.id));
  dup('phrase', b.phrases.map((p) => p.id));
  dup('dialog', b.dialogs.map((d) => d.id));
  dup('practice', b.practice.map((p) => p.id));

  const places = new Set(b.places.map((p) => p.id));
  const phrases = new Set(b.phrases.map((p) => p.id));
  const dialogLines = new Set<string>();

  for (const d of b.dialogs) {
    const at = `dialog ${d.id}`;
    if (!places.has(d.placeId)) errors.push(`${at}: unknown place "${d.placeId}"`);
    if (!LEVELS.includes(d.level)) errors.push(`${at}: bad level "${d.level}"`);
    if (d.lines.length < 6 || d.lines.length > 12) errors.push(`${at}: needs 6–12 lines, has ${d.lines.length}`);
    const ids = phraseIdsOf(d);
    if (ids.length < 3) errors.push(`${at}: needs at least 3 distinct phrases, has ${ids.length}`);
    for (const id of ids) if (!phrases.has(id)) errors.push(`${at}: unknown phrase "${id}"`);
    d.lines.forEach((l, i) => {
      if (l.speaker !== 'A' && l.speaker !== 'B') errors.push(`${at} line ${i + 1}: bad speaker "${l.speaker}"`);
      if (!l.tr?.trim()) errors.push(`${at} line ${i + 1}: empty tr`);
      if (!l.en?.trim()) errors.push(`${at} line ${i + 1}: empty en`);
      if (profane(plainText(l.en))) errors.push(`${at} line ${i + 1}: profanity`);
      dialogLines.add(plainText(l.en).trim().toLowerCase());
    });
    if (!d.questions.length) errors.push(`${at}: needs questions`);
    d.questions.forEach((q, i) => {
      if (q.answerIndex < 0 || q.answerIndex >= q.options.length) errors.push(`${at} question ${i + 1}: answerIndex out of range`);
    });
  }

  for (const p of b.phrases) {
    const at = `phrase ${p.id}`;
    if (!KINDS.includes(p.kind)) errors.push(`${at}: bad kind "${p.kind}"`);
    if (!p.meaningTr?.trim() || !p.noteTr?.trim()) errors.push(`${at}: missing meaningTr/noteTr`);
    if (!p.example?.en?.trim() || !p.example?.tr?.trim()) errors.push(`${at}: missing example`);
    else if (dialogLines.has(p.example.en.trim().toLowerCase())) errors.push(`${at}: example copies a dialog line`);
    for (const pl of p.placeIds) if (!places.has(pl)) errors.push(`${at}: unknown place "${pl}"`);
    if (profane(p.text) || profane(p.example?.en ?? '')) errors.push(`${at}: profanity`);
  }

  for (const s of b.practice) {
    if (!places.has(s.placeId)) errors.push(`practice ${s.id}: unknown place "${s.placeId}"`);
    if (!['CC BY 2.0 FR', 'CC0'].includes(s.source.license)) errors.push(`practice ${s.id}: bad license`);
  }
  return errors;
}
