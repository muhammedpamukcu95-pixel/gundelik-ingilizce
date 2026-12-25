import { expect, test } from '@playwright/test';

// ornek-kitapcik.pdf holds 80 invented questions; no real exam text is kept in this repository.
test('adds a booklet, matches its key and solves it offline', async ({ page, context }) => {
  const hosts = new Set<string>();
  page.on('request', (r) => { if (!r.url().startsWith('blob:')) hosts.add(new URL(r.url()).host); });
  await page.goto('./#/yds');
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 20_000 });
  await context.setOffline(true);
  await page.getByLabel('Belge seç').setInputFiles('e2e/ornek-kitapcik.pdf');
  await expect(page.getByRole('status')).toContainText('80 soru, 80 cevap eşleşti', { timeout: 30_000 });

  await page.getByRole('link', { name: /80 soru/ }).click();
  await expect(page.getByRole('img', { name: '1. soru' })).toBeVisible();
  // The cut-out really shows ink, not an empty canvas.
  await expect.poll(() => page.locator('.cutout canvas').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let dark = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i] < 100) dark++;
    return dark;
  })).toBeGreaterThan(500);
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await expect(page.getByText('Yanlış. Doğru cevap D')).toBeVisible();
  await page.getByRole('button', { name: 'Sonraki ›' }).click();
  await page.getByRole('button', { name: 'B', exact: true }).click();
  await expect(page.getByText('Doğru', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Metin olarak göster' }).click();
  await expect(page.getByText('The harbour in story 2 looked ---- at dawn.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('img', { name: '3. soru' })).toBeVisible();
  await page.getByRole('link', { name: 'Sorular', exact: true }).click();
  await page.getByRole('link', { name: /Yanlışlarım/ }).click();
  await expect(page.getByRole('img', { name: '1. soru' })).toBeVisible();
  expect([...hosts]).toEqual(['localhost:4173']);
});

test('rejects a file that is not a PDF', async ({ page }) => {
  await page.goto('./#/yds');
  await page.getByLabel('Belge seç').setInputFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('merhaba') });
  await expect(page.getByRole('status')).toContainText('Bu dosya PDF değil.');
});

test('sorts pasted texts into word cards and readings', async ({ page }) => {
  await page.goto('./');
  const paste = async (t: string) => {
    if (!(await page.getByLabel('Yapıştırılan metin').isVisible())) await page.getByText('Metin yapıştır').click();
    await page.getByLabel('Yapıştırılan metin').fill(t);
    await page.getByRole('button', { name: 'İncele ve ekle' }).click();
  };
  await paste('zestful : hayat dolu\nbrisk : canlı, hızlı\nlofty : yüce\nquibble : önemsiz şeyleri tartışmak\nstern : sert, katı');
  await expect(page.getByRole('status')).toContainText('Kelimeler bölümüne eklendi: 5 yeni kart');
  await page.getByRole('link', { name: 'Aç' }).click();
  await page.getByLabel('Kelime ara').fill('zestful');
  await expect(page.getByRole('button', { name: /zestful/ })).toBeVisible();

  await page.getByRole('link', { name: 'Bugün' }).click();
  await paste('The Quiet Harbour\n\n' + 'The boats of the town went out in the morning and they came back with the fish that was sold at the market. '.repeat(4));
  await expect(page.getByRole('status')).toContainText('Okuma bölümüne eklendi: The Quiet Harbour');
  await page.getByRole('link', { name: 'Aç' }).click();
  await expect(page.getByRole('heading', { name: 'The Quiet Harbour' })).toBeVisible();
});

test('gives sets added by the previous version their cut-outs', async ({ page }) => {
  await page.goto('./#/yds');
  await page.getByLabel('Belge seç').setInputFiles('e2e/ornek-kitapcik.pdf');
  await expect(page.getByRole('status')).toContainText('80 cevap eşleşti', { timeout: 30_000 });
  // Put the stored set back into the shape version 0.2 saved.
  await page.evaluate(() => new Promise<void>((done) => {
    const open = indexedDB.open('gundelik-ingilizce');
    open.onsuccess = () => {
      const tx = open.result.transaction('exams', 'readwrite');
      const all = tx.objectStore('exams').getAll();
      all.onsuccess = () => {
        for (const e of all.result) {
          delete e.format;
          for (const q of e.questions) { delete q.areas; delete q.passageAreas; }
          tx.objectStore('exams').put(e);
        }
      };
      tx.oncomplete = () => { open.result.close(); done(); };
    };
  }));
  await page.reload();
  await expect(page.getByRole('link', { name: /80 soru/ })).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => new Promise((done) => {
    const open = indexedDB.open('gundelik-ingilizce');
    open.onsuccess = () => { const g = open.result.transaction('exams').objectStore('exams').getAll(); g.onsuccess = () => { open.result.close(); done(g.result[0].questions[0].areas?.length ?? 0); }; };
  }))).toBe(1);
  await page.getByRole('link', { name: /80 soru/ }).click();
  await expect(page.getByRole('img', { name: '1. soru' })).toBeVisible();
});
