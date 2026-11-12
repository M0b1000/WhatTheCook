import { expect, test, type Page } from '@playwright/test';

async function expectNoOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
}

async function expectSinglePrimaryAction(page: Page, name: string) {
  const actions = page.locator('.focus-body .action-row');
  await expect(actions.getByRole('button')).toHaveCount(1);
  const button = actions.getByRole('button', { name, exact: true });
  await expect(button).toBeVisible();
  await expect.poll(() => button.evaluate(element => Math.abs(
    element.getBoundingClientRect().width - element.parentElement!.getBoundingClientRect().width,
  ))).toBeLessThanOrEqual(1);
}

async function startDiscovery(page: Page) {
  await page.getByRole('button', { name: /WhatTheCook\? Help me find/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, "Let's cook it");
}

async function reachSenses(page: Page) {
  await startDiscovery(page);
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /What feels/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next cue', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, 'Continue');
}

async function reachRefined(page: Page) {
  await reachSenses(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Show my dishes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /More your/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, "Let's cook it");
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('manual browsing stays a preview until commitment; side recipes return to the main dish', async ({ page }) => {
  await expectNoOverflow(page);
  await page.getByRole('button', { name: /JustCookIt! I'll pick/ }).click();
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toHaveCount(0);
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Back to recipe hub', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByText('Illustrative values · per serving', { exact: true })).toBeVisible();
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Choose this side', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Crunchy cucumber salad' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose this side', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to Tomato & garlic pasta', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tomato & garlic pasta' })).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Hungry/ })).toBeVisible();
});

test('the first discovery dish can open the full recipe immediately', async ({ page }) => {
  await startDiscovery(page);
  await expectNoOverflow(page);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ingredients', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Hungry/ })).toBeVisible();
});

test('ratings remain independent across cards, categories, and stage navigation', async ({ page }) => {
  await reachSenses(page);
  await expectNoOverflow(page);
  await page.getByRole('radio', { name: '5 out of 5 for Savoury', exact: true }).check();
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('radio', { name: '2 out of 5 for Soft', exact: true }).check();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expect(page.getByRole('radio', { name: '5 out of 5 for Savoury', exact: true })).toBeChecked();
  await expect(page.getByLabel('Your ratings')).toContainText('Soft2');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expectNoOverflow(page);
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(1);
  await expectSinglePrimaryAction(page, 'Show my dishes');
  await page.getByRole('radio', { name: '4 out of 5 for Italian', exact: true }).check();
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true }).check();
  await page.getByRole('button', { name: 'Ingredients', exact: true }).click();
  await page.getByRole('radio', { name: '3 out of 5 for Mushrooms', exact: true }).check();
  await page.getByRole('button', { name: 'Cuisine', exact: true }).click();
  await expect(page.getByRole('radio', { name: '4 out of 5 for Italian', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await expect(page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Show my dishes', exact: true }).click();
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true })).toBeChecked();
  await expect(page.getByLabel('Your ratings')).toContainText('Mushrooms3');
});

for (const route of ['Something different', 'Something easier', 'Something familiar']) {
  test(`${route} allows one extra batch and then an explicit manual handoff`, async ({ page }) => {
    await reachRefined(page);
    await page.getByRole('button', { name: 'What would help?', exact: true }).click();
    await page.getByRole('button', { name: new RegExp(`^${route}`) }).click();
    await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toBeVisible();
    for (let index = 0; index < 2; index++) await page.getByRole('button', { name: 'Not this one', exact: true }).click();
    const lastDish = await page.getByRole('heading', { level: 2 }).innerText();
    await page.getByRole('button', { name: 'Not this one', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Find my food', exact: true })).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toHaveCount(0);
    await expectNoOverflow(page);
    const back = page.getByRole('banner').getByRole('button', { name: 'Back', exact: true });
    await expect(back).toBeVisible();
    await back.click();
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Not this one', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
    await page.getByRole('button', { name: "I'll do it myself", exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true })).toBeVisible();
  });
}

test('refined exhaustion opens recovery and Help me choose offers one dish that can be reconsidered', async ({ page }) => {
  await reachRefined(page);
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /What would/ })).toBeVisible();
  await page.getByRole('button', { name: /Help me choose One best pick/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /One good/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Previous card', exact: true })).toHaveCount(0);
  await expect(page.getByText('Swipe to browse', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Not this one', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Find my food', exact: true })).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toHaveCount(0);
  const back = page.getByRole('banner').getByRole('button', { name: 'Back', exact: true });
  await expect(back).toBeVisible();
  await back.click();
  await expect(page.getByRole('heading', { level: 1, name: /One good/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
});

test('search and categories combine, survive previews, and recover from no results', async ({ page }) => {
  await page.getByRole('button', { name: /JustCookIt! I'll pick/ }).click();
  await page.getByRole('button', { name: 'Pasta', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search for a dish', exact: true }).fill('  GARLIC  ');
  await expect(page.getByRole('button', { name: /^Preview / })).toHaveCount(2);
  await page.getByRole('button', { name: 'Preview Garlic butter noodles', exact: true }).click();
  await page.getByRole('button', { name: 'Back to recipe hub', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Pasta', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('searchbox', { name: 'Search for a dish', exact: true })).toHaveValue('  GARLIC  ');
  await page.getByRole('searchbox', { name: 'Search for a dish', exact: true }).fill('no-such-dish');
  await expect(page.getByRole('heading', { name: 'Nothing in this corner.', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Preview / })).toHaveCount(0);
  await page.getByRole('button', { name: 'Show all recipes', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Preview / })).toHaveCount(8);
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expectNoOverflow(page);
});

test('touch and keyboard browsing change cards without committing a recipe', async ({ page }, testInfo) => {
  await startDiscovery(page);
  const card = page.getByRole('article', { name: 'Browse cards. Use left and right arrow keys, or swipe.' });
  if (testInfo.project.name === 'mobile') {
    await card.scrollIntoViewIfNeeded();
    const bounds = await card.boundingBox();
    if (!bounds) throw new Error('The discovery card is not visible.');
    const session = await page.context().newCDPSession(page);
    const y = bounds.y + 110;
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + bounds.width * 0.8, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width * 0.5, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width * 0.2, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  } else {
    await card.focus();
    await page.keyboard.press('ArrowRight');
    await expect(card).toBeFocused();
    await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(card).toBeFocused();
    await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta', exact: true })).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(card).toBeFocused();
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta', exact: true })).toBeVisible();
  await expectNoOverflow(page);
});

test('reduced motion disables hero, card, and selection animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const heroCards = page.locator('.hero-mini-card');
  await expect(heroCards).toHaveCount(2);
  await expect(heroCards.nth(0)).toHaveCSS('animation-name', 'none');
  await expect(heroCards.nth(1)).toHaveCSS('animation-name', 'none');
  await startDiscovery(page);
  await expect(page.locator('.card-content')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.locator('.choice-badge')).toHaveCSS('animation-name', 'none');
});
