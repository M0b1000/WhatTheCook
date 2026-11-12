import { expect, test, type Page } from '@playwright/test';

async function expectNoOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
}

async function expectDeckLayers(page: Page, total: number) {
  await expect(page.locator('.card-stack > .playing-card')).toHaveCount(1);
  const backs = page.locator('.card-stack > .card-back');
  await expect(backs).toHaveCount(total - 1);
  for (let index = 0; index < total - 1; index++) {
    await expect(backs.nth(index)).toHaveAttribute('aria-hidden', 'true');
  }
}

async function headerBack(page: Page) {
  const header = page.getByRole('banner');
  const back = header.locator('.header-back');
  await expect(back).toHaveAccessibleName('Back');
  await expect(back).toBeVisible();
  await back.scrollIntoViewIfNeeded();
  const [backBounds, headerBounds, brandBounds] = await Promise.all([
    back.boundingBox(), header.boundingBox(), header.locator('.brand').boundingBox(),
  ]);
  if (!backBounds || !headerBounds || !brandBounds) throw new Error('Header navigation is not visible.');
  expect(Math.abs(backBounds.x - headerBounds.x)).toBeLessThanOrEqual(2);
  expect(backBounds.x + backBounds.width).toBeLessThanOrEqual(brandBounds.x);
  expect(backBounds.y).toBeGreaterThanOrEqual(headerBounds.y);
  expect(backBounds.y + backBounds.height).toBeLessThanOrEqual(headerBounds.y + headerBounds.height);
  await back.click();
}

async function expectRecoveryChooser(page: Page) {
  await expect(page.getByRole('heading', { level: 1, name: /What would/ })).toBeVisible();
  for (const name of ['Something different', 'Something easier', 'Help me choose', 'Something familiar', "I'll do it myself"]) {
    await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
  }
}

async function switchRecoveryRouteAndReturn(page: Page, original: string) {
  await headerBack(page);
  await expectRecoveryChooser(page);
  const alternative = original === 'Something different' ? 'Something easier' : 'Something different';
  await page.getByRole('button', { name: new RegExp(`^${alternative}`) }).click();
  await expect(page.getByRole('heading', { level: 1, name: alternative === 'Something easier' ? /Less fuss/ : /A fresh/ })).toBeVisible();
  await headerBack(page);
  await expectRecoveryChooser(page);
  await page.getByRole('button', { name: new RegExp(`^${original}`) }).click();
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
  await expectDeckLayers(page, 3);
}

async function reachSenses(page: Page) {
  await startDiscovery(page);
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /What feels/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next cue', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, 'Continue');
  await expectDeckLayers(page, 5);
}

async function reachRefined(page: Page) {
  await reachSenses(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Show my dishes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /More your/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, "Let's cook it");
  await expectDeckLayers(page, 3);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('manual browsing stays a preview until commitment; side recipes return to the main dish', async ({ page }) => {
  await expect(page.locator('.header-back')).toHaveCount(0);
  await expectNoOverflow(page);
  await page.getByRole('button', { name: /JustCookIt! I'll pick/ }).click();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /Hungry/ })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
  await page.getByRole('button', { name: /JustCookIt! I'll pick/ }).click();
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toHaveCount(0);
  await expectNoOverflow(page);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByText('Illustrative values · per serving', { exact: true })).toBeVisible();
  await expectNoOverflow(page);
  await headerBack(page);
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await page.getByRole('button', { name: 'Choose this side', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Crunchy cucumber salad' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose this side', exact: true })).toHaveCount(0);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Tomato & garlic pasta' })).toBeVisible();
  await page.getByRole('button', { name: 'Choose this side', exact: true }).click();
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
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /Your next/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta', exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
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
  await headerBack(page);
  await expect(page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true })).toBeChecked();
  await expect(page.getByLabel('Your ratings')).toContainText('Mushrooms3');
});

for (const route of ['Something different', 'Something easier', 'Something familiar']) {
  test(`${route} allows one extra batch and then an explicit manual handoff`, async ({ page }) => {
    await reachRefined(page);
    await page.getByRole('button', { name: 'What would help?', exact: true }).click();
    await page.getByRole('button', { name: new RegExp(`^${route}`) }).click();
    await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toBeVisible();
    await switchRecoveryRouteAndReturn(page, route);
    await expectDeckLayers(page, 3);
    for (let index = 0; index < 2; index++) {
      await page.getByRole('button', { name: 'Not this one', exact: true }).click();
      await expectDeckLayers(page, 2 - index);
    }
    const lastDish = await page.getByRole('heading', { level: 2 }).innerText();
    await page.getByRole('button', { name: 'Not this one', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Find my food', exact: true })).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toHaveCount(0);
    await expectNoOverflow(page);
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await expectDeckLayers(page, 1);
    await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Not this one', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
    await page.getByRole('button', { name: "I'll do it myself", exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: lastDish, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toBeVisible();
  });
}

test('refined exhaustion opens recovery and Help me choose offers one dish that can be reconsidered', async ({ page }) => {
  await reachRefined(page);
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /What would/ })).toBeVisible();
  await page.getByRole('button', { name: /Help me choose One best pick/ }).click();
  await switchRecoveryRouteAndReturn(page, 'Help me choose');
  await expect(page.getByRole('heading', { level: 1, name: /One good/ })).toBeVisible();
  await expectDeckLayers(page, 1);
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Previous card', exact: true })).toHaveCount(0);
  await expect(page.getByText('Swipe to browse', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Not this one', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Find my food', exact: true })).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toHaveCount(0);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /One good/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Not this one', exact: true }).click();
  await page.getByRole('button', { name: "I'll do it myself", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /Sorry, we/ })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /One good/ })).toBeVisible();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /One good/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
});

