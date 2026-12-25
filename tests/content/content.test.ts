import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/content';
import { validateContent } from '../../src/content/validate';

describe('shipped content', () => {
  it('is valid', () => {
    expect(validateContent(loadContent())).toEqual([]);
  });
  it('has the ten places in order', () => {
    expect(loadContent().places.filter((p) => p.group !== 'advanced').map((p) => p.id)).toEqual(
      ['cafe', 'directions', 'transit', 'work', 'airport', 'travel', 'shopping', 'phone', 'health', 'social'],
    );
  });
});

import { readFileSync, readdirSync } from 'node:fs';
// @ts-expect-error plain JS module
import { parseContentText, parseReadingsText, parseWordsText } from '../../scripts/content-format.mjs';

describe('content sources', () => {
  const files = readdirSync('content/src').filter((f) => f.endsWith('.txt') && !['words.txt', 'exam-words.txt'].includes(f));
  it('exist for every place', () => {
    expect(files.map((f) => f.replace('.txt', '')).sort()).toEqual(loadContent().places.map((p) => p.id).sort());
  });
  it('readings and words match the generated JSON', () => {
    const rdir = 'content/src/readings';
    for (const f of readdirSync(rdir).filter((x) => x.endsWith('.txt'))) {
      const id = f.replace('.txt', '');
      expect(JSON.parse(readFileSync(`content/readings/${id}.json`, 'utf8'))).toEqual(parseReadingsText(readFileSync(`${rdir}/${f}`, 'utf8'), id));
    }
    expect(JSON.parse(readFileSync('content/words.json', 'utf8'))).toEqual(parseWordsText(readFileSync('content/src/words.txt', 'utf8')));
  });
  it.each(files)('%s matches the generated JSON (run npm run content)', (f) => {
    const id = f.replace('.txt', '');
    const parsed = parseContentText(readFileSync(`content/src/${f}`, 'utf8'), id);
    expect(JSON.parse(readFileSync(`content/phrases/${id}.json`, 'utf8'))).toEqual(parsed.phrases);
    expect(JSON.parse(readFileSync(`content/dialogs/${id}.json`, 'utf8'))).toEqual(parsed.dialogs);
  });
});

describe('content size', () => {
  it('has ten dialogs per everyday place', () => {
    const c = loadContent();
    for (const p of c.places.filter((x) => x.group !== 'advanced')) expect(c.dialogs.filter((d) => d.placeId === p.id).length, p.id).toBeGreaterThanOrEqual(10);
  });
  it('has 11 dialogs, 4 podcasts and 4 readings per advanced topic', () => {
    const c = loadContent();
    for (const p of c.places.filter((x) => x.group === 'advanced')) {
      expect(c.dialogs.filter((d) => d.placeId === p.id && d.kind !== 'podcast').length, p.id).toBe(11);
      expect(c.dialogs.filter((d) => d.placeId === p.id && d.kind === 'podcast').length, p.id).toBe(4);
      expect(c.readings.filter((r) => r.placeId === p.id).length, p.id).toBe(4);
    }
  });
});
