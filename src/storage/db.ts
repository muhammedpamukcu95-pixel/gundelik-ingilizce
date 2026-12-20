import { openDB, type IDBPDatabase } from 'idb';
import type { Accent } from '../speech/tts';
import type { ModelSize } from '../speech/stt';
import type { PhraseCard } from '../progress/srs';
import { EMPTY_STREAK, type Streak } from '../progress/streak';

export type StepName = 'read' | 'listen' | 'complete' | 'roleplay';
export const STEPS: StepName[] = ['read', 'listen', 'complete', 'roleplay'];

export interface DialogProgress { dialogId: string; done: Record<StepName, boolean> }

export interface Settings {
  accent: Accent;
  rate: 0.75 | 1 | 1.25;
  showTr: boolean;
  sttModel: ModelSize;
  sttModelReady: ModelSize | null;
  installGuideDismissed: boolean;
  /** Voice chosen by the user for each speaker (voiceURI), or null for automatic. */
  voiceA: string | null;
  voiceB: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
  accent: 'en-US', rate: 1, showTr: false, sttModel: 'base', sttModelReady: null, installGuideDismissed: false, voiceA: null, voiceB: null,
};

export interface StoreData { progress: DialogProgress[]; cards: PhraseCard[]; streak: Streak; settings: Settings }

export interface Store {
  getProgress(id: string): Promise<DialogProgress>;
  allProgress(): Promise<DialogProgress[]>;
  markStep(id: string, step: StepName): Promise<void>;
  getCards(): Promise<PhraseCard[]>;
  putCard(c: PhraseCard): Promise<void>;
  getStreak(): Promise<Streak>;
  putStreak(s: Streak): Promise<void>;
  getSettings(): Promise<Settings>;
  putSettings(s: Settings): Promise<void>;
  /** Replaces everything in one transaction (all or nothing). */
  replaceAll(data: StoreData): Promise<void>;
}

const emptyProgress = (dialogId: string): DialogProgress => ({
  dialogId, done: { read: false, listen: false, complete: false, roleplay: false },
});

export async function openStore(dbName = 'gundelik-ingilizce'): Promise<Store> {
  const db: IDBPDatabase = await openDB(dbName, 1, {
    upgrade(d) {
      d.createObjectStore('progress', { keyPath: 'dialogId' });
      d.createObjectStore('cards', { keyPath: 'phraseId' });
      d.createObjectStore('meta');
    },
  });
  return {
    async getProgress(id) {
      const p = await db.get('progress', id);
      return p ? { dialogId: id, done: { ...emptyProgress(id).done, ...p.done } } : emptyProgress(id);
    },
    allProgress: () => db.getAll('progress'),
    async markStep(id, step) {
      const tx = db.transaction('progress', 'readwrite');
      const p: DialogProgress = (await tx.store.get(id)) ?? emptyProgress(id);
      p.done[step] = true;
      await tx.store.put(p);
      await tx.done;
    },
    getCards: () => db.getAll('cards'),
    putCard: async (c) => { await db.put('cards', c); },
    getStreak: async () => ({ ...EMPTY_STREAK, ...((await db.get('meta', 'streak')) ?? {}) }),
    putStreak: async (s) => { await db.put('meta', s, 'streak'); },
    getSettings: async () => ({ ...DEFAULT_SETTINGS, ...((await db.get('meta', 'settings')) ?? {}) }),
    putSettings: async (s) => { await db.put('meta', s, 'settings'); },
    async replaceAll(data) {
      const tx = db.transaction(['progress', 'cards', 'meta'], 'readwrite');
      const progress = tx.objectStore('progress');
      const cards = tx.objectStore('cards');
      const meta = tx.objectStore('meta');
      await Promise.all([progress.clear(), cards.clear(), meta.clear()]);
      for (const p of data.progress) await progress.put(p);
      for (const c of data.cards) await cards.put(c);
      await meta.put(data.streak, 'streak');
      await meta.put(data.settings, 'settings');
      await tx.done;
    },
  };
}
