import type { Page } from '@playwright/test';

export type MealRoute = 'WhatTheCook?' | 'JustCookIt!' | 'Plan the week';

export async function chooseMealRoute(page: Page, name: MealRoute) {
  const route = page.getByRole('button', { name, exact: true });
  if (!await route.isVisible()) {
    await page.getByRole('button', { name: 'Open meal choices', exact: true }).click();
  }
  await route.click();
}
