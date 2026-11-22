import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { chooseMealRoute } from './dashboard';

test('Premium shows all seven days and downloads the whole plan as one PNG', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open meal choices', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Plan the week', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Premium', exact: true }).check();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await chooseMealRoute(page, 'Plan the week');
  await expect(page.getByRole('heading', { name: 'Plan the week', level: 1 })).toBeVisible();

  for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) {
    const section = page.getByRole('region', { name: day, exact: true });
    await expect(section.getByRole('term')).toHaveText(['Breakfast', 'Lunch', 'Dinner']);
    const meals = section.getByRole('definition');
    await expect(meals).toHaveCount(3);
    for (const meal of await meals.all()) {
      await expect(meal).toHaveText(/.+£\d+\.\d{2}.*Serves \d+/);
    }
    await expect(section.getByRole('button')).toHaveCount(0);
  }

  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Save week as PNG' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('whatthecook-weekly-plan.png');
  const path = await download.path();
  if (!path) throw new Error('Missing weekly plan download.');
  const bytes = await readFile(path);
  expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect(bytes.readUInt32BE(20)).toBeGreaterThan(bytes.readUInt32BE(16) * 2);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: /Plan the week/ })).toBeVisible();
});
