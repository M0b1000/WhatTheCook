import { expect, test, type Locator, type Page } from '@playwright/test';
import { chooseMealRoute } from './dashboard';

const guide = (page: Page) => page.getByRole('dialog', { name: 'Quick guide', exact: true });

async function expectGuide(page: Page, text: RegExp, step: number, total: number) {
  const dialog = guide(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: text })).toBeVisible();
  await expect(dialog.getByText(`Step ${step} of ${total}`, { exact: true })).toBeVisible();
  return dialog;
}

async function tapOver(page: Page, target: Locator, touch: boolean) {
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error('The guide target must be visible.');
  const point = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  if (touch) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}

async function completeDishGuide(page: Page) {
  await expectGuide(page, /Explore the deck/, 1, 2);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Found your meal/, 2, 2);
  await guide(page).getByRole('button', { name: 'Got it', exact: true }).click();
}

async function openSenses(page: Page) {
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'Choose flavours & textures', exact: true }).click();
}

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
}

async function switchTier(page: Page, tier: 'Free' | 'Premium') {
  await openSettings(page);
  await page.getByRole('radio', { name: tier, exact: true }).check();
  await page.locator('.header-back').click();
}

async function finishPreferenceGuide(page: Page, first: RegExp, last: RegExp) {
  await expectGuide(page, first, 1, 2);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, last, 2, 2);
  await guide(page).getByRole('button', { name: 'Got it', exact: true }).click();
}

async function acknowledgeTip(page: Page, target: Locator, title: string) {
  await target.scrollIntoViewIfNeeded();
  await expect(guide(page).getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(guide(page).getByText('Step 1 of 1', { exact: true })).toBeVisible();
  await tapOver(page, target, false);
}

async function completeBalanceGuide(page: Page) {
  await expectGuide(page, /Balance your week/, 1, 2);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Discover more balancing options/, 2, 2);
  await tapOver(page, page.locator('.playing-card [data-guide="discover-more"]'), false);
}

async function expectSpotlightCovers(target: Locator) {
  await expect.poll(() => target.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const spotlight = document.querySelector('.guide-spotlight')!.getBoundingClientRect();
    return spotlight.left <= Math.max(0, bounds.left) + 3 && spotlight.right >= Math.min(innerWidth, bounds.right) - 3
      && spotlight.top <= Math.max(0, bounds.top) + 3 && spotlight.bottom >= Math.min(innerHeight, bounds.bottom) - 3;
  })).toBe(true);
}

async function expectGuideLayout(page: Page) {
  const dialog = guide(page);
  await expect(dialog.locator('.guide-mask')).toBeVisible();
  await expect.poll(() => dialog.locator('.guide-callout').evaluate(panel => {
    const bounds = panel.getBoundingClientRect();
    const controls = [...panel.querySelectorAll('button')].map(button => button.getBoundingClientRect());
    return bounds.left >= 0 && bounds.top >= 0 && bounds.right <= innerWidth + 1 && bounds.bottom <= innerHeight + 1
      && panel.scrollWidth <= panel.clientWidth + 1
      && controls.every(button => button.left >= bounds.left && button.right <= bounds.right
        && button.top >= bounds.top && button.bottom <= bounds.bottom && button.height >= 44);
  })).toBe(true);
}

