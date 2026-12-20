import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/content';
import { validateContent } from '../../src/content/validate';

describe('shipped content', () => {
  it('is valid', () => {
    expect(validateContent(loadContent())).toEqual([]);
  });
  it('has the ten places in order', () => {
    expect(loadContent().places.map((p) => p.id)).toEqual(
      ['cafe', 'directions', 'transit', 'work', 'airport', 'travel', 'shopping', 'phone', 'health', 'social'],
    );
  });
});

import { readFileSync, readdirSync } from 'node:fs';
// @ts-expect-error plain JS module
import { parseContentText } from '../../scripts/content-format.mjs';

describe('content sources', () => {
  const files = readdirSync('content/src').filter((f) => f.endsWith('.txt'));
  it('exist for every place', () => {
    expect(files.map((f) => f.replace('.txt', '')).sort()).toEqual(loadContent().places.map((p) => p.id).sort());
  });
  it.each(files)('%s matches the generated JSON (run npm run content)', (f) => {
    const id = f.replace('.txt', '');
    const parsed = parseContentText(readFileSync(`content/src/${f}`, 'utf8'), id);
    expect(JSON.parse(readFileSync(`content/phrases/${id}.json`, 'utf8'))).toEqual(parsed.phrases);
    expect(JSON.parse(readFileSync(`content/dialogs/${id}.json`, 'utf8'))).toEqual(parsed.dialogs);
  });
});

describe('content size', () => {
  it('has about ten dialogs per place', () => {
    const c = loadContent();
    for (const p of c.places) expect(c.dialogs.filter((d) => d.placeId === p.id).length, p.id).toBeGreaterThanOrEqual(10);
  });
});
