import { expect, test } from '@playwright/test';

const LIST = 'zestful : hayat dolu\nbrisk : canlı, hızlı\nlofty : yüce\nquibble : önemsiz şeyleri tartışmak\nstern : sert, katı';

test('an update that arrives while a file is being chosen does not lose the file', async ({ page }) => {
  await page.goto('./#/words');
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 20_000 });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Kelimeler' })).toBeVisible();
  await page.evaluate(() => { (window as never as { mark: number }).mark = 1; });
  const marked = () => page.evaluate(() => (window as never as { mark?: number }).mark === 1);

  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('label[for=doc]').click()]);
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await page.waitForTimeout(500);
  await chooser.setFiles({ name: 'liste.txt', mimeType: 'text/plain', buffer: Buffer.from(LIST) });
  await expect(page.getByRole('status')).toContainText('5 yeni kart');
  expect(await marked()).toBe(true);

  // The new version is taken at the next change of screen.
  await page.getByRole('link', { name: 'Okuma', exact: true }).click();
  await expect.poll(marked).toBe(false);
  await expect(page.getByRole('heading', { name: 'Okuma' })).toBeVisible();
});

test('an update that arrives before the app is touched is taken at once', async ({ page }) => {
  await page.goto('./#/words');
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 20_000 });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Kelimeler' })).toBeVisible();
  await page.evaluate(() => { (window as never as { mark: number }).mark = 1; navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); });
  await expect.poll(() => page.evaluate(() => (window as never as { mark?: number }).mark).catch(() => 1)).toBeUndefined();
});