async function expectRecoveryGuide(page: Page) {
  const dialog = await expectGuide(page, /Try another direction/, 1, 1);
  await expect(dialog).toContainText('I’ll do it myself opens the recipe hub.');
  await expect.poll(() => dialog.locator('.guide-copy').evaluate(copy => copy.scrollHeight - copy.clientHeight)).toBeLessThanOrEqual(1);
  await expect.poll(() => page.evaluate(() => {
    const spotlight = document.querySelector('.guide-spotlight')!.getBoundingClientRect();
    return [...document.querySelectorAll('.recovery-option')].every(option => {
      const bounds = option.getBoundingClientRect();
      const left = Math.max(0, bounds.left);
      const right = Math.min(innerWidth, bounds.right);
      const top = Math.max(0, bounds.top);
      const bottom = Math.min(innerHeight, bounds.bottom);
      if (right <= left || bottom <= top) return true;
      return spotlight.left <= left + 3 && spotlight.right >= right - 3
        && spotlight.top <= top + 3 && spotlight.bottom >= bottom - 3;
    });
  })).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('the first dish guide starts after Home and captures taps and keyboard focus without choosing a dish', async ({ page }, testInfo) => {
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Open meal choices', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await chooseMealRoute(page, 'what should I cook?');
  const dialog = await expectGuide(page, /Explore the deck/, 1, 2);
  await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
  const cardTitle = page.locator('.playing-card .card-content h2');
  await expect(cardTitle).toHaveText('Tomato & garlic pasta');
  for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    const focus = await dialog.evaluate(element => ({
      inside: element.contains(document.activeElement),
      browserChrome: !document.hasFocus() && document.activeElement === document.body,
    }));
    expect(focus.inside || focus.browserChrome).toBe(true);
    // Native dialogs may visit browser chrome; the next Tab returns to the modal.
    if (focus.browserChrome) await page.keyboard.press(key);
    await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  }
  await dialog.getByRole('button', { name: 'Next', exact: true }).focus();
  await page.locator('.header-back').evaluate(button => (button as HTMLButtonElement).focus());
  await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeFocused();
  await tapOver(page, page.locator('.playing-card'), testInfo.project.name === 'mobile');
  await expectGuide(page, /Found your meal/, 2, 2);
  await expect(cardTitle).toHaveText('Tomato & garlic pasta');
  await dialog.getByRole('button', { name: 'Back', exact: true }).click();
  await expectGuide(page, /Explore the deck/, 1, 2);
  await dialog.getByRole('button', { name: 'Next', exact: true }).press('Enter');
  await expectGuide(page, /Found your meal/, 2, 2);
  await tapOver(page, page.locator('.focus-body .action-row-primary button'), testInfo.project.name === 'mobile');
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-initial/);
  await expect(page.locator('.full-recipe')).toHaveCount(0);
  await expect(cardTitle).toHaveText('Tomato & garlic pasta');
  await openSettings(page);
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('preference guidance captures rating and category taps without changing ratings or advancing stages', async ({ page }, testInfo) => {
  await chooseMealRoute(page, 'what should I cook?');
  await completeDishGuide(page);
  await openSenses(page);
  await expectGuide(page, /Rate what appeals/, 1, 2);
  const rating = page.locator('.playing-card .rating-option').last();
  await tapOver(page, rating, testInfo.project.name === 'mobile');
  await expectGuide(page, /Ready for the next step/, 2, 2);
  await expect(page.locator('.playing-card input[type="radio"]:checked')).toHaveCount(0);
  await tapOver(page, page.locator('.focus-body .action-row-primary button'), testInfo.project.name === 'mobile');
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-senses/);
  await expect(page.getByLabel('Your ratings')).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await expectGuide(page, /Mix and match your preferences/, 1, 2);
  await tapOver(page, page.locator('.taste-tabs button').filter({ hasText: 'Protein' }), testInfo.project.name === 'mobile');
  await expectGuide(page, /Find your dishes/, 2, 2);
  await expect(page.locator('.taste-tabs button').filter({ hasText: 'Cuisine' })).toHaveAttribute('aria-pressed', 'true');
  await tapOver(page, page.locator('.focus-body .action-row-primary button'), testInfo.project.name === 'mobile');
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-tastes/);
  await expect(page.getByRole('heading', { level: 2, name: 'Italian', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await page.locator('.header-back').click();
  await expect(guide(page)).toHaveCount(0);
  await page.locator('.header-back').click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-senses/);
});

test('completed guidance survives Home and recipe Done until replay, reload, or a new opening', async ({ page, context }) => {
  await chooseMealRoute(page, 'what should I cook?');
  await completeDishGuide(page);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm & go home', exact: true }).click();
  await chooseMealRoute(page, 'what should I cook?');
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await chooseMealRoute(page, 'what should I cook?');
  await expect(guide(page)).toHaveCount(0);
  await openSettings(page);
  await page.getByRole('button', { name: 'Replay guide', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await page.locator('.header-back').click();
  await chooseMealRoute(page, 'what should I cook?');
  await completeDishGuide(page);
  await page.reload();
  await expect(guide(page)).toHaveCount(0);
  await chooseMealRoute(page, 'what should I cook?');
  await expectGuide(page, /Explore the deck/, 1, 2);
  const reopened = await context.newPage();
  try {
    await reopened.emulateMedia({ reducedMotion: 'reduce' });
    await reopened.goto('/');
    await chooseMealRoute(reopened, 'what should I cook?');
    await expectGuide(reopened, /Explore the deck/, 1, 2);
  } finally {
    await reopened.close();
  }
});

test('Skip and Escape suppress later groups until Settings replay or reload', async ({ page }) => {
  await chooseMealRoute(page, 'what should I cook?');
  await expectGuide(page, /Explore the deck/, 1, 2);
  await guide(page).getByRole('button', { name: 'Skip guide', exact: true }).click();
  await openSenses(page);
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await switchTier(page, 'Premium');
  await chooseMealRoute(page, 'plan my week!');
  await expect(guide(page)).toHaveCount(0);
  await openSettings(page);
  await page.getByRole('radio', { name: 'Free', exact: true }).check();
  await page.getByRole('button', { name: 'Replay guide', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Settings', exact: true })).toBeVisible();
  await page.locator('.header-back').click();
  await chooseMealRoute(page, 'what should I cook?');
  await expectGuide(page, /Explore the deck/, 1, 2);
  await page.keyboard.press('Escape');
  await expect(guide(page)).toHaveCount(0);
  await openSenses(page);
  await expect(guide(page)).toHaveCount(0);
  await page.reload();
  await chooseMealRoute(page, 'what should I cook?');
  await expectGuide(page, /Explore the deck/, 1, 2);
});

test('manual preview guidance explains commitment without selecting or replaying when another preview opens', async ({ page }) => {
  await chooseMealRoute(page, 'I know what to cook!');
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await expectGuide(page, /Have a look before you choose/, 1, 1);
  await tapOver(page, page.locator('[data-guide="preview-commit"]'), false);
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-preview/);
  await expect(page.locator('.choice-badge')).toHaveCount(0);
  await page.locator('.header-back').click();
  await page.getByRole('button', { name: 'Preview Garlic mushroom rice', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await openSettings(page);
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('a fresh Premium visit explains the deck, balance card, Discover more, then price without activating the card', async ({ page }, testInfo) => {
  await switchTier(page, 'Premium');
  await chooseMealRoute(page, 'what should I cook?');
  const touch = testInfo.project.name === 'mobile';
  const card = page.locator('.playing-card');
  const discoverMore = card.locator('[data-guide="discover-more"]');
  const originalDish = await card.locator('.card-content h2').innerText();
  await expectGuide(page, /Explore the deck/, 1, 2);
  await tapOver(page, card.locator('.card-photo'), touch);
  await expectGuide(page, /Found your meal/, 2, 2);
  await tapOver(page, page.locator('[data-guide="dish-commit"]'), touch);

  await expectGuide(page, /Balance your week/, 1, 2);
  await expectSpotlightCovers(card);
  const cardSpotlightHeight = await guide(page).locator('.guide-spotlight').evaluate(element => element.getBoundingClientRect().height);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Discover more balancing options/, 2, 2);
  await expectSpotlightCovers(discoverMore);
  expect(await guide(page).locator('.guide-spotlight').evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(cardSpotlightHeight);
  await guide(page).getByRole('button', { name: 'Back', exact: true }).click();
  await expectGuide(page, /Balance your week/, 1, 2);
  await expectSpotlightCovers(card);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Discover more balancing options/, 2, 2);
  await tapOver(page, discoverMore, touch);

  // Each group must follow automatically; the test never scrolls to make price eligible.
  await expectGuide(page, /A price for the whole recipe/, 1, 1);
  await expectSpotlightCovers(card.locator('[data-guide="recipe-price"]'));
  await guide(page).getByRole('button', { name: 'Got it', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-initial/);
  await expect(page.locator('.full-recipe')).toHaveCount(0);
  await expect(card.locator('.card-content h2')).toHaveText(originalDish);
  await expect(discoverMore).toHaveText('Discover more');
  await expect(discoverMore).toBeEnabled();
  await expect(page.locator('.card-back')).toHaveCount(3);
  await expect(page.locator('.deck-return-card')).toHaveCount(0);
});

test('Premium tips appear on encountered controls without repeating common guidance or activating the features', async ({ page }) => {
  await chooseMealRoute(page, 'what should I cook?');
  await completeDishGuide(page);
  await switchTier(page, 'Premium');
  await chooseMealRoute(page, 'what should I cook?');
  const priceTitle = 'A price for the whole recipe';
  const balance = page.locator('.playing-card [data-guide="discover-more"]');
  const price = page.locator('.playing-card [data-guide="recipe-price"]');
  await completeBalanceGuide(page);
  await expect(balance).toHaveText('Discover more');
  await expect(page.locator('.card-back')).toHaveCount(3);
  await acknowledgeTip(page, price, priceTitle);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  const spice = page.locator('.playing-card [data-guide="spice"]');
  await acknowledgeTip(page, spice, 'Try a familiar dish with a twist');
  await expect(page.locator('.app')).toHaveClass(/screen-initial/);
  await spice.click();
  await expect(page.locator('.app')).toHaveClass(/screen-swaps/);
  await page.locator('.header-back').click();
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await acknowledgeTip(page, page.locator('[data-guide="side-preview"]').first(), 'Fancy a side?');
  await expect(page.locator('.app')).toHaveClass(/screen-recipe/);
  await page.getByRole('button', { name: 'Preview Crunchy cucumber salad', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-preview/);
  await page.locator('.header-back').click();
  await page.locator('.header-back').click();
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'Choose flavours & textures', exact: true }).click();
  await finishPreferenceGuide(page, /Rate what appeals/, /Ready for the next step/);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await finishPreferenceGuide(page, /Mix and match your preferences/, /Find your dishes/);
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await expectRecoveryGuide(page);
  await tapOver(page, page.locator('.recovery-option').filter({ hasText: 'Something cheaper' }), false);
  await expect(page.locator('.app')).toHaveClass(/screen-recovery/);
  await page.getByRole('button', { name: /^Something cheaper/ }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-assisted/);
});

test('recovery guidance covers manual browsing and stays completed when switching from Free to Premium', async ({ page }, testInfo) => {
  await chooseMealRoute(page, 'what should I cook?');
  await completeDishGuide(page);
  await openSenses(page);
  await finishPreferenceGuide(page, /Rate what appeals/, /Ready for the next step/);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await finishPreferenceGuide(page, /Mix and match your preferences/, /Find your dishes/);
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await expect(page.locator('.recovery-option')).toHaveCount(5);
  await expectRecoveryGuide(page);
  const manual = page.locator('.recovery-option').filter({ hasText: "I'll do it myself" });
  await tapOver(page, manual, testInfo.project.name === 'mobile');
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-recovery/);
  await expect(page.locator('.hub-layout')).toHaveCount(0);
  await manual.click();
  await expect(page.getByRole('heading', { level: 1, name: 'I know what to cook!', exact: true })).toBeVisible();
  await page.locator('.header-back').click();
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: /^Something different/ }).click();
  await page.locator('.header-back').click();
  await expect(guide(page)).toHaveCount(0);

  await switchTier(page, 'Premium');
  await chooseMealRoute(page, 'what should I cook?');
  await completeBalanceGuide(page);
  await acknowledgeTip(page, page.locator('.playing-card [data-guide="recipe-price"]'), 'A price for the whole recipe');
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await acknowledgeTip(page, page.locator('.playing-card [data-guide="spice"]'), 'Try a familiar dish with a twist');
  await openSenses(page);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await expect(page.locator('.recovery-option')).toHaveCount(6);
  await expect(guide(page)).toHaveCount(0);
  await manual.click();
  await expect(page.getByRole('heading', { level: 1, name: 'I know what to cook!', exact: true })).toBeVisible();
  await page.locator('.header-back').click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.app')).toHaveClass(/screen-recovery/);
});

test('Premium weekly and stats guidance stays contextual and a guide tap never downloads the plan', async ({ page }) => {
  await switchTier(page, 'Premium');
  await expect(guide(page)).toHaveCount(0);
  await chooseMealRoute(page, 'plan my week!');
  await expectGuide(page, /Your week at a glance/, 1, 2);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Keep your week handy/, 2, 2);
  const downloads: string[] = [];
  page.on('download', item => downloads.push(item.suggestedFilename()));
  await tapOver(page, page.locator('.weekly-plan-download'), false);
  await expect(guide(page)).toHaveCount(0);
  expect(downloads).toEqual([]);
  await expect(page.locator('.app')).toHaveClass(/screen-week-plan/);
  await page.locator('.header-back').click();
  await chooseMealRoute(page, 'plan my week!');
  await expect(guide(page)).toHaveCount(0);
  await openSettings(page);
  await page.getByRole('button', { name: 'View profile', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Your cooking stats', exact: true }).click();
  await acknowledgeTip(page, page.locator('.variety-score'), 'Your choices, at a glance');
  await expect(page.getByRole('region', { name: 'Variety score', exact: true })).toContainText('72 / 100');
  await page.locator('.header-back').click();
  await page.getByRole('button', { name: 'Your cooking stats', exact: true }).click();
  await expect(guide(page)).toHaveCount(0);
  expect(downloads).toEqual([]);
});

test('the guide keeps its cloud and controls reachable at 280 pixels and on short screens', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 280, height: 568 });
  await page.emulateMedia({ reducedMotion: testInfo.project.name === 'mobile' ? 'reduce' : 'no-preference' });
  await chooseMealRoute(page, 'what should I cook?');
  await expectGuide(page, /Explore the deck/, 1, 2);
  await expectGuideLayout(page);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Found your meal/, 2, 2);
  await expectGuideLayout(page);
  await expect(guide(page).locator('.guide-arrow')).toBeVisible();
  await page.setViewportSize({ width: 280, height: 320 });
  await expectGuideLayout(page);
  await guide(page).getByRole('button', { name: 'Got it', exact: true }).click();
  await openSenses(page);
  await expectGuide(page, /Rate what appeals/, 1, 2);
  await expectGuideLayout(page);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Ready for the next step/, 2, 2);
  await expectGuideLayout(page);
  await guide(page).getByRole('button', { name: 'Got it', exact: true }).click();
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await expectGuide(page, /Mix and match your preferences/, 1, 2);
  await expectGuideLayout(page);
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectGuide(page, /Find your dishes/, 2, 2);
  await expectGuideLayout(page);
});
