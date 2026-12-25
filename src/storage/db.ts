import { openDB, type IDBPDatabase } from 'idb';
import type { Accent } from '../speech/tts';
import type { ModelSize } from '../speech/stt';
import type { PhraseCard } from '../progress/srs';
import type { ExamWord, Reading } from '../content/types';
import type { StoredAnswer, StoredExam } from '../yds/types';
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
  /** YDS date (YYYY-MM-DD). */
  examDate: string;
  targetScore: number;
  newWordsPerDay: number;
}

export const DEFAULT_SETTINGS: Settings = {
  accent: 'en-US', rate: 1, showTr: false, sttModel: 'base', sttModelReady: null, installGuideDismissed: false, voiceA: null, voiceB: null,
  examDate: '2027-03-28', targetScore: 90, newWordsPerDay: 20,
};

export interface StoreData { progress: DialogProgress[]; cards: PhraseCard[]; streak: Streak; settings: Settings; answers?: StoredAnswer[] }

export interface WordList { name: string; ids: string[] }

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
  /** Exams the user added from their own PDF files; they never leave the phone. */
  getExams(): Promise<StoredExam[]>;
  putExams(exams: StoredExam[], file: Blob | null): Promise<void>;
  deleteExam(id: string): Promise<void>;
  getFile(fileId: string): Promise<Blob | undefined>;
  /** Word cards and texts taken from the user's own documents. */
  getMyWords(): Promise<ExamWord[]>;
  putMyWords(words: ExamWord[]): Promise<void>;
  /** One list per word document: which cards it holds. */
  getWordLists(): Promise<WordList[]>;
  putWordList(l: WordList): Promise<void>;
  getMyReadings(): Promise<Reading[]>;
  putMyReading(r: Reading): Promise<void>;
  deleteMyReading(id: string): Promise<void>;
  getAnswers(): Promise<StoredAnswer[]>;
  putAnswer(a: StoredAnswer): Promise<void>;
  /** How many new words were started on the given day. */
  newWordsOn(day: string): Promise<number>;
  addNewWord(day: string): Promise<void>;
  /** Replaces everything in one transaction (all or nothing). */
  replaceAll(data: StoreData): Promise<void>;
}

const emptyProgress = (dialogId: string): DialogProgress => ({
  dialogId, done: { read: false, listen: false, complete: false, roleplay: false },
});

export async function openStore(dbName = 'gundelik-ingilizce'): Promise<Store> {
  const db: IDBPDatabase = await openDB(dbName, 3, {
    upgrade(d, from) {
      if (from < 1) {
        d.createObjectStore('progress', { keyPath: 'dialogId' });
        d.createObjectStore('cards', { keyPath: 'phraseId' });
        d.createObjectStore('meta');
      }
      if (from < 2) {
        d.createObjectStore('exams', { keyPath: 'id' });
        d.createObjectStore('files');
        d.createObjectStore('answers', { keyPath: 'id' });
      }
      if (from < 3) {
        d.createObjectStore('myWords', { keyPath: 'id' });
        d.createObjectStore('myReadings', { keyPath: 'id' });
      }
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
    getExams: () => db.getAll('exams'),
    async putExams(exams, file) {
      const tx = db.transaction(['exams', 'files'], 'readwrite');
      for (const e of exams) await tx.objectStore('exams').put(e);
      if (file && exams.length) await tx.objectStore('files').put(file, exams[0].fileId);
      await tx.done;
    },
    async deleteExam(id) {
      const all: StoredExam[] = await db.getAll('exams');
      const fileId = all.find((e) => e.id === id)?.fileId;
      await db.delete('exams', id);
      if (fileId && !all.some((e) => e.id !== id && e.fileId === fileId)) await db.delete('files', fileId);
    },
    getFile: (fileId) => db.get('files', fileId),
    getMyWords: () => db.getAll('myWords'),
    async putMyWords(words) {
      const tx = db.transaction('myWords', 'readwrite');
      for (const w of words) await tx.store.put(w);
      await tx.done;
    },
    getWordLists: async () => (await db.get('meta', 'wordLists')) ?? [],
    async putWordList(l) {
      const tx = db.transaction('meta', 'readwrite');
      const all: WordList[] = (await tx.store.get('wordLists')) ?? [];
      await tx.store.put([...all.filter((x) => x.name !== l.name), l], 'wordLists');
      await tx.done;
    },
    getMyReadings: () => db.getAll('myReadings'),
    putMyReading: async (r) => { await db.put('myReadings', r); },
    deleteMyReading: async (id) => { await db.delete('myReadings', id); },
    getAnswers: () => db.getAll('answers'),
    putAnswer: async (a) => { await db.put('answers', a); },
    newWordsOn: async (day) => {
      const w = await db.get('meta', 'newWords');
      return w?.day === day ? w.count : 0;
    },
    async addNewWord(day) {
      const tx = db.transaction('meta', 'readwrite');
      const w = await tx.store.get('newWords');
      await tx.store.put({ day, count: (w?.day === day ? w.count : 0) + 1 }, 'newWords');
      await tx.done;
    },
    async replaceAll(data) {
      const tx = db.transaction(['progress', 'cards', 'meta', 'answers'], 'readwrite');
      const progress = tx.objectStore('progress');
      const cards = tx.objectStore('cards');
      const meta = tx.objectStore('meta');
      await Promise.all([progress.clear(), cards.clear(), meta.clear()]);
      for (const p of data.progress) await progress.put(p);
      for (const c of data.cards) await cards.put(c);
      if (data.answers) {
        const answers = tx.objectStore('answers');
        await answers.clear();
        for (const a of data.answers) await answers.put(a);
      }
      await meta.put(data.streak, 'streak');
      await meta.put(data.settings, 'settings');
      await tx.done;
    },
  };
}
