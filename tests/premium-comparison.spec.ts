import { expect, test, type Page } from './fixtures';
import { chooseMealRoute } from './dashboard';

const premiumEntry = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Try Premium', exact: true });
const headerBack = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Back', exact: true });

async function compareAndReturn(page: Page, title?: string) {
  await expect(premiumEntry(page)).toBeVisible();
  await premiumEntry(page).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Free vs Premium', exact: true })).toBeFocused();
  await headerBack(page).click();
  if (title) await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
  else await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
}

test('the comparison distinguishes shared features from all six Premium additions and shows both prices', async ({ page }) => {
  await page.goto('/');
  await premiumEntry(page).click();
  await expect(page).toHaveTitle('Free vs Premium | WhatTheCook');
  const comparison = page.getByRole('table', { name: 'Free and Premium features', exact: true });
  await expect(comparison).toBeVisible();
  await expect(comparison.getByRole('columnheader', { name: 'Free', exact: true })).toBeVisible();
  await expect(comparison.getByRole('columnheader', { name: 'Premium', exact: true })).toBeVisible();

  for (const feature of [/Meal discovery/i, /Recipe hub/i, /Full recipes/i, /Loved food/i]) {
    const cells = comparison.getByRole('row').filter({ has: page.getByRole('rowheader', { name: feature }) }).getByRole('cell');
    await expect(cells).toHaveCount(2);
    await expect(cells.nth(0)).toHaveText('Included');
    await expect(cells.nth(1)).toHaveText('Included');
  }
  for (const feature of [/Spice it up/i, /Balance my week/i, /Side dishes/i, /Weekly plan/i, /Budget mode/i, /Your cooking stats/i]) {
    const cells = comparison.getByRole('row').filter({ has: page.getByRole('rowheader', { name: feature }) }).getByRole('cell');
    await expect(cells).toHaveCount(2);
    await expect(cells.nth(0)).toHaveAccessibleName('Not included');
    await expect(cells.nth(1)).toHaveText('Included');
  }
  await expect(page.getByRole('main')).toContainText(/£2\.99\s*\/month/);
  await expect(page.getByRole('main')).toContainText(/£19\.99\s*\/year/);
  await expect(page.getByRole('main')).toContainText(/No payment/i);
  await expect(page.getByRole('button', { name: 'Get Premium', exact: true })).toHaveCount(1);

  // Opening the current comparison again must not add a redundant Back entry.
  await premiumEntry(page).click();
  await headerBack(page).click();
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
  await expect(headerBack(page)).toHaveCount(0);
});

