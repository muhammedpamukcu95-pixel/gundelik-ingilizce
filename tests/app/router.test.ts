import { describe, expect, it } from 'vitest';
import { parseHash, toHash, type Route } from '../../src/app/router';

const routes: Route[] = [
  { name: 'home' },
  { name: 'place', placeId: 'cafe' },
  { name: 'dialog', dialogId: 'cafe-01', step: 'listen' },
  { name: 'review' }, { name: 'glossary' }, { name: 'settings' }, { name: 'about' }, { name: 'device-check' },
];

describe('router', () => {
  it.each(routes)('round-trips %o', (r) => {
    expect(parseHash(toHash(r))).toEqual(r);
  });
  it('builds readable hashes', () => {
    expect(toHash({ name: 'dialog', dialogId: 'cafe-01', step: 'listen' })).toBe('#/dialog/cafe-01/listen');
  });
  it('falls back to home', () => {
    expect(parseHash('#/xyz')).toEqual({ name: 'home' });
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/dialog/cafe-01/dance')).toEqual({ name: 'dialog', dialogId: 'cafe-01', step: 'read' });
  });
});
