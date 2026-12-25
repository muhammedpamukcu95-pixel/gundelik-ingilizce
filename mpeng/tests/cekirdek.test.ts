import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { content, TYPES, type QType } from '../src/icerik';
import { exportBackup, fresh, openStore, parseBackup, save, state, type State } from '../src/depo';
import { gain, makePlan, mistakes } from '../src/plan';
import { grade } from '../src/tekrar';

const T = '2026-12-25';
const answer = (s: State, ids: string[], ok: boolean, day = T) => { for (const id of ids) s.answers[id] = { id, pick: 0, ok, day, tries: 1 }; };
const ofType = (t: QType) => content.questions.filter((q) => q.type === t).map((q) => q.id);

describe('review', () => {
  it('spreads known cards and brings unknown ones back tomorrow', () => {
    const a = grade(undefined, 'w:x', 'yes', T);
    expect(a.due).toBe('2026-12-28');
    expect(grade(a, 'w:x', 'yes', a.due).due).toBe('2027-01-04');
    expect(grade(a, 'w:x', 'no', T)).toEqual({ id: 'w:x', box: 0, due: '2026-12-26' });
    expect(grade(a, 'w:x', 'hard', T).due).toBe('2026-12-27');
  });
});

describe('ride plan', () => {
  it.each([10, 20, 40])('fills about %i minutes and never exceeds them', (m) => {
    const p = makePlan(content, fresh(), m, T);
    const total = p.stops.reduce((n, x) => n + x.min, 0);
    expect(total).toBeGreaterThan(m * 0.7);
    expect(total).toBeLessThanOrEqual(m + 0.5);
    expect(new Set(p.steps.map((x) => x.id)).size).toBe(p.steps.length);
  });
  it('starts with paragraphs and never splits a passage', () => {
    for (const m of [20, 40]) {
      const p = makePlan(content, fresh(), m, T);
      expect(p.focus).toBe('paragraf');
      const per = new Map<number, number>();
      for (const x of p.steps) { const q = content.questions.find((y) => y.id === x.id); if (q?.type === 'paragraf') per.set(q.p!, (per.get(q.p!) ?? 0) + 1); }
      expect([...per.values()].every((n) => n === 4)).toBe(true);
    }
  });
  it('moves on to what goes wrong', () => {
    const s = fresh();
    answer(s, ofType('paragraf').slice(0, 16), true);
    answer(s, ofType('ceviri').slice(0, 3), false);
    expect(gain(content, s, 'ceviri')).toBeGreaterThan(gain(content, s, 'paragraf'));
  });
  it('brings mistakes back only from the next day, and says so when nothing is left', () => {
    const s = fresh();
    answer(s, content.questions.map((q) => q.id), true);
    answer(s, ['d1-1', 'd1-7'], false);
    for (const w of content.words) s.cards[w.id] = { id: w.id, box: 2, due: '2027-06-01' };
    expect(makePlan(content, s, 20, T).steps).toEqual([]);
    expect(mistakes(content, s, '2026-12-26')).toHaveLength(2);
    expect(makePlan(content, s, 20, '2026-12-26').steps).toHaveLength(2);
  });
});

describe('content', () => {
  it('has the shape of the real exam', () => {
    for (const [t, x] of Object.entries(TYPES)) expect(ofType(t as QType)).toHaveLength(x.exam);
    expect(content.questions).toHaveLength(80);
  });
  it('explains every option and spreads the right answers', () => {
    for (const q of content.questions) expect(q.note || q.opts.every((o) => o.n)).toBeTruthy();
    for (let i = 0; i < 5; i++) expect(content.questions.filter((q) => q.a === i).length).toBeGreaterThan(11);
  });
  it('does not give the answer away by length', () => {
    const free = content.questions.filter((q) => !q.sentences);
    const longest = free.filter((q) => q.opts.every((o, i) => i === q.a || o.t.length < q.opts[q.a].t.length)).length;
    expect(longest / free.length).toBeLessThan(0.3);
  });
  it('sorts every word into a type that can be chosen', () => {
    const kinds = new Set(content.words.map((w) => w.kind));
    expect([...kinds].sort()).toEqual(['bağlaç', 'edat', 'fiil', 'isim', 'kalıp', 'phrasal verb', 'sıfat', 'zarf'].sort());
    expect(content.words.every((w) => w.ex[1] && w.meaning)).toBe(true);
  });
  it('names a source and licence for every file', () => expect(content.sources.every((s) => s.source && s.licence)).toBe(true));
});

describe('backup', () => {
  it('survives a round trip', async () => {
    await openStore();
    await save('cards', { 'w:foster': { id: 'w:foster', box: 1, due: T } });
    await save('answers', { 'd1-3': { id: 'd1-3', pick: 2, ok: true, day: T, tries: 1 } });
    await save('dialogs', { 'd:cafe-05': T });
    await save('flags', { 'd1-3': true });
    const back = parseBackup(exportBackup());
    expect(back).toEqual({ ...state, session: null });
  });
  it('drops anything unexpected and refuses foreign files', () => {
    const bad = parseBackup('{"app":"mpeng","v":1,"cards":{"__proto__":{"box":1,"due":"2026-01-01"},"w:a":{"box":99,"due":"2026-01-01"},"w:b":{"box":1,"due":"<img>"}},"flags":{"<script>":true},"settings":{"examDay":"x","minutes":5000}}');
    expect(bad).toEqual(fresh());
    for (const t of ['[]', '{}', '{"app":"gundelik-ingilizce","v":1}', 'x']) expect(() => parseBackup(t)).toThrow();
  });
});
