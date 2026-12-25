import { openDB } from 'idb';
import { expect, it } from 'vitest';
import { importBackup } from '../../src/storage/backup';
import { DEFAULT_SETTINGS, openStore } from '../../src/storage/db';

const OLD_CARD = { phraseId: 'in-a-sec', box: 3, due: '2026-12-22' };

it('keeps everything when the first version of the database is upgraded', async () => {
  const old = await openDB('upgrade-test', 1, {
    upgrade(d) {
      d.createObjectStore('progress', { keyPath: 'dialogId' });
      d.createObjectStore('cards', { keyPath: 'phraseId' });
      d.createObjectStore('meta');
    },
  });
  await old.put('progress', { dialogId: 'cafe-01', done: { read: true, listen: false, complete: false, roleplay: false } });
  await old.put('cards', OLD_CARD);
  await old.put('meta', { current: 4, best: 4, lastDay: '2026-12-23' }, 'streak');
  await old.put('meta', { accent: 'en-GB', rate: 1 }, 'settings');
  old.close();

  const store = await openStore('upgrade-test');
  expect((await store.getProgress('cafe-01')).done.read).toBe(true);
  expect(await store.getCards()).toEqual([OLD_CARD]);
  expect((await store.getStreak()).current).toBe(4);
  expect(await store.getSettings()).toMatchObject({ accent: 'en-GB', examDate: '2027-03-28', targetScore: 90 });
  expect(await store.getExams()).toEqual([]);
});

it('imports a backup made before YDS answers existed, without touching them', async () => {
  const store = await openStore('old-backup-test');
  const answer = { id: 'e:1', type: 'vocab' as const, choice: 'A', correct: true, day: '2026-12-24', streak: 1, missed: false };
  await store.putAnswer(answer);
  const json = JSON.stringify({ app: 'gundelik-ingilizce', version: 1, progress: [], cards: [OLD_CARD], streak: { current: 1, best: 1, lastDay: null }, settings: DEFAULT_SETTINGS });
  expect(await importBackup(store, json)).toEqual({ ok: true });
  expect(await store.getAnswers()).toEqual([answer]);
});
