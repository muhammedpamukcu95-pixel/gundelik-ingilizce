import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, openStore } from '../../src/storage/db';
import { exportBackup, importBackup } from '../../src/storage/backup';

let n = 0;
const fresh = () => openStore(`backup-db-${n++}`);

async function filled() {
  const s = await fresh();
  await s.markStep('cafe-01', 'read');
  await s.putCard({ phraseId: 'in-a-sec', box: 2, due: '2026-12-22' });
  await s.putStreak({ current: 3, best: 3, lastDay: '2026-12-20' });
  await s.putSettings({ ...DEFAULT_SETTINGS, rate: 0.75 });
  return s;
}

describe('backup', () => {
  it('round-trips everything', async () => {
    const json = await exportBackup(await filled());
    expect(JSON.parse(json)).toMatchObject({ app: 'gundelik-ingilizce', version: 1 });
    const target = await fresh();
    expect(await importBackup(target, json)).toEqual({ ok: true });
    expect((await target.getProgress('cafe-01')).done.read).toBe(true);
    expect(await target.getCards()).toEqual([{ phraseId: 'in-a-sec', box: 2, due: '2026-12-22' }]);
    expect((await target.getStreak()).current).toBe(3);
    expect((await target.getSettings()).rate).toBe(0.75);
  });

  it('replaces existing progress on import', async () => {
    const json = await exportBackup(await fresh());
    const target = await filled();
    expect(await importBackup(target, json)).toEqual({ ok: true });
    expect(await target.allProgress()).toEqual([]);
  });

  it('rejects a broken file and keeps current data', async () => {
    const s = await filled();
    expect(await importBackup(s, '{bozuk')).toEqual({ ok: false, reason: 'invalid' });
    expect((await s.getProgress('cafe-01')).done.read).toBe(true);
  });

  it('rejects another app’s file', async () => {
    const s = await filled();
    expect(await importBackup(s, JSON.stringify({ app: 'baska', version: 1 }))).toEqual({ ok: false, reason: 'wrong_app' });
  });

  it('rejects a newer version', async () => {
    const s = await filled();
    expect(await importBackup(s, JSON.stringify({ app: 'gundelik-ingilizce', version: 2 }))).toEqual({ ok: false, reason: 'newer_version' });
  });

  it('rejects a file with the right header but wrong shape and keeps data', async () => {
    const s = await filled();
    const bad = JSON.stringify({ app: 'gundelik-ingilizce', version: 1, progress: 'x', cards: [], streak: {}, settings: {} });
    expect(await importBackup(s, bad)).toEqual({ ok: false, reason: 'invalid' });
    expect((await s.getProgress('cafe-01')).done.read).toBe(true);
  });
});

describe('speech model flag', () => {
  it('is not carried between phones', async () => {
    const src = await fresh();
    await src.putSettings({ ...DEFAULT_SETTINGS, sttModelReady: 'base', rate: 1.25 });
    const json = await exportBackup(src);
    expect(JSON.parse(json).settings).not.toHaveProperty('sttModelReady');
    const target = await fresh();
    expect(await importBackup(target, JSON.stringify({ ...JSON.parse(json), settings: { ...JSON.parse(json).settings, sttModelReady: 'base' } }))).toEqual({ ok: true });
    expect(await target.getSettings()).toMatchObject({ sttModelReady: null, rate: 1.25 });
  });
});
