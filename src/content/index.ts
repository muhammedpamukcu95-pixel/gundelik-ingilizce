import type { ContentBundle, Dialog, ExamWord, Phrase, Place, PracticeSentence, Reading, Word } from './types';

const placesFile = import.meta.glob<Place[]>('/content/places.json', { eager: true, import: 'default' });
const phraseFiles = import.meta.glob<Phrase[]>('/content/phrases/*.json', { eager: true, import: 'default' });
const dialogFiles = import.meta.glob<Dialog[]>('/content/dialogs/*.json', { eager: true, import: 'default' });
const readingFiles = import.meta.glob<Reading[]>('/content/readings/*.json', { eager: true, import: 'default' });
const wordsFile = import.meta.glob<Word[]>('/content/words.json', { eager: true, import: 'default' });
const examWordsFile = import.meta.glob<ExamWord[]>('/content/exam-words.json', { eager: true, import: 'default' });
const practiceFile = import.meta.glob<PracticeSentence[]>('/content/practice.json', { eager: true, import: 'default' });

let cached: ContentBundle | null = null;

export function loadContent(): ContentBundle {
  if (cached) return cached;
  const places = [...(Object.values(placesFile)[0] ?? [])].sort((a, b) => a.order - b.order);
  const order = new Map(places.map((p, i) => [p.id, i]));
  const dialogs = Object.values(dialogFiles)
    .flat()
    .sort((a, b) => (order.get(a.placeId)! - order.get(b.placeId)!) || a.id.localeCompare(b.id));
  cached = {
    places,
    phrases: Object.values(phraseFiles).flat(),
    dialogs,
    practice: Object.values(practiceFile)[0] ?? [],
    readings: Object.values(readingFiles).flat().sort((a, b) => (order.get(a.placeId)! - order.get(b.placeId)!) || a.id.localeCompare(b.id)),
    words: Object.values(wordsFile)[0] ?? [],
    examWords: Object.values(examWordsFile)[0] ?? [],
  };
  return cached;
}