test('top-left Back walks through the visited discovery stages and ends at Home', async ({ page }) => {
  await reachRefined(page);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /Your kind/ })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /What feels/ })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /Your next/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic butter noodles', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /Hungry/ })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
});

test('a refined recipe returns to the exact dish card that opened it', async ({ page }) => {
  await reachRefined(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /More your/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
  await expectSinglePrimaryAction(page, "Let's cook it");
  await expectDeckLayers(page, 2);
});

test('the manual hub returns to its recovery chooser, then the original refined card', async ({ page }) => {
  await reachRefined(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await page.getByRole('button', { name: /^I'll do it myself/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
  await headerBack(page);
  await expectRecoveryChooser(page);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: /More your/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
});

for (const stage of [1, 2, 3, 4]) {
  test(`header Recipe hub returns to discovery stage ${stage} with its current card`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'The secondary header navigation is desktop-only.');
    if (stage === 1) await startDiscovery(page);
    else if (stage === 4) await reachRefined(page);
    else {
      await reachSenses(page);
      if (stage === 3) await page.getByRole('button', { name: 'Continue', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    const stageHeading = await page.getByRole('heading', { level: 1 }).innerText();
    const cardHeading = await page.getByRole('heading', { level: 2 }).innerText();
    const navigation = page.getByRole('navigation', { name: 'Main navigation' });
    await navigation.getByRole('button', { name: 'Recipe hub', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(stageHeading, { useInnerText: true });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(cardHeading, { useInnerText: true });
  });
}

test('header Find my food returns to the previous hub with its search and category', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'The secondary header navigation is desktop-only.');
  await page.getByRole('button', { name: /JustCookIt! I'll pick/ }).click();
  await page.getByRole('button', { name: 'Rice', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search for a dish', exact: true }).fill('mushroom');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Find my food', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Your next/ })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rice', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('searchbox', { name: 'Search for a dish', exact: true })).toHaveValue('mushroom');
});

test('header Recipe hub opened from a preview returns to that preview', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'The secondary header navigation is desktop-only.');
  await page.getByRole('button', { name: /JustCookIt! I'll pick/ }).click();
  await page.getByRole('button', { name: 'Preview Miso mushroom udon', exact: true }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Recipe hub', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
  await headerBack(page);
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Miso mushroom udon', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'JustCookIt!' })).toBeVisible();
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
  await expectDeckLayers(page, 2);
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta', exact: true })).toBeVisible();
  await expectDeckLayers(page, 3);
  await expectNoOverflow(page);
});

test('preference decks show remaining cards, restore previous layers, and reset on wrap or category changes', async ({ page }) => {
  await reachSenses(page);
  for (const remaining of [4, 3, 2, 1]) {
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckLayers(page, remaining);
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Saucy', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 5);
  await expect(page.getByRole('heading', { level: 2, name: 'Savoury', exact: true })).toBeVisible();
  await expectNoOverflow(page);

  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expectDeckLayers(page, 3);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectDeckLayers(page, 3);
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Ingredients', exact: true }).click();
  await expectDeckLayers(page, 3);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Cuisine', exact: true }).click();
  await expectDeckLayers(page, 3);

  await page.getByRole('button', { name: 'Show my dishes', exact: true }).click();
  await expectDeckLayers(page, 3);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectDeckLayers(page, 2);
});

test('decks cap visible layers at five when more than five cards remain', async ({ page }) => {
  // Extend only this browser's served fixture module; production data stays unchanged.
  await page.route(/\/src\/data\.ts(?:\?.*)?$/, async route => {
    const response = await route.fetch();
    const body = `${await response.text()}\nsensoryCues.push(
      { ...sensoryCues[0], id: 'deck-cap-extra-one', name: 'Extra cue one' },
      { ...sensoryCues[0], id: 'deck-cap-extra-two', name: 'Extra cue two' }
    );\n`;
    await route.fulfill({ response, body });
  });
  await page.reload();
  await reachSenses(page);
  // Seven, six, and five remaining cards all show one front and four backs.
  await expectDeckLayers(page, 5);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 5);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 5);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 4);
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectDeckLayers(page, 5);
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectDeckLayers(page, 5);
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
