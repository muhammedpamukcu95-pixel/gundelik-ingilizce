import type { ExamKind, ParsedExam } from './pdf/parse';

export type YdsType = 'vocab' | 'grammar' | 'cloze' | 'completion' | 'translation' | 'reading' | 'dialogue' | 'restatement' | 'paragraph' | 'irrelevant';

export const TYPE_TR: Record<YdsType, string> = {
  vocab: 'Kelime', grammar: 'Dil bilgisi', cloze: 'Cloze test', completion: 'Cümle tamamlama', translation: 'Çeviri',
  reading: 'Paragraf', dialogue: 'Diyalog', restatement: 'Yakın anlam', paragraph: 'Paragraf tamamlama', irrelevant: 'Bütünlüğü bozan cümle',
};

/** Last question number of each section, in booklet order. */
const SECTIONS: Record<Exclude<ExamKind, 'list'>, [number, YdsType][]> = {
  yds: [[6, 'vocab'], [16, 'grammar'], [26, 'cloze'], [36, 'completion'], [42, 'translation'], [62, 'reading'], [67, 'dialogue'], [71, 'restatement'], [75, 'paragraph'], [80, 'irrelevant']],
  yokdil: [[6, 'vocab'], [20, 'grammar'], [30, 'cloze'], [41, 'completion'], [53, 'translation'], [59, 'paragraph'], [65, 'irrelevant'], [80, 'reading']],
};

/** Lists of any other length are word-question collections. */
export function typeOf(kind: ExamKind, no: number): YdsType {
  if (kind === 'list') return 'vocab';
  return SECTIONS[kind].find(([last]) => no <= last)?.[1] ?? 'reading';
}

export interface StoredExam extends ParsedExam { id: string; fileId: string; fileName: string; addedAt: string; format?: number }

export interface StoredAnswer {
  /** `${examId}:${no}` */
  id: string;
  type: YdsType;
  choice: string;
  correct: boolean;
  day: string;
  /** Right answers in a row; a mistake leaves the list after two. */
  streak: number;
  /** Was it ever answered wrong? */
  missed: boolean;
}
