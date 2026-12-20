// Turns content/src/<placeId>.txt into content/phrases/<placeId>.json and content/dialogs/<placeId>.json.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseContentText } from './content-format.mjs';

const root = new URL('../content/', import.meta.url);
for (const f of readdirSync(new URL('src/', root)).filter((f) => f.endsWith('.txt')).sort()) {
  const placeId = f.replace(/\.txt$/, '');
  const { phrases, dialogs } = parseContentText(readFileSync(new URL(`src/${f}`, root), 'utf8'), placeId);
  writeFileSync(new URL(`phrases/${placeId}.json`, root), JSON.stringify(phrases, null, 2) + '\n');
  writeFileSync(new URL(`dialogs/${placeId}.json`, root), JSON.stringify(dialogs, null, 2) + '\n');
  console.log(`${placeId}: ${dialogs.length} dialogs, ${phrases.length} phrases`);
}
