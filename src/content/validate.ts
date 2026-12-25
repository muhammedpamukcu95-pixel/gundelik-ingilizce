import { phraseIdsOf, plainText } from './markup';
import type { ContentBundle } from './types';
import { lookupWord, tokenize } from './words';

const PROFANITY = ['fuck', 'fucking', 'shit', 'bitch', 'asshole', 'dick', 'cunt', 'bastard', 'damn', 'goddamn', 'motherfucker', 'bullshit', 'piss'];
const profane = (s: string) => PROFANITY.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(s));
const LEVELS = ['A2', 'B1', 'B2', 'C1'];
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
    const podcast = d.kind === 'podcast';
    const [minL, maxL, minP] = podcast ? [30, 70, 5] : [6, 16, 3];
    if (d.lines.length < minL || d.lines.length > maxL) errors.push(`${at}: needs ${minL}–${maxL} lines, has ${d.lines.length}`);
    const ids = phraseIdsOf(d);
    if (ids.length < minP) errors.push(`${at}: needs at least ${minP} distinct phrases, has ${ids.length}`);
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

  dup('reading', b.readings.map((r) => r.id));
  const owner = new Map<string, string>();
  for (const w of b.words) {
    for (const f of [w.lemma, ...w.forms].map((x) => x.toLowerCase())) {
      if (owner.has(f) && owner.get(f) !== w.lemma) errors.push(`word form "${f}" belongs to "${owner.get(f)}" and "${w.lemma}"`);
      owner.set(f, w.lemma);
    }
    if (!w.everyday?.trim()) errors.push(`word ${w.lemma}: missing everyday meaning`);
  }
  for (const r of b.readings) {
    const at = `reading ${r.id}`;
    if (!places.has(r.placeId)) errors.push(`${at}: unknown place "${r.placeId}"`);
    if (!LEVELS.includes(r.level ?? '')) errors.push(`${at}: bad level "${r.level}"`);
    if (r.paragraphs.length < 2) errors.push(`${at}: needs at least 2 paragraphs`);
    if (r.questions.length < 2) errors.push(`${at}: needs at least 2 questions`);
    r.questions.forEach((q, i) => {
      if (q.answerIndex < 0 || q.answerIndex >= q.options.length) errors.push(`${at} question ${i + 1}: answerIndex out of range`);
    });
    const missing = new Set<string>();
    for (const p of r.paragraphs) {
      if (profane(p)) errors.push(`${at}: profanity`);
      for (const t of tokenize(p)) if (!lookupWord(t, b.words, r.names)) missing.add(t.toLowerCase().replace(/’/g, "'"));
    }
    for (const m of missing) errors.push(`${at}: unknown word "${m}"`);
  }

  dup('exam word', b.examWords.map((w) => w.id));
  for (const w of b.examWords) {
    if (!w.text || !w.meaningTr) errors.push(`exam word ${w.id}: missing text or meaning`);
    if (w.source !== 'mpeng') continue;
    if (!w.kind || !w.synonyms.length || !w.example?.en || !w.example.tr) errors.push(`exam word ${w.id}: incomplete`);
    if (profane(w.example?.en ?? '')) errors.push(`exam word ${w.id}: profanity`);
  }

  for (const s of b.practice) {
    if (!places.has(s.placeId)) errors.push(`practice ${s.id}: unknown place "${s.placeId}"`);
    if (!['CC BY 2.0 FR', 'CC0'].includes(s.source.license)) errors.push(`practice ${s.id}: bad license`);
  }
  return errors;
}
