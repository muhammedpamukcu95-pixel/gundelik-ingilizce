import { DEFAULT_SETTINGS, type Store, type StoreData } from './db';

const APP = 'gundelik-ingilizce';
const VERSION = 1;

export async function exportBackup(store: Store): Promise<string> {
  const [progress, cards, streak, settings, answers] = await Promise.all([
    store.allProgress(), store.getCards(), store.getStreak(), store.getSettings(), store.getAnswers(),
  ]);
  // Whether the speech model is downloaded belongs to this phone, not to the backup.
  const { sttModelReady: _ignored, ...portable } = settings;
  return JSON.stringify({ app: APP, version: VERSION, exportedAt: new Date().toISOString(), progress, cards, streak, settings: portable, answers });
}

export type ImportResult = { ok: true } | { ok: false; reason: 'invalid' | 'wrong_app' | 'newer_version' };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

function shapeOk(d: Record<string, unknown>): boolean {
  return (
    Array.isArray(d.progress) && d.progress.every((p) => isObj(p) && typeof p.dialogId === 'string' && isObj(p.done)) &&
    Array.isArray(d.cards) && d.cards.every((c) => isObj(c) && typeof c.phraseId === 'string' && typeof c.due === 'string' && [1, 2, 3, 4, 5].includes(c.box as number)) &&
    isObj(d.streak) && typeof d.streak.current === 'number' && typeof d.streak.best === 'number' &&
    isObj(d.settings) &&
    (d.answers === undefined || (Array.isArray(d.answers) && d.answers.every((a) => isObj(a) && typeof a.id === 'string' && typeof a.correct === 'boolean')))
  );
}

/** Replaces all progress with the backup. On any problem nothing is changed. */
export async function importBackup(store: Store, json: string): Promise<ImportResult> {
  let d: unknown;
  try { d = JSON.parse(json); } catch { return { ok: false, reason: 'invalid' }; }
  if (!isObj(d)) return { ok: false, reason: 'invalid' };
  if (d.app !== APP) return { ok: false, reason: 'wrong_app' };
  if (typeof d.version !== 'number' || d.version > VERSION) return { ok: false, reason: 'newer_version' };
  if (!shapeOk(d)) return { ok: false, reason: 'invalid' };
  const data: StoreData = {
    progress: d.progress as StoreData['progress'],
    cards: d.cards as StoreData['cards'],
    streak: { current: 0, best: 0, lastDay: null, ...(d.streak as object) },
    answers: d.answers as StoreData['answers'],
    settings: { ...DEFAULT_SETTINGS, ...(d.settings as object), sttModelReady: (await store.getSettings()).sttModelReady },
  };
  try {
    await store.replaceAll(data);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true };
}
