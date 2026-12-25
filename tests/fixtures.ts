import { loadContent } from '../src/content';
import type { ContentBundle, Dialog, Reading, Word } from '../src/content/types';

/** Shipped content plus a small advanced topic, for screen tests. */
export function advancedContent(): ContentBundle {
  const base = loadContent();
  const podcast: Dialog = {
    id: 'fixture-p1', kind: 'podcast', placeId: 'fixture', titleTr: 'Maaş pazarlığı', level: 'C1',
    speakers: { A: 'Amy', B: 'Ben' },
    lines: Array.from({ length: 30 }, (_, i) => ({
      speaker: i % 2 ? 'B' : 'A',
      en: i === 0 ? 'Welcome back, and [[in-a-sec|in a sec]] we start.' : `Line number ${i + 1}.`,
      tr: `Satır ${i + 1}.`,
    })),
    questions: [
      { promptTr: 'Konu ne?', options: ['Maaş', 'Tatil'], answerIndex: 0 },
      { promptTr: 'Kaç kişi konuşuyor?', options: ['Bir', 'İki'], answerIndex: 1 },
    ],
  };
  const reading: Reading = {
    id: 'fixture-r1', placeId: 'fixture', level: 'B2', titleTr: 'Dedektif', titleEn: 'The Detective',
    source: { kind: 'adapted', author: 'Arthur Conan Doyle', year: '1891', note: 'Kamu malı eserden uyarlama' },
    names: ['Holmes'],
    paragraphs: ['Holmes was a detective.', 'The detective runs.'],
    questions: [
      { promptTr: 'Holmes kim?', options: ['Dedektif', 'Doktor'], answerIndex: 0 },
      { promptTr: 'Ne yapıyor?', options: ['Uyuyor', 'Koşuyor'], answerIndex: 1 },
    ],
  };
  const words: Word[] = [
    { lemma: 'detective', pos: 'isim', forms: ['detectives'], everyday: 'dedektif', formal: 'soruşturmacı', technical: 'Hukuk: polis müfettişi', example: { en: 'She hired a detective.', tr: 'Bir dedektif tuttu.' } },
    { lemma: 'run', pos: 'fiil', forms: ['runs', 'ran'], everyday: 'koşmak', formal: 'yönetmek', technical: null, example: null },
  ];
  return {
    ...base,
    places: [...base.places, { id: 'fixture', titleTr: 'Deneme konusu', icon: '🧪', order: 99, group: 'advanced' }],
    dialogs: [...base.dialogs, podcast],
    readings: [reading],
    words,
    examWords: [],
  };
}
