import { expect, test } from '@playwright/test';

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'MPenG' })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 20_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'MPenG' })).toBeVisible();

  await page.getByRole('link', { name: 'Pratik' }).click();
  await page.getByRole('link', { name: /Kafe ve restoran/ }).click();
  await page.getByRole('link', { name: /Götürmek için kahve/ }).click();
  await expect(page.getByRole('button', { name: 'in a sec' })).toBeVisible();
  await page.getByRole('button', { name: 'Okudum' }).click();
  await expect(page.getByText('Tamamlandı ✓')).toBeVisible();

  await page.getByRole('tab', { name: 'Tamamla' }).click();
  await expect(page.getByText('1. tur: Doğru ifadeyi seçin')).toBeVisible();
  await expect(page.locator('button.option')).toHaveCount(4);
});
