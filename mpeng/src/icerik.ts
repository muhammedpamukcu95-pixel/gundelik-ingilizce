import data from './icerik.json';

export interface Word { id: string; text: string; kind: string; meaning: string; syn: string; ant: string; col: string; ex: [string, string, string]; tr: string }
export interface Question { id: string; no: number; type: QType; stem: string; opts: { t: string; n: string }[]; a: number; p?: number; sentences?: string[]; note?: string }
export interface Pattern { id: string; topic: string; frame: string; use: string; slots: { en: string; tr: string }[] }
export interface Dialog { id: string; topic: string; level: string; title: string; other: string; lines: { me: boolean; en: string; tr: string }[] }
export interface Content { words: Word[]; passages: string[]; questions: Question[]; patterns: Pattern[]; dialogs: Dialog[]; sources: { file: string; source: string; licence: string }[] }

/** The ten question types in exam order: how many the exam asks, and minutes one usually takes. */
export const TYPES = {
  kelime: { name: 'Kelime', one: 'kelime sorusu', exam: 6, min: 0.75 },
  dilbilgisi: { name: 'Dil bilgisi', one: 'dil bilgisi sorusu', exam: 10, min: 0.75 },
  cloze: { name: 'Boşluklu parça', one: 'boşluklu parça sorusu', exam: 10, min: 0.8 },
  tamamlama: { name: 'Cümle tamamlama', one: 'cümle tamamlama', exam: 10, min: 1 },
  ceviri: { name: 'Çeviri', one: 'çeviri sorusu', exam: 6, min: 1.25 },
  paragraf: { name: 'Paragraf', one: 'paragraf sorusu', exam: 20, min: 2 },
  diyalog: { name: 'Diyalog tamamlama', one: 'diyalog tamamlama', exam: 5, min: 1 },
  yakin: { name: 'Yakın anlam', one: 'yakın anlam sorusu', exam: 4, min: 1.25 },
  parcatamamlama: { name: 'Parça tamamlama', one: 'parça tamamlama', exam: 4, min: 1.5 },
  butunluk: { name: 'Anlamı bozan cümle', one: 'anlamı bozan cümle', exam: 5, min: 1.5 },
} as const;
export type QType = keyof typeof TYPES;
export const TYPE_KEYS = Object.keys(TYPES) as QType[];

export const content = data as unknown as Content;
export const wordById = new Map(content.words.map((w) => [w.id, w]));
export const questionById = new Map(content.questions.map((q) => [q.id, q]));
