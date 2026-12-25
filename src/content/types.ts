export type Level = 'A2' | 'B1' | 'B2' | 'C1';
export type PhraseKind = 'idiom' | 'slang' | 'phrasal_verb' | 'pattern';

export interface Place { id: string; titleTr: string; icon: string; order: number; group?: 'everyday' | 'advanced' }

export interface Phrase {
  id: string;
  text: string;
  kind: PhraseKind;
  meaningTr: string;
  noteTr: string;
  example: { en: string; tr: string };
  placeIds: string[];
}

/** `en` marks phrases inline: "Can I [[to-go|get it to go]]?" */
export interface Line { speaker: 'A' | 'B'; en: string; tr: string }

export interface Question { promptTr: string; options: string[]; answerIndex: number }

export interface Dialog {
  id: string;
  /** 'podcast' = long two-host episode (listen + questions only). Default 'dialog'. */
  kind?: 'dialog' | 'podcast';
  placeId: string;
  titleTr: string;
  level: Level;
  speakers: { A: string; B: string };
  lines: Line[];
  questions: Question[];
}

export interface PracticeSentence {
  id: string;
  placeId: string;
  en: string;
  tr: string;
  source: { tatoebaId: number; author: string; license: 'CC BY 2.0 FR' | 'CC0' };
}

export interface Reading {
  id: string;
  placeId: string;
  /** null for texts the user added. */
  level: Level | null;
  titleTr: string;
  titleEn: string;
  source: { kind: 'adapted' | 'original' | 'mine'; author: string; year: string; note: string };
  /** Proper names in the text (shown as "özel isim"). */
  names: string[];
  paragraphs: string[];
  questions: Question[];
}

export interface Word {
  lemma: string;
  /** Turkish part of speech: isim, fiil, sıfat, zarf, … */
  pos: string;
  forms: string[];
  everyday: string;
  formal: string | null;
  /** "Alan: anlam", e.g. "Bilişim: çalıştırmak" */
  technical: string | null;
  example: { en: string; tr: string } | null;
}

export interface ExamWord {
  id: string;
  text: string;
  kind: 'isim' | 'fiil' | 'sıfat' | 'zarf' | 'phrasal verb' | 'kalıp' | 'bağlaç' | null;
  meaningTr: string;
  synonyms: string[];
  example: { en: string; tr: string } | null;
  /** How often it was the correct answer / an option / in the texts of the exams we counted. */
  answered: number;
  offered: number;
  inTexts: number;
  source: 'mpeng' | 'mine';
}

export interface ContentBundle {
  places: Place[];
  phrases: Phrase[];
  dialogs: Dialog[];
  practice: PracticeSentence[];
  readings: Reading[];
  words: Word[];
  /** YDS words, most useful first. */
  examWords: ExamWord[];
}

export const KIND_TR: Record<PhraseKind, string> = {
  idiom: 'Deyim',
  slang: 'Argo',
  phrasal_verb: 'Phrasal verb',
  pattern: 'Kalıp',
};
