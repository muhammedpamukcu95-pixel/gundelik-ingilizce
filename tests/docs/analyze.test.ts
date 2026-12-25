import { describe, expect, it } from 'vitest';
import { analyze, textToPages } from '../../src/docs/analyze';
import { addDocument } from '../../src/docs/add';
import { openStore } from '../../src/storage/db';
import { loadContent } from '../../src/content';

const of = (t: string) => analyze(textToPages(t));

const BANK = Array.from({ length: 6 }, (_, i) => `${i + 1}. The boat number ${i + 1} is ---- than the old one.\nA) faster ${i}\nB) blue ${i}\nC) under ${i}\nD) sings ${i}\nE) nobody ${i}`).join('\n\n') + '\n\nCevap Anahtarı\n1. A 2. B 3. C\n4. D 5. E 6. A';
const LIST = 'YDS Kelimeleri\nzestful : hayat dolu\nbrisk : canlı, hızlı\nto quibble : önemsiz şeyleri tartışmak\n4) gloomy = kasvetli\nstumble upon - tesadüfen bulmak\nlofty : yüce, yüksek';
const TEXT = `The Quiet Harbour

Every morning the fishermen of the small town went down to the harbour before the sun was up. They talked about the weather and the price of fish, and they drank strong tea from little glasses.

In the winter the boats stayed at home, and the men repaired their nets in the warm rooms behind the market. That was the time when the best stories were told, and the children of the town learned them by heart.`;

describe('analyze', () => {
  it('recognises a question bank and its short answer key', () => {
    const a = of(BANK);
    expect(a.kind).toBe('questions');
    if (a.kind !== 'questions') return;
    expect(a.exams[0].questions.map((q) => q.answer).join('')).toBe('ABCDEA');
    expect(a.exams[0].questions[5].options[4]).toBe('nobody 5');
  });
  it('recognises a word list with different separators', () => {
    const a = of(LIST);
    expect(a).toEqual({ kind: 'words', words: [
      { text: 'zestful', meaningTr: 'hayat dolu', synonyms: [] }, { text: 'brisk', meaningTr: 'canlı, hızlı', synonyms: [] }, { text: 'to quibble', meaningTr: 'önemsiz şeyleri tartışmak', synonyms: [] },
      { text: 'gloomy', meaningTr: 'kasvetli', synonyms: [] }, { text: 'stumble upon', meaningTr: 'tesadüfen bulmak', synonyms: [] }, { text: 'lofty', meaningTr: 'yüce, yüksek', synonyms: [] },
    ] });
  });
  it('recognises a word table with a pronunciation column', () => {
    const row = (n: number, ...c: string[]) => c.map((s, i) => ({ s, x: 40 + i * 120, y: 100 + n * 20, w: s.length * 5, h: 10 }));
    const items = [['1', 'Brisk', 'Brisk', 'Canlı'], ['2', 'Gloomy', 'Glumi', 'Kasvetli'], ['3', 'Lofty', 'Lofti', 'Yüce'], ['4', 'Stern', 'Störn', 'Sert, Katı'], ['5', 'Tidy', 'Taydi', 'Düzenli']].flatMap((r, n) => row(n, ...r));
    const a = analyze([{ w: 600, h: 800, items }]);
    expect(a.kind === 'words' && a.words[3]).toEqual({ text: 'stern', meaningTr: 'Sert, Katı', synonyms: [] });
  });
  it('recognises a table whose last column holds English synonyms', () => {
    const X = [37, 76, 112, 211, 388];
    const data = [['1', '', 'brisk', 'canlı, hızlı', 'quick, lively'], ['2', '1', 'gloomy', 'kasvetli', 'dark, sad'], ['3', '', 'tidy up', 'düzenlemek, toplamak', 'clean up'],
      ['4', '', 'as if', '-mış gibi', 'as though'], ['5', '2', 'in case', '-ir diye', ''], ['6', '', 'cling to', '-e tutunmak, yapışmak', 'hold on to']];
    const items = data.flatMap((r, n) => r.map((s, i) => ({ s, x: X[i], y: 100 + n * 13, w: s.length * 4, h: 9 })).filter((i) => i.s));
    items.push({ s: 'ornek.com', x: 70, y: 40, w: 50, h: 9 }, { s: 've düzeltmek', x: 211, y: 100 + 2 * 13 + 6, w: 40, h: 9 });
    const a = analyze([{ w: 595, h: 842, items }]);
    expect(a.kind).toBe('words');
    if (a.kind !== 'words') return;
    expect(a.words).toHaveLength(6);
    expect(a.words[0]).toEqual({ text: 'brisk', meaningTr: 'canlı, hızlı', synonyms: ['quick', 'lively'] });
    expect(a.words[2].meaningTr).toBe('düzenlemek, toplamak ve düzeltmek');
    expect(a.words[5].meaningTr).toBe('-e tutunmak, yapışmak');
    expect(a.words[4]).toEqual({ text: 'in case', meaningTr: '-ir diye', synonyms: [] });
  });
  it('recognises a reading text with its title and paragraphs', () => {
    const a = of(TEXT);
    expect(a.kind).toBe('reading');
    if (a.kind !== 'reading') return;
    expect(a.title).toBe('The Quiet Harbour');
    expect(a.paragraphs).toHaveLength(2);
  });
  it('says so when there is nothing to use', () => {
    expect(of('Alışveriş listesi\n1. Süt\n2. Ekmek').kind).toBe('unknown');
    expect(of('Dün akşam eve geç geldim ve hemen uyudum. '.repeat(20)).kind).toBe('unknown');
    expect(analyze([{ w: 1, h: 1, items: [] }, { w: 1, h: 1, items: [] }]).kind).toBe('scan');
  });
});

describe('addDocument', () => {
  const words = loadContent().examWords;
  const add = async (text: string) => {
    const store = await openStore(`docs-${Math.random()}`);
    return { store, r: await addDocument(store, words, { name: 'deneme.txt', file: null, text }, () => {}) };
  };
  it('sends each kind to its own section', async () => {
    const q = await add(BANK);
    expect(q.r).toMatchObject({ ok: true, to: { name: 'yds' }, text: 'Sorular bölümüne eklendi: 6 soru, 6 cevap eşleşti.' });
    expect((await q.store.getExams())[0].questions[0].areas).toEqual([]);
    const w = await add(LIST + '\naccurately : doğru biçimde');
    expect(w.r.text).toBe('Kelimeler bölümüne eklendi: 6 yeni kart. 1 kelime zaten vardı. Hepsi "deneme" listesinde.');
    expect((await w.store.getMyWords()).map((x) => x.text)).toContain('lofty');
    const [l] = await w.store.getWordLists();
    expect(l.name).toBe('deneme');
    expect(l.ids).toHaveLength(7);
    expect(l.ids).toContain('accurately');
    expect((await w.store.getMyWords()).map((x) => x.id)).toContain('lofty');
    const t = await add(TEXT);
    expect(t.r.text).toBe('Okuma bölümüne eklendi: The Quiet Harbour');
    expect((await t.store.getMyReadings())[0]).toMatchObject({ level: null, titleEn: 'The Quiet Harbour' });
  });
  it('stores nothing for an unusable text', async () => {
    const { store, r } = await add('Merhaba');
    expect(r.ok).toBe(false);
    expect([...(await store.getExams()), ...(await store.getMyWords()), ...(await store.getMyReadings())]).toEqual([]);
  });
});