test('Try Premium remains available through account, discovery and recovery pages and Back preserves the current controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await compareAndReturn(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await compareAndReturn(page, 'Settings');
  await page.getByRole('button', { name: 'View profile', exact: true }).click();
  await compareAndReturn(page, 'Your profile');
  await headerBack(page).click();
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await compareAndReturn(page, 'Loved food');
  await headerBack(page).click();
  await headerBack(page).click();
  await chooseMealRoute(page, 'what should I cook?');
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  const secondDish = await page.locator('.playing-card h2').innerText();
  await compareAndReturn(page, 'Dishes for you');
  await expect(page.locator('.playing-card h2')).toHaveText(secondDish);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'Choose flavours & textures', exact: true }).click();
  await page.getByRole('radio', { name: '4 out of 5 for Savoury', exact: true }).check();
  await compareAndReturn(page, 'Flavours & textures');
  await expect(page.getByRole('radio', { name: '4 out of 5 for Savoury', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await compareAndReturn(page, 'Cuisines & ingredients');
  await expect(page.getByRole('button', { name: 'Protein', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await compareAndReturn(page, 'Your matches');
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await compareAndReturn(page, 'What would help?');
  await page.getByRole('button', { name: /^Help me choose/ }).click();
  await compareAndReturn(page, 'Help me choose');
  await page.getByRole('button', { name: 'Not this one', exact: true }).click();
  await compareAndReturn(page, 'Sorry, no match this time');
});

test('comparison preserves hub filters, scroll and committed recipes; upgrade preserves separate accounts and persists', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await chooseMealRoute(page, 'I know what to cook!');
  await page.getByRole('searchbox', { name: 'Search for a dish', exact: true }).fill('garlic');
  await page.getByRole('button', { name: 'Pasta', exact: true }).click();
  await premiumEntry(page).focus();
  const scroll = await page.evaluate(() => { window.scrollTo(0, 180); return window.scrollY; });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Free vs Premium', exact: true })).toBeVisible();
  await headerBack(page).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll);
  await expect(page.getByRole('searchbox', { name: 'Search for a dish', exact: true })).toHaveValue('garlic');
  await expect(page.getByRole('button', { name: 'Pasta', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await compareAndReturn(page, 'Tomato & garlic pasta');
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await compareAndReturn(page, 'Tomato & garlic pasta');
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeVisible();

  await premiumEntry(page).click();
  await page.getByRole('button', { name: 'Get Premium', exact: true }).click();
  await expect(page.locator('.chef-dashboard')).toHaveAttribute('data-tier', 'premium');
  await expect(page.locator('.chef-dashboard')).toHaveAttribute('data-open', 'false');
  await expect(headerBack(page)).toHaveCount(0);
  await expect(premiumEntry(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.chef-dashboard')).toHaveAttribute('data-tier', 'premium');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Premium', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Tomato & garlic pasta', exact: true })).toHaveCount(5);
  await expect(premiumEntry(page)).toHaveCount(0);
  await headerBack(page).click();
  await page.getByRole('radio', { name: 'Free', exact: true }).check();
  await expect(premiumEntry(page)).toBeVisible();
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Tomato & garlic pasta', exact: true })).toHaveCount(1);
});

test('the Premium entry and comparison remain readable at narrow widths and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const width of [280, 320, 390, 761, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const entry = premiumEntry(page);
    await expect(entry).toBeVisible();
    await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
    const entryBounds = await entry.boundingBox();
    expect(entryBounds).not.toBeNull();
    expect(entryBounds!.x + entryBounds!.width).toBeLessThanOrEqual(width);
    expect(entryBounds!.height).toBeGreaterThanOrEqual(44);
    expect(await entry.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
    const hatAngle = await entry.locator('img').evaluate(image => {
      let angle = 0;
      for (let element: Element | null = image; element && element.tagName !== 'BUTTON'; element = element.parentElement) {
        const transform = getComputedStyle(element).transform;
        if (transform !== 'none') {
          const matrix = new DOMMatrixReadOnly(transform);
          angle += Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
        }
      }
      return angle;
    });
    expect(hatAngle).toBeCloseTo(30, 1);
    await entry.click();
    const comparison = page.getByRole('table', { name: 'Free and Premium features', exact: true });
    await expect(comparison).toBeVisible();
    const clippedText = await comparison.evaluate(table => {
      const clipped: string[] = [];
      const walker = document.createTreeWalker(table, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent?.trim() || node.parentElement?.closest('.sr-only, [aria-hidden="true"]')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (rect.left < -1 || rect.right > innerWidth + 1) clipped.push(node.textContent.trim());
        }
      }
      return clipped;
    });
    expect(clippedText).toEqual([]);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: 'Get Premium', exact: true }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Get Premium', exact: true })).toBeInViewport();
    await headerBack(page).click();
    await chooseMealRoute(page, 'I know what to cook!');
    const clippedControls = await page.getByRole('banner').getByRole('button').evaluateAll(buttons => buttons.filter(button => {
      if (!button.checkVisibility()) return false;
      const bounds = button.getBoundingClientRect();
      return bounds.left < 0 || bounds.right > innerWidth;
    }).map(button => button.textContent));
    expect(clippedControls).toEqual([]);
    await headerBack(page).click();
  }
});
