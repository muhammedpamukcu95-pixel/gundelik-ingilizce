import { openDB, type IDBPDatabase } from 'idb';
import type { Card } from './tekrar';
import type { Step } from './plan';

export interface Answer { id: string; pick: number; ok: boolean; day: string; tries: number }
export interface Session { steps: Step[]; at: number; good: number; title: string; back: string }
export interface Settings { examDay: string; minutes: number; translate: boolean }
export interface State {
  cards: Record<string, Card>; answers: Record<string, Answer>; flags: Record<string, true>;
  dialogs: Record<string, string>; settings: Settings; session: Session | null;
}

const KEYS = ['cards', 'answers', 'flags', 'dialogs', 'settings', 'session'] as const;
export const fresh = (): State => ({ cards: {}, answers: {}, flags: {}, dialogs: {}, settings: { examDay: '2027-03-28', minutes: 20, translate: true }, session: null });

let db: IDBPDatabase | null = null;
export let state: State = fresh();
const listeners = new Set<() => void>();
export const onChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export async function openStore(): Promise<void> {
  try {
    db = await openDB('mpeng', 1, { upgrade: (d) => { d.createObjectStore('kv'); } });
    const s = fresh() as unknown as Record<string, unknown>;
    for (const k of KEYS) { const v = await db.get('kv', k); if (v !== undefined) s[k] = v; }
    state = s as unknown as State;
    void navigator.storage?.persist?.();
  } catch { db = null; } // private browsing: the app still works, but nothing is kept
}
export const isKept = () => db !== null;

/** Changes one part of the state, tells the screens and writes it down. */
export async function save<K extends keyof State>(key: K, value: State[K]): Promise<void> {
  state = { ...state, [key]: value };
  listeners.forEach((f) => f());
  await db?.put('kv', value, key);
}

export const exportBackup = () => JSON.stringify({ app: 'mpeng', v: 1, ...state, session: null });

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const ID = /^[a-z]+\d*[:-][a-z0-9-]{1,60}$/;

/** Rebuilds a state from an untrusted file, copying only fields of the expected shape. */
export function parseBackup(text: string): State {
  if (text.length > 5_000_000) throw new Error('çok büyük');
  const raw: unknown = JSON.parse(text);
  if (!isObj(raw) || raw.app !== 'mpeng' || raw.v !== 1) throw new Error('MPenG yedeği değil');
  const out = fresh();
  const each = (x: unknown, f: (id: string, v: Record<string, unknown>) => void) => { if (isObj(x)) for (const [id, v] of Object.entries(x)) if (ID.test(id)) f(id, isObj(v) ? v : { v }); };
  each(raw.cards, (id, v) => { if (Number.isInteger(v.box) && (v.box as number) >= 0 && (v.box as number) <= 4 && DAY.test(String(v.due))) out.cards[id] = { id, box: v.box as number, due: String(v.due) }; });
  each(raw.answers, (id, v) => { if (Number.isInteger(v.pick) && (v.pick as number) >= 0 && (v.pick as number) <= 4 && typeof v.ok === 'boolean' && DAY.test(String(v.day))) out.answers[id] = { id, pick: v.pick as number, ok: v.ok, day: String(v.day), tries: Number.isInteger(v.tries) ? (v.tries as number) : 1 }; });
  each(raw.flags, (id) => { out.flags[id] = true; });
  each(raw.dialogs, (id, v) => { if (DAY.test(String(v.v))) out.dialogs[id] = String(v.v); });
  if (isObj(raw.settings)) {
    const s = raw.settings;
    if (DAY.test(String(s.examDay))) out.settings.examDay = String(s.examDay);
    if ([10, 20, 40].includes(s.minutes as number)) out.settings.minutes = s.minutes as number;
    if (typeof s.translate === 'boolean') out.settings.translate = s.translate;
  }
  return out;
}
export async function restore(next: State): Promise<void> { for (const k of KEYS) await save(k, next[k]); }
