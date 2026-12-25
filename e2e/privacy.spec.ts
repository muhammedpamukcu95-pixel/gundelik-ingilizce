import { expect, test } from '@playwright/test';

test('makes no requests to other hosts during normal use', async ({ page }) => {
  const hosts = new Set<string>();
  page.on('request', (r) => hosts.add(new URL(r.url()).host));

  await page.goto('./');
  await page.getByRole('link', { name: 'Pratik' }).click();
  await page.getByRole('link', { name: /Kafe ve restoran/ }).click();
  await page.getByRole('link', { name: /Götürmek için kahve/ }).click();
  await page.getByRole('button', { name: 'in a sec' }).click();
  await page.getByRole('button', { name: 'Tekrar listeme ekle' }).click();
  await page.getByRole('button', { name: 'Kapat' }).click();
  for (const tab of ['Dinle', 'Tamamla', 'Rol yap']) await page.getByRole('tab', { name: tab }).click();
  for (const r of ['yds', 'words', 'readings', 'listen']) await page.goto(`./#/${r}`);
  await page.goto('./#/glossary');
  await page.goto('./#/settings');
  await page.goto('./#/review');
  await page.goto('./#/about');
  await page.waitForTimeout(500);

  expect([...hosts]).toEqual(['localhost:4173']);
});
