import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, openStore } from '../../src/storage/db';

let n = 0;
const fresh = () => `test-db-${n++}`;

describe('Store', () => {
  it('starts with default settings and empty progress', async () => {
    const s = await openStore(fresh());
    expect(await s.getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(await s.getProgress('cafe-01')).toEqual({
      dialogId: 'cafe-01', done: { read: false, listen: false, complete: false, roleplay: false },
    });
    expect(await s.getStreak()).toEqual({ current: 0, best: 0, lastDay: null });
    expect(await s.getCards()).toEqual([]);
  });

  it('keeps finished steps after reopening', async () => {
    const name = fresh();
    const s1 = await openStore(name);
    await s1.markStep('cafe-01', 'listen');
    await s1.markStep('cafe-01', 'read');
    const s2 = await openStore(name);
    expect((await s2.getProgress('cafe-01')).done).toEqual({ read: true, listen: true, complete: false, roleplay: false });
    expect(await s2.allProgress()).toHaveLength(1);
  });

  it('stores cards, streak and settings', async () => {
    const s = await openStore(fresh());
    await s.putCard({ phraseId: 'a', box: 2, due: '2026-12-22' });
    await s.putCard({ phraseId: 'a', box: 3, due: '2026-12-24' });
    await s.putStreak({ current: 2, best: 4, lastDay: '2026-12-20' });
    await s.putSettings({ ...DEFAULT_SETTINGS, accent: 'en-GB' });
    expect(await s.getCards()).toEqual([{ phraseId: 'a', box: 3, due: '2026-12-24' }]);
    expect((await s.getStreak()).best).toBe(4);
    expect((await s.getSettings()).accent).toBe('en-GB');
  });

  it('fills in settings added in later versions', async () => {
    const s = await openStore(fresh());
    await s.putSettings({ accent: 'en-GB' } as any);
    expect(await s.getSettings()).toEqual({ ...DEFAULT_SETTINGS, accent: 'en-GB' });
  });
});
