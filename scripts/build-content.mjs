// Turns content/src/<placeId>.txt into content/phrases/<placeId>.json and content/dialogs/<placeId>.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseContentText, parseExamWords, parseReadingsText, parseWordsText } from './content-format.mjs';

const root = new URL('../content/', import.meta.url);
for (const f of readdirSync(new URL('src/', root)).filter((f) => f.endsWith('.txt') && !['words.txt', 'exam-words.txt'].includes(f)).sort()) {
  const placeId = f.replace(/\.txt$/, '');
  const { phrases, dialogs } = parseContentText(readFileSync(new URL(`src/${f}`, root), 'utf8'), placeId);
  writeFileSync(new URL(`phrases/${placeId}.json`, root), JSON.stringify(phrases, null, 2) + '\n');
  writeFileSync(new URL(`dialogs/${placeId}.json`, root), JSON.stringify(dialogs, null, 2) + '\n');
  console.log(`${placeId}: ${dialogs.length} dialogs, ${phrases.length} phrases`);
}

const rsrc = new URL('src/readings/', root);
mkdirSync(new URL('readings/', root), { recursive: true });
if (existsSync(rsrc)) {
  for (const f of readdirSync(rsrc).filter((f) => f.endsWith('.txt')).sort()) {
    const placeId = f.replace(/\.txt$/, '');
    const readings = parseReadingsText(readFileSync(new URL(f, rsrc), 'utf8'), placeId);
    writeFileSync(new URL(`readings/${placeId}.json`, root), JSON.stringify(readings, null, 2) + '\n');
    console.log(`${placeId}: ${readings.length} readings`);
  }
}
const wsrc = new URL('src/words.txt', root);
const words = existsSync(wsrc) ? parseWordsText(readFileSync(wsrc, 'utf8')) : [];
writeFileSync(new URL('words.json', root), JSON.stringify(words, null, 2) + '\n');
console.log(`words: ${words.length}`);

const read = (f) => readFileSync(new URL(`src/${f}`, root), 'utf8');
const examWords = parseExamWords(read('exam-words.txt'), JSON.parse(read('exam-evidence.json')));
writeFileSync(new URL('exam-words.json', root), JSON.stringify(examWords) + '\n');
console.log(`exam words: ${examWords.length}`);
