import { expect, test, type Page } from '@playwright/test';

/** Any request to another host or any broken rule of the page's security policy fails the test. */
function watch(page: Page) {
  const bad: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (!['blob:', 'data:'].includes(u.protocol) && u.host !== 'localhost:4180') bad.push(r.url()); });
  page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
  page.on('pageerror', (e) => bad.push(e.message));
  return bad;
}

test('a whole ride works offline and can be left and taken up again', async ({ page, context }) => {
  const bad = watch(page);
  await page.goto('./');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: '20 dk' }).click();
  const steps = await page.locator('.stops li').count();
  expect(steps).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Başla' }).click();
  for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: 'Anlamını göster' }).click(); await page.getByRole('button', { name: 'Bildim' }).click(); }
  await page.getByRole('link', { name: 'Kapat' }).click();
  await page.reload();
  await page.getByRole('link', { name: /Yarım kalan yolculuğa dön \(3\// }).click();
  for (let guard = 0; guard < 60; guard++) {
    if (await page.getByRole('heading', { name: 'Bitti, iyi iş.' }).isVisible()) break;
    if (await page.getByRole('button', { name: 'Anlamını göster' }).isVisible()) { await page.getByRole('button', { name: 'Anlamını göster' }).click(); await page.getByRole('button', { name: 'Bilmedim' }).click(); }
    else { await page.locator('.option').first().click(); await expect(page.locator('.why')).toBeVisible(); await page.getByRole('button', { name: 'Devam' }).click(); }
    await page.waitForTimeout(30);
  }
  await expect(page.getByRole('heading', { name: 'Bitti, iyi iş.' })).toBeVisible();
  await page.getByRole('button', { name: 'Tamam' }).click();
  await expect(page.getByRole('heading', { name: 'Yolculuk kaç dakika?' })).toBeVisible();
  await expect(page.getByText('Yarım kalan')).toHaveCount(0);
  expect(bad).toEqual([]);
});

test('patterns and a dialogue can be practised to the end', async ({ page }) => {
  const bad = watch(page);
  await page.goto('./#/gunluk');
  await page.getByRole('link', { name: 'Diyaloğa başla' }).click();
  await page.getByRole('button', { name: 'İpucu' }).click();
  for (let i = 0; i < 12 && !(await page.getByText('Diyalog bitti.').isVisible()); i++) { await page.getByRole('button', { name: 'Söyledim, göster' }).click(); await page.getByRole('button', { name: 'Söyledim', exact: true }).click(); }
  await expect(page.getByText('Diyalog bitti. 4 cümlenin 4 tanesini söyledin.')).toBeVisible();
  await page.goto('./#/kaliplar');
  await page.getByRole('link', { name: /Could I get/ }).click();
  await page.getByRole('button', { name: 'the check' }).click();
  await expect(page.getByText('Could I get the check?')).toBeVisible();
  await page.getByRole('button', { name: 'Türkçesinden dene' }).click();
  for (let i = 0; i < 5; i++) { await page.getByRole('button', { name: 'Söyledim, göster' }).click(); await page.getByRole('button', { name: 'Söyledim', exact: true }).click(); }
  await expect(page.getByText('5 cümlenin 5 tanesini söyledin.')).toBeVisible();
  expect(bad).toEqual([]);
});

test('a double tap does not skip a card', async ({ page }) => {
  await page.goto('./#/kelimeler');
  await page.getByRole('button', { name: '10 yeni kelime öğren' }).click();
  await page.getByRole('button', { name: 'Anlamını göster' }).click();
  await page.getByRole('button', { name: 'Bildim' }).dblclick();
  await expect(page.getByText('2 / 10')).toBeVisible();
});

test('words can be chosen by type', async ({ page }) => {
  await page.goto('./#/kelimeler');
  await page.getByRole('button', { name: 'Bağlaç', exact: true }).click();
  await expect(page.getByRole('button', { name: /^whereas/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^foster/ })).toHaveCount(0);
  await page.getByRole('button', { name: '10 yeni bağlaç öğren' }).click();
  await expect(page.getByText('1 / 10')).toBeVisible();
});

test('a flagged question is collected and a foreign backup changes nothing', async ({ page }) => {
  await page.goto('./#/sorular');
  await page.getByRole('button', { name: /^Kelime/ }).click();
  await page.locator('.option').nth(1).click();
  await page.getByRole('button', { name: 'Bu soruda hata var' }).click();
  await page.goto('./#/ayarlar');
  await expect(page.getByText('Hata var dediğin sorular: 1')).toBeVisible();
  await page.locator('#yedek').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"baska"}') });
  await expect(page.getByRole('status')).toContainText('hiçbir şey değişmedi');
});

test('no screen is wider than the phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const h of ['', 'kelimeler', 'sorular', 'osym', 'gunluk', 'kaliplar', 'diyaloglar', 'kalip/k:could-i-get', 'diyalog/d:cafe-05', 'ayarlar']) {
    await page.goto(`./#/${h}`);
    await page.waitForTimeout(80);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), h).toBeLessThanOrEqual(320);
  }
});
