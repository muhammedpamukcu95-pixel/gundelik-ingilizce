export type Level = 'A2' | 'B1' | 'B2';
export type PhraseKind = 'idiom' | 'slang' | 'phrasal_verb' | 'pattern';

export interface Place { id: string; titleTr: string; icon: string; order: number }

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

export interface ContentBundle {
  places: Place[];
  phrases: Phrase[];
  dialogs: Dialog[];
  practice: PracticeSentence[];
}

export const KIND_TR: Record<PhraseKind, string> = {
  idiom: 'Deyim',
  slang: 'Argo',
  phrasal_verb: 'Phrasal verb',
  pattern: 'Kalıp',
};
