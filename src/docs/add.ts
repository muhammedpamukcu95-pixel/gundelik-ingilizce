import type { ExamWord, Reading } from '../content/types';
import { hash, readPages, toStored } from '../yds/pdf/read';
import type { Store } from '../storage/db';
import type { Route } from '../app/router';
import { analyze, textToPages, type Analysis } from './analyze';

export interface Added { name: string; ok: boolean; text: string; to: Route | null }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const nice = (file: string) => file.replace(/\.(pdf|txt)$/i, '').replace(/[_-]+/g, ' ').trim();

/** Puts the content where it belongs: questions, word cards or readings. Everything stays on this phone. */
export async function addDocument(store: Store, known: ExamWord[], doc: { name: string; file: Blob | null; text?: string }, onProgress: (s: string) => void): Promise<Added> {
  const pages = doc.file ? await readPages(doc.file, (d, t) => onProgress(`${nice(doc.name)}: ${d}/${t} sayfa`)) : textToPages(doc.text ?? '');
  const a = analyze(pages);
  return save(store, known, doc, a);
}

async function save(store: Store, known: ExamWord[], doc: { name: string; file: Blob | null }, a: Analysis): Promise<Added> {
  const name = nice(doc.name);
  switch (a.kind) {
    case 'questions': {
      const exams = toStored(a.exams, { name: doc.name, size: doc.file?.size ?? 0 }, new Date());
      if (!doc.file) for (const e of exams) for (const q of e.questions) { q.areas = []; q.passageAreas = []; }
      await store.putExams(exams, doc.file);
      const all = exams.flatMap((e) => e.questions);
      return { name, ok: true, to: { name: 'yds' }, text: `Sorular bölümüne eklendi: ${all.length} soru, ${all.filter((q) => q.answer).length} cevap eşleşti.` };
    }
    case 'words': {
      const have = new Set(known.map((w) => w.text.toLowerCase()));
      const fresh = a.words.filter((w) => !have.has(w.text));
      // The plain id is used when it is free, so a card that was studied before finds its progress again.
      const taken = new Set(known.map((w) => w.id));
      const idOf = (text: string) => (taken.has(slug(text)) ? `ben-${slug(text)}` : slug(text));
      await store.putMyWords(fresh.map((w): ExamWord => ({
        id: idOf(w.text), text: w.text, kind: null, meaningTr: w.meaningTr, synonyms: w.synonyms, example: null, answered: 0, offered: 0, inTexts: 0, source: 'mine',
      })));
      const old = a.words.length - fresh.length;
      // Every word of the document, new or not, can be studied together under the document's name.
      const byText = new Map(known.map((w) => [w.text.toLowerCase(), w.id]));
      await store.putWordList({ name, ids: a.words.map((w) => byText.get(w.text) ?? idOf(w.text)) });
      return { name, ok: true, to: { name: 'words' }, text: `Kelimeler bölümüne eklendi: ${fresh.length} yeni kart.${old ? ` ${old} kelime zaten vardı.` : ''} Hepsi "${name}" listesinde.` };
    }
    case 'reading': {
      const title = a.title || name || 'Metin';
      const r: Reading = {
        id: `ben-${hash(a.paragraphs.join(' '))}`, placeId: '', level: null, titleEn: title, titleTr: '', names: [], paragraphs: a.paragraphs, questions: [],
        source: { kind: 'mine', author: name, year: '', note: '' },
      };
      await store.putMyReading(r);
      return { name, ok: true, to: { name: 'reading', readingId: r.id }, text: `Okuma bölümüne eklendi: ${title}` };
    }
    case 'scan': return { name, ok: false, to: null, text: 'Bu belge yalnızca resimden oluşuyor, içindeki yazı okunamadı.' };
    case 'unknown': return { name, ok: false, to: null, text: 'Bu belgede soru, kelime listesi ya da İngilizce metin bulunamadı.' };
  }
}

export const problemText = (e: unknown): string =>
  (e as Error)?.name === 'NotPdfError' ? 'Bu dosya PDF değil.'
    : (e as Error)?.name === 'QuotaExceededError' ? 'Telefonda yer kalmadı. Eski belgeler duruyor, bu belge eklenmedi.'
      : 'Dosya okunamadı. Şifreli ya da bozuk olabilir.';
