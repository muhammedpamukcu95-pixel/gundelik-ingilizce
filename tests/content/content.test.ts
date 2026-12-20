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
