import { expect, test, type Page } from './fixtures';
import { chooseMealRoute } from './dashboard';

async function expectNoOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
}

async function expectReadableLayout(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => page.evaluate(() => {
    const failures: string[] = [];
    const excluded = '.sr-only, .skip-link, [aria-hidden="true"], script, style';
    function check(element: Element, rect: DOMRect, label: string) {
      if (!rect.width || !rect.height) return;
      if (rect.left < -1 || rect.right > innerWidth + 1) failures.push(`${label}: outside viewport`);
      for (let parent: Element | null = element; parent && parent !== document.body; parent = parent.parentElement) {
        if (!['hidden', 'clip'].includes(getComputedStyle(parent).overflowX)
          && !parent.matches('button, h1, h2, h3, .main-content, .site-header')) continue;
        const bounds = parent.getBoundingClientRect();
        if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1) {
          failures.push(`${label}: outside ${parent.className || parent.tagName}`);
          break;
        }
      }
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!parent || !node.textContent?.trim() || parent.closest(excluded)
        || !parent.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) check(parent, rect, node.textContent.trim());
    }
    for (const element of document.querySelectorAll('button, input, select, textarea, a[href]')) {
      if (element.closest(excluded) || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      check(element, element.getBoundingClientRect(), element.getAttribute('aria-label') || element.textContent?.trim() || element.tagName);
    }
    return failures;
  })).toEqual([]);
}

async function expectRecoveryHeadingClear(page: Page) {
  await expect(page.locator('.recovery-mascot')).toBeVisible();
  await expect.poll(() => page.locator('.recovery-layout h1').evaluate(heading => {
    const mascot = document.querySelector('.recovery-mascot')!.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(heading);
    return [...range.getClientRects()].filter(rect => rect.width > 0
      && Math.min(rect.right, mascot.right) - Math.max(rect.left, mascot.left) > 1
      && Math.min(rect.bottom, mascot.bottom) - Math.max(rect.top, mascot.top) > 1).length;
  })).toBe(0);
}

async function expectDeckLayers(page: Page, total: number) {
  await expect(page.locator('.card-stack')).not.toHaveAttribute('data-replay', /.+/);
  await expect(page.locator('.card-stack > .playing-card')).toHaveCount(1);
  const backs = page.locator('.card-stack > .card-back');
  await expect(backs).toHaveCount(total - 1);
  for (let index = 0; index < total - 1; index++) {
    await expect(backs.nth(index)).toHaveAttribute('aria-hidden', 'true');
  }
}

async function pauseDeckAnimations(page: Page) {
  // Keep native animations and animationend events, but control their completion.
  await page.addStyleTag({ content: `
    .card-stack[data-replay='exit'] > .playing-card,
    .card-stack[data-replay='return'] > .deck-return-card { animation-play-state: paused !important; }
  ` });
}

async function finishDeckAnimation(page: Page, selector: string, name: string) {
  await page.locator(selector).evaluate((element, animationName) => {
    const animation = element.getAnimations().find(item => item instanceof CSSAnimation && item.animationName === animationName);
    if (!animation) throw new Error(`Missing native animation: ${animationName}`);
    animation.finish();
  }, name);
}

async function expectNoDeckReplay(page: Page) {
  await expect(page.locator('.card-stack')).not.toHaveAttribute('data-replay', /.+/);
  await expect(page.locator('.card-stack')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.deck-return-card')).toHaveCount(0);
}

async function expectDeckEnd(page: Page, advanceLabel: string) {
  await expect(page.getByRole('heading', { level: 2, name: 'You have reached the end of the deck', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'back to the top of the deck?', exact: true })).toBeVisible();
  await expect(page.locator('.playing-card').getByText('or swipe right to go back.', { exact: true })).toBeVisible();
  await expect(page.locator('.deck-end').getByRole('button', { name: advanceLabel, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: advanceLabel, exact: true })).toHaveCount(1);
  await expect(page.locator('.focus-body .action-row').getByRole('button')).toHaveCount(0);
  await expectNoDeckReplay(page);
}

async function expectFiniteDeckEnd(page: Page, advanceLabel = 'Continue') {
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing catches your eye?', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: advanceLabel, exact: true })).toBeVisible();
  await expect(page.locator('.playing-card').getByText('Swipe right to review these options.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'back to the top of the deck?', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Previous card', exact: true })).toBeEnabled();
  await expectNoDeckReplay(page);
}

async function continueFiniteDeck(page: Page, advanceLabel = 'Continue') {
  await expectFiniteDeckEnd(page, advanceLabel);
  await page.getByRole('button', { name: advanceLabel, exact: true }).click();
}

async function confirmDone(page: Page) {
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Confirm your selection?', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Confirming will take you back to the main dashboard.');
  await dialog.getByRole('button', { name: 'Confirm & go home', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
}

async function openLovedFood(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Loved food', exact: true })).toBeVisible();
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

async function switchToPremium(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('radio', { name: 'Premium', exact: true }).check();
  await headerBack(page);
}

async function choosePastaFromHub(page: Page) {
  await chooseMealRoute(page, 'I know what to cook!');
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
}

async function expectDiscoveryHeader(page: Page, stage: number) {
  const title = ['Dishes for you', 'Flavours & textures', 'Cuisines & ingredients', 'Your matches'][stage - 1];
  const heading = page.getByRole('heading', { level: 1, name: title, exact: true });
  const progress = page.getByRole('progressbar', { name: 'Discovery progress', exact: true });
  await expect(heading).toBeVisible();
  await expect(page.locator('.stage-intro')).toHaveText(title);
  await expect(progress).toHaveAttribute('aria-valuemin', '1');
  await expect(progress).toHaveAttribute('aria-valuemax', '4');
  await expect(progress).toHaveAttribute('aria-valuenow', String(stage));
  await expect(progress).toHaveAttribute('aria-valuetext', `Stage ${stage} of 4: ${title}`);
  const bars = progress.locator(':scope > span');
  await expect(bars).toHaveCount(4);
  expect(await bars.evaluateAll(elements => elements.map(element => ({
    complete: element.classList.contains('complete'), hidden: element.getAttribute('aria-hidden'),
  })))).toEqual([0, 1, 2, 3].map(index => ({ complete: index < stage, hidden: 'true' })));
  const [progressBounds, headingBounds] = await Promise.all([progress.boundingBox(), heading.boundingBox()]);
  if (!progressBounds || !headingBounds) throw new Error('The discovery heading and progress bars must be visible.');
  expect(progressBounds.y + progressBounds.height).toBeLessThanOrEqual(headingBounds.y);
}

async function expectPlainPageHeading(page: Page, title: string) {
  const heading = page.getByRole('heading', { level: 1, name: title, exact: true });
  await expect(heading).toBeVisible();
  await expect(page.locator('.page-heading').filter({ has: heading })).toHaveText(title);
  await expect(page.getByRole('progressbar', { name: 'Discovery progress', exact: true })).toHaveCount(0);
}

async function expectRecoveryChooser(page: Page) {
  await expectPlainPageHeading(page, 'What would help?');
  for (const name of ['Something different', 'Something easier', 'Help me choose', 'Something familiar', "I'll do it myself"]) {
    await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
  }
}

async function switchRecoveryRouteAndReturn(page: Page, original: string) {
  await headerBack(page);
  await expectRecoveryChooser(page);
  const alternative = original === 'Something different' ? 'Something easier' : 'Something different';
  await page.getByRole('button', { name: new RegExp(`^${alternative}`) }).click();
  await expectPlainPageHeading(page, alternative);
  await headerBack(page);
  await expectRecoveryChooser(page);
  await page.getByRole('button', { name: new RegExp(`^${original}`) }).click();
  await expectPlainPageHeading(page, original);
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
  await chooseMealRoute(page, 'what should I cook?');
  await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, "Let's cook it");
  await expectDeckLayers(page, 3);
}

async function reachSenses(page: Page) {
  await startDiscovery(page);
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await continueFiniteDeck(page, 'Choose flavours & textures');
  await expect(page.getByRole('heading', { level: 1, name: 'Flavours & textures', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next cue', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, 'Choose cuisines & ingredients');
  await expectDeckLayers(page, 5);
}

async function reachRefined(page: Page) {
  await reachSenses(page);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your matches', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  await expectSinglePrimaryAction(page, "Let's cook it");
  await expectDeckLayers(page, 3);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('narrow screens keep readable text and controls inside their visible containers', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'This journey explicitly uses a narrow mobile viewport.');
  await page.setViewportSize({ width: 280, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const check = (screen: string) => test.step(screen, () => expectReadableLayout(page));
  await check('dashboard and Settings control');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await check('Settings');
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  await check('empty gallery');
  await headerBack(page);
  await headerBack(page);

  await startDiscovery(page);
  await check('initial dish');
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await check('initial deck end frame');
  await continueFiniteDeck(page, 'Choose flavours & textures');
  await check('sensory preferences');
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await check('taste preferences and category controls');
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await check('refined dishes');
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await check('recovery choices');
  await expectRecoveryHeadingClear(page);
  await page.getByRole('button', { name: /^Something different/ }).click();
  await check('assisted dishes');
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await check('recovery deck end frame');
  await continueFiniteDeck(page);
  await check('apology');
  await page.getByRole('button', { name: "I'll do it myself", exact: true }).click();
  await check('recipe hub and category controls');
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await check('recipe preview');
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await check('Free main recipe');
  await expect(page.getByRole('heading', { name: 'Fancy a side?' })).toHaveCount(0);
  await confirmDone(page);
  await switchToPremium(page);
  await check('Premium dashboard');
  await choosePastaFromHub(page);
  await check('Premium main recipe and pairings');
  await page.getByRole('button', { name: 'Preview Crunchy cucumber salad', exact: true }).click();
  await check('side preview');
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await check('side recipe');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await check('Done confirmation');
  await page.getByRole('button', { name: 'Confirm & go home', exact: true }).click();
  await openLovedFood(page);
  await check('saved dish gallery');
});

test('short phone screens expose both dashboard routes and keep recovery art clear of the heading', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'This journey explicitly uses short mobile viewports.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 640 }]) {
    await test.step(`${viewport.width} by ${viewport.height}`, async () => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await page.getByRole('button', { name: 'Open meal choices', exact: true }).click();
      await expect(page.getByRole('button', { name: 'what should I cook?', exact: true })).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('button', { name: 'I know what to cook!', exact: true })).toBeInViewport({ ratio: 1 });
      await expectReadableLayout(page);
      await reachRefined(page);
      await page.getByRole('button', { name: 'What would help?', exact: true }).click();
      await expectRecoveryHeadingClear(page);
      await expectReadableLayout(page);
    });
  }
});

test('Settings shows the active demo account and Free Loved food stays empty after a recipe preview', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings', exact: true })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Account', exact: true })).toBeVisible();
  await expect(main.getByText('Demo cook', { exact: true })).toBeVisible();
  await expect(main.getByText('Local demo profile', { exact: true })).toBeVisible();
  await expect(main.getByRole('radio', { name: 'Free', exact: true })).toBeChecked();
  await expect(main.getByRole('radio', { name: 'Premium', exact: true })).not.toBeChecked();
  await main.getByRole('button', { name: 'View profile', exact: true }).click();
  await expect(main.getByRole('heading', { name: 'Your profile', exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: 'Your cooking stats', exact: true })).toHaveCount(0);
  await headerBack(page);
  await expectNoOverflow(page);
  await main.getByRole('button', { name: 'Loved food', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Loved food', exact: true })).toBeVisible();
  const emptyGallery = main.getByText('Choose a dish to cook and it will appear here.', { exact: true });
  await expect(emptyGallery).toBeVisible();
  await expect(main.getByRole('listitem')).toHaveCount(0);
  await expectNoOverflow(page);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Settings', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);

  await chooseMealRoute(page, 'I know what to cook!');
  await page.getByRole('button', { name: 'Preview Miso mushroom udon', exact: true }).click();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await headerBack(page);
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await openLovedFood(page);
  await expect(emptyGallery).toBeVisible();
  await expect(main.getByRole('list', { name: 'Loved dishes', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await page.reload();
  await openLovedFood(page);
  await expect(emptyGallery).toBeVisible();
  await expect(main.getByRole('list', { name: 'Loved dishes', exact: true })).toHaveCount(0);
  await expect(main.getByRole('heading', { name: 'Your choices', exact: true })).toHaveCount(0);
});

test('Loved food keeps each main and side choice newest first in a persistent two-column gallery', async ({ page }) => {
  await switchToPremium(page);
  await openLovedFood(page);
  const dishes = page.getByRole('list', { name: 'Loved dishes', exact: true }).getByRole('listitem');
  const seededNames = await dishes.getByRole('heading').allTextContents();
  await headerBack(page);
  await headerBack(page);
  await choosePastaFromHub(page);
  await page.getByRole('button', { name: 'Preview Crunchy cucumber salad', exact: true }).click();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await confirmDone(page);
  await openLovedFood(page);
  await expect(page.getByRole('heading', { name: 'Your choices', exact: true })).toBeVisible();
  await expect(dishes.getByRole('heading')).toHaveText(['Crunchy cucumber salad', 'Tomato & garlic pasta', ...seededNames]);

  await headerBack(page);
  await headerBack(page);
  await choosePastaFromHub(page);
  await confirmDone(page);
  await openLovedFood(page);
  const expectedNames = ['Tomato & garlic pasta', 'Crunchy cucumber salad', 'Tomato & garlic pasta'];
  await expect(dishes.getByRole('heading')).toHaveText([...expectedNames, ...seededNames]);
  for (let index = 0; index < expectedNames.length; index++) {
    const dish = dishes.nth(index);
    const photo = dish.locator('img, svg[role="img"]');
    await expect(photo).toHaveCount(1);
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate(element => !(element instanceof HTMLImageElement)
      || (element.complete && element.naturalWidth > 0))).toBe(true);
    await expect(dish.getByRole('heading', { name: expectedNames[index], exact: true })).toBeVisible();
    await expect(dish.getByRole('button', { name: `Edit ${expectedNames[index]}`, exact: true })).toBeVisible();
  }
  const bounds = await Promise.all([0, 1, 2].map(index => dishes.nth(index).boundingBox()));
  const [first, second, third] = bounds;
  if (!first || !second || !third) throw new Error('All three history cards must be visible.');
  expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(1);
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(Math.abs(third.x - first.x)).toBeLessThanOrEqual(1);
  expect(third.y).toBeGreaterThan(first.y + first.height);
  await expectNoOverflow(page);

  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await page.reload();
  await openLovedFood(page);
  await expect(dishes.getByRole('heading')).toHaveText([...expectedNames, ...seededNames]);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Settings', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
});

test('holding a Loved food card reveals its delete button while a tap or drag leaves it alone', async ({ page }, testInfo) => {
  await startDiscovery(page);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await confirmDone(page);
  await openLovedFood(page);

  const dishes = page.getByRole('list', { name: 'Loved dishes', exact: true });
  const card = dishes.getByRole('listitem');
  const edit = card.getByRole('button', { name: 'Edit Tomato & garlic pasta', exact: true });
  const remove = card.getByRole('button', { name: 'Delete Tomato & garlic pasta', exact: true });
  await page.clock.install();
  await edit.click();
  await page.clock.fastForward(1000);
  await expect(remove).toHaveCount(0);

  const touch = testInfo.project.use.hasTouch ? await page.context().newCDPSession(page) : null;
  async function pressCard() {
    await edit.scrollIntoViewIfNeeded();
    const bounds = await edit.boundingBox();
    if (!bounds) throw new Error('The saved dish must be visible.');
    const point = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    else {
      await page.mouse.move(point.x, point.y);
      await page.mouse.down();
    }
    return point;
  }
  async function releaseCard() {
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.mouse.up();
  }
  const start = await pressCard();
  if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x, y: start.y - 40 }] });
  else await page.mouse.move(start.x, start.y - 40);
  await page.clock.fastForward(1000);
  await expect(remove).toHaveCount(0);
  await releaseCard();

  // Re-enter after scrolling so the new hold starts on a stationary card.
  await headerBack(page);
  await page.getByRole('button', { name: 'Loved food', exact: true }).click();
  const width = (await card.boundingBox())!.width;
  await pressCard();
  await expect.poll(async () => (await card.boundingBox())!.width, { intervals: [16, 32] }).toBeGreaterThan(width + 1);
  await expect(remove).toBeVisible();
  await expect(card).toHaveCSS('animation-name', 'loved-food-settle');
  await releaseCard();
  await expect(dishes.getByRole('listitem')).toHaveCount(1);
  const [cardBounds, deleteBounds] = await Promise.all([card.boundingBox(), remove.boundingBox()]);
  if (!cardBounds || !deleteBounds) throw new Error('The saved dish and its delete button must be visible.');
  expect(deleteBounds.x + deleteBounds.width / 2).toBeLessThan(cardBounds.x + cardBounds.width / 2);
  expect(deleteBounds.y + deleteBounds.height / 2).toBeLessThan(cardBounds.y + cardBounds.height / 2);
  await remove.click();
  await expect(dishes).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0);
  await expect(page.getByText('Choose a dish to cook and it will appear here.', { exact: true })).toBeVisible();
  await touch?.detach();
});

test('Loved food keyboard deletion persists for one repeat choice and later picks still save', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Populate the format written by the original gallery to exercise existing browser histories.
  await page.evaluate(() => {
    ['tomato-pasta', 'crunchy-cucumber', 'tomato-pasta'].forEach((recipeId, index) => {
      localStorage.setItem(`whatthecook.selection-history.v1.previous.${index}`, JSON.stringify({
        recipeId, selectedAt: `2020-11-01T10:00:0${index}.000Z`, source: 'hub',
      }));
    });
  });
  await page.reload();
  await openLovedFood(page);
  const dishes = page.getByRole('list', { name: 'Loved dishes', exact: true });
  const pasta = 'Tomato & garlic pasta';
  const cucumber = 'Crunchy cucumber salad';
  const edit = dishes.getByRole('button', { name: `Edit ${pasta}`, exact: true }).last();
  const remove = dishes.getByRole('button', { name: `Delete ${pasta}`, exact: true });
  await edit.press('Enter');
  await expect(remove).toBeFocused();
  await expect(dishes.getByRole('listitem').last()).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(remove).toHaveCount(0);
  await expect(edit).toBeFocused();
  await edit.press('Space');
  await expect(remove).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dishes.getByRole('heading')).toHaveText([pasta, cucumber]);

  await headerBack(page);
  await headerBack(page);
  await startDiscovery(page);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await confirmDone(page);
  await page.reload();
  await openLovedFood(page);
  await expect(dishes.getByRole('heading')).toHaveText([pasta, pasta, cucumber]);
});

test('manual browsing stays a preview until commitment and side recipes return through their preview', async ({ page }) => {
  await switchToPremium(page);
  await expect(page.locator('.header-back')).toHaveCount(0);
  await expectNoOverflow(page);
  await chooseMealRoute(page, 'I know what to cook!');
  await headerBack(page);
  await expect(page.getByRole('button', { name: 'what should I cook?', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
  await chooseMealRoute(page, 'I know what to cook!');
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toHaveCount(0);
  await expectNoOverflow(page);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true }).click();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByText('Illustrative values · per serving', { exact: true })).toBeVisible();
  await expectNoOverflow(page);
  await headerBack(page);
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await page.getByRole('button', { name: 'Preview Crunchy cucumber salad', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Crunchy cucumber salad' })).toBeVisible();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fancy a side?' })).toHaveCount(0);
  await headerBack(page);
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Crunchy cucumber salad' })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Tomato & garlic pasta' })).toBeVisible();
  await confirmDone(page);
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
});

test('the first discovery dish can open the full recipe immediately', async ({ page }) => {
  await startDiscovery(page);
  await expectNoOverflow(page);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ingredients', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toHaveCount(0);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Dishes for you', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Tomato & garlic pasta', exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await confirmDone(page);
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
});

for (const view of ['main', 'side']) {
  test(`Done on the ${view} recipe asks before leaving and supports modal keyboard navigation and cancellation`, async ({ page }) => {
    if (view === 'side') {
      await switchToPremium(page);
      await choosePastaFromHub(page);
      await page.getByRole('button', { name: 'Preview Crunchy cucumber salad', exact: true }).click();
      await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
    } else {
      await startDiscovery(page);
      await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
    }
    const recipeName = view === 'side' ? 'Crunchy cucumber salad' : 'Tomato & garlic pasta';
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Confirm your selection?', exact: true });

    await done.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Confirming will take you back to the main dashboard.');
    expect(await dialog.evaluate(element => element instanceof HTMLDialogElement && element.open && element.matches(':modal'))).toBe(true);
    const bounds = await dialog.boundingBox();
    const viewport = page.viewportSize();
    if (!bounds || !viewport) throw new Error('The confirmation dialog must fit in the viewport.');
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height + 1);

    const cancel = dialog.getByRole('button', { name: 'Keep viewing recipe', exact: true });
    await expect(cancel).toBeFocused();
    for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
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
    await cancel.focus();
    await page.locator('.header-back').evaluate(element => (element as HTMLButtonElement).focus());
    await expect(cancel).toBeFocused();
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(done).toBeFocused();
    await expect(page.getByRole('heading', { level: 1, name: recipeName, exact: true })).toBeVisible();

    await done.click();
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(done).toBeFocused();
    await expect(page.getByRole('heading', { level: 1, name: recipeName, exact: true })).toBeVisible();
    await confirmDone(page);
  });
}

test('the dashboard never shows Back after logo entry from discovery or the recipe hub', async ({ page }) => {
  await startDiscovery(page);
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
  await chooseMealRoute(page, 'I know what to cook!');
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open meal choices', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
  await startDiscovery(page);
  await headerBack(page);
  await expect(page.getByRole('button', { name: 'what should I cook?', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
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
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await expectNoOverflow(page);
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(1);
  await expectSinglePrimaryAction(page, 'Find my dishes');
  await page.getByRole('radio', { name: '4 out of 5 for Italian', exact: true }).check();
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true }).check();
  await page.getByRole('button', { name: 'Ingredients', exact: true }).click();
  await page.getByRole('radio', { name: '3 out of 5 for Mushrooms', exact: true }).check();
  await page.getByRole('button', { name: 'Cuisine', exact: true }).click();
  await expect(page.getByRole('radio', { name: '4 out of 5 for Italian', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await expect(page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await expectNoOverflow(page);
  await headerBack(page);
  await expect(page.getByRole('radio', { name: '5 out of 5 for Tofu', exact: true })).toBeChecked();
  await expect(page.getByLabel('Your ratings')).toContainText('Mushrooms3');
});

for (const route of ['Something different', 'Something easier', 'Something familiar']) {
  test(`${route} allows one extra batch and waits for Continue before the manual handoff`, async ({ page }) => {
    await reachRefined(page);
    await page.getByRole('button', { name: 'What would help?', exact: true }).click();
    await page.getByRole('button', { name: new RegExp(`^${route}`) }).click();
    await expectSinglePrimaryAction(page, "Let's cook it");
    await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
    await switchRecoveryRouteAndReturn(page, route);
    await expectDeckLayers(page, 3);
    for (let index = 0; index < 2; index++) {
      await page.getByRole('button', { name: 'Next card', exact: true }).click();
      await expectDeckLayers(page, 2 - index);
    }
    const lastDish = await page.getByRole('heading', { level: 2 }).innerText();
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectFiniteDeckEnd(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Sorry, no match this time', exact: true })).toHaveCount(0);
    await page.locator('.playing-card').press('ArrowRight');
    await expectFiniteDeckEnd(page);
    await page.locator('.playing-card').press('ArrowLeft');
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await expectDeckLayers(page, 1);
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await continueFiniteDeck(page);
    await expectPlainPageHeading(page, 'Sorry, no match this time');
    await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Find my food', exact: true })).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toHaveCount(0);
    await expectNoOverflow(page);
    await headerBack(page);
    await expectFiniteDeckEnd(page);
    await continueFiniteDeck(page);
    await page.getByRole('button', { name: "I'll do it myself", exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview Tomato & garlic pasta', exact: true })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Sorry, no match this time', exact: true })).toBeVisible();
    await headerBack(page);
    await expectFiniteDeckEnd(page);
    await page.getByRole('button', { name: 'Previous card', exact: true }).click();
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: lastDish, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 2, name: lastDish, exact: true })).toBeVisible();
    await expectSinglePrimaryAction(page, "Let's cook it");
    await expect(page.getByRole('button', { name: 'Not this one', exact: true })).toHaveCount(0);
  });
}

test('continuing past the refined deck opens recovery and Help me choose remains a single choice', async ({ page }) => {
  await reachRefined(page);
  for (let index = 0; index < 3; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await continueFiniteDeck(page, 'What else can I try?');
  await expect(page.getByRole('heading', { level: 1, name: 'What would help?', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Help me choose One best pick/ }).click();
  await switchRecoveryRouteAndReturn(page, 'Help me choose');
  await expect(page.getByRole('heading', { level: 1, name: 'Help me choose', exact: true })).toBeVisible();
  await expectDeckLayers(page, 1);
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Previous card', exact: true })).toHaveCount(0);
  await expect(page.getByText('Swipe to browse', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Not this one', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sorry, no match this time', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Find my food', exact: true })).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toHaveCount(0);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Help me choose', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Not this one', exact: true }).click();
  await page.getByRole('button', { name: "I'll do it myself", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Sorry, no match this time', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Help me choose', exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Method', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Help me choose', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic mushroom rice', exact: true })).toBeVisible();
});

for (const tier of ['Free', 'Premium']) {
  test(`${tier} finite discovery decks wait for their next-step action and restore their end frame on Back`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: tier === 'Premium' ? 'reduce' : 'no-preference' });
    if (tier === 'Premium') await switchToPremium(page);
    await chooseMealRoute(page, 'what should I cook?');
    await expectDeckLayers(page, tier === 'Premium' ? 4 : 3);
    const next = page.getByRole('button', { name: 'Next card', exact: true });
    for (let index = 1; index < (tier === 'Premium' ? 4 : 3); index++) await next.click();
    const card = page.locator('.card-stack > .playing-card');
    const lastSize = await card.evaluate(element => ({ width: element.clientWidth, height: element.clientHeight }));
    await next.click();
    await expectFiniteDeckEnd(page, 'Choose flavours & textures');
    expect(await card.evaluate(element => ({ width: element.clientWidth, height: element.clientHeight }))).toEqual(lastSize);
    await expect(page.getByRole('heading', { level: 1, name: 'Dishes for you', exact: true })).toBeVisible();
    await card.press('ArrowRight');
    await expectFiniteDeckEnd(page, 'Choose flavours & textures');
    await card.scrollIntoViewIfNeeded();
    if (testInfo.project.name === 'mobile') {
      const bounds = await card.boundingBox();
      if (!bounds) throw new Error('The finite end frame is not visible.');
      const session = await page.context().newCDPSession(page);
      const y = bounds.y + 24;
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + bounds.width * .2, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width * .5, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width * .8, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
    } else {
      await card.press('ArrowLeft');
    }
    await expect(page.getByRole('heading', { level: 2, name: 'Garlic butter noodles', exact: true })).toBeVisible();
    await expectSinglePrimaryAction(page, "Let's cook it");
    await next.click();
    await continueFiniteDeck(page, 'Choose flavours & textures');
    await expect(page.getByRole('heading', { level: 1, name: 'Flavours & textures', exact: true })).toBeVisible();
    await headerBack(page);
    await expectFiniteDeckEnd(page, 'Choose flavours & textures');
    await continueFiniteDeck(page, 'Choose flavours & textures');
    await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
    await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
    await expectDeckLayers(page, 3);
    for (let index = 0; index < 2; index++) await next.click();
    const lastRefined = await page.getByRole('heading', { level: 2 }).innerText();
    await next.click();
    await expectFiniteDeckEnd(page, 'What else can I try?');
    await expect(page.getByRole('heading', { level: 1, name: 'Your matches', exact: true })).toBeVisible();
    await expectReadableLayout(page);
    await continueFiniteDeck(page, 'What else can I try?');
    await expectRecoveryChooser(page);
    await headerBack(page);
    await expectFiniteDeckEnd(page, 'What else can I try?');
    await page.getByRole('button', { name: 'Previous card', exact: true }).click();
    await expect(page.getByRole('heading', { level: 2, name: lastRefined, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'What would help?', exact: true })).toBeVisible();
    await expectSinglePrimaryAction(page, "Let's cook it");
  });
}

test('top-left Back walks through the visited discovery stages and ends at Home', async ({ page }) => {
  await reachRefined(page);
  await expectDiscoveryHeader(page, 4);
  await headerBack(page);
  await expectDiscoveryHeader(page, 3);
  await headerBack(page);
  await expectDiscoveryHeader(page, 2);
  await headerBack(page);
  await expectDiscoveryHeader(page, 1);
  await expectFiniteDeckEnd(page, 'Choose flavours & textures');
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Garlic butter noodles', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('button', { name: 'what should I cook?', exact: true })).toBeVisible();
  await expect(page.locator('.header-back')).toHaveCount(0);
  await expect(page.getByRole('progressbar', { name: 'Discovery progress', exact: true })).toHaveCount(0);
});

test('a refined recipe returns to the exact dish card that opened it', async ({ page }) => {
  await reachRefined(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Your matches', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
  await expectSinglePrimaryAction(page, "Let's cook it");
  await expectDeckLayers(page, 2);
});

test('the manual hub returns to its recovery chooser, then the original refined card', async ({ page }) => {
  await reachRefined(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'What would help?', exact: true }).click();
  await page.getByRole('button', { name: /^I'll do it myself/ }).click();
  await expectPlainPageHeading(page, 'Recipe hub');
  await headerBack(page);
  await expectRecoveryChooser(page);
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Your matches', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy tofu rice bowl', exact: true })).toBeVisible();
});

for (const stage of [1, 2, 3, 4]) {
  test(`header Recipe hub returns to discovery stage ${stage} with its current card`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'The secondary header navigation is desktop-only.');
    if (stage === 1) await startDiscovery(page);
    else if (stage === 4) await reachRefined(page);
    else {
      await reachSenses(page);
      if (stage === 3) await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    const stageHeading = await page.getByRole('heading', { level: 1 }).innerText();
    const cardHeading = await page.getByRole('heading', { level: 2 }).innerText();
    const navigation = page.getByRole('navigation', { name: 'Main navigation' });
    await navigation.getByRole('button', { name: 'Recipe hub', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
    await headerBack(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(stageHeading, { useInnerText: true });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(cardHeading, { useInnerText: true });
  });
}

test('header Find my food returns to the previous hub with its search and category', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'The secondary header navigation is desktop-only.');
  await chooseMealRoute(page, 'I know what to cook!');
  await page.getByRole('button', { name: 'Rice', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search for a dish', exact: true }).fill('mushroom');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Find my food', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dishes for you', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rice', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('searchbox', { name: 'Search for a dish', exact: true })).toHaveValue('mushroom');
});

test('header Recipe hub opened from a preview returns to that preview', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'The secondary header navigation is desktop-only.');
  await chooseMealRoute(page, 'I know what to cook!');
  await page.getByRole('button', { name: 'Preview Miso mushroom udon', exact: true }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Recipe hub', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Miso mushroom udon', exact: true })).toBeVisible();
  await headerBack(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Recipe hub', exact: true })).toBeVisible();
});

test('search and categories combine, survive previews, and recover from no results', async ({ page }) => {
  await chooseMealRoute(page, 'I know what to cook!');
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

test('preference decks show remaining cards, restore previous layers, and reset on explicit restart or category changes', async ({ page }) => {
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
  await expectDeckEnd(page, 'Choose cuisines & ingredients');
  await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
  await expectDeckLayers(page, 5);
  await expect(page.getByRole('heading', { level: 2, name: 'Savoury', exact: true })).toBeVisible();
  await expectNoOverflow(page);

  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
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

  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await expectDeckLayers(page, 3);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 1);
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectDeckLayers(page, 2);
});

for (const tier of ['Free', 'Premium']) {
  test(`${tier} preference end frame preserves sizing and ratings and names the next stage`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (tier === 'Premium') await switchToPremium(page);
    await chooseMealRoute(page, 'what should I cook?');
    const next = page.getByRole('button', { name: 'Next card', exact: true });
    for (let index = 0; index < (tier === 'Premium' ? 4 : 3); index++) await next.click();
    await continueFiniteDeck(page, 'Choose flavours & textures');
    await expect(page.getByRole('heading', { level: 1, name: 'Flavours & textures', exact: true })).toBeVisible();
    await page.getByRole('radio', { name: '5 out of 5 for Savoury', exact: true }).check();
    for (let index = 0; index < 4; index++) await next.click();
    await page.getByRole('radio', { name: '2 out of 5 for Saucy', exact: true }).check();
    const card = page.locator('.card-stack > .playing-card');
    const geometry = () => card.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { width: bounds.width, height: bounds.height, border: style.border, radius: style.borderRadius };
    });
    const finalCard = await geometry();
    await next.click();
    await expectDeckEnd(page, 'Choose cuisines & ingredients');
    expect(await geometry()).toEqual(finalCard);
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Saucy', exact: true })).toHaveCount(0);
    await expect(page.locator('.card-back')).toHaveCount(0);
    await expect(page.locator('.rating-history')).toContainText('Savoury5');
    await expect(page.locator('.rating-history')).toContainText('Saucy2');

    await card.focus();
    await page.keyboard.press('ArrowRight');
    await expectDeckEnd(page, 'Choose cuisines & ingredients');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('heading', { level: 2, name: 'Saucy', exact: true })).toBeVisible();
    await expect(page.getByRole('radio', { name: '2 out of 5 for Saucy', exact: true })).toBeChecked();
    await next.click();
    await expectDeckEnd(page, 'Choose cuisines & ingredients');
    await card.scrollIntoViewIfNeeded();
    const bounds = await card.boundingBox();
    if (!bounds) throw new Error('The end frame is not visible.');
    const y = bounds.y + 24;
    if (testInfo.project.name === 'mobile') {
      const session = await page.context().newCDPSession(page);
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + bounds.width * .2, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width * .5, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width * .8, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
    } else {
      await page.mouse.move(bounds.x + bounds.width * .2, y);
      await page.mouse.down();
      await page.mouse.move(bounds.x + bounds.width * .8, y, { steps: 4 });
      await page.mouse.up();
    }
    await expect(page.getByRole('heading', { level: 2, name: 'Saucy', exact: true })).toBeVisible();
    await expectDeckLayers(page, 1);
    await next.click();
    await page.getByRole('button', { name: 'Previous card', exact: true }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Saucy', exact: true })).toBeVisible();

    await page.setViewportSize(testInfo.project.name === 'mobile' ? { width: 280, height: 568 } : { width: 768, height: 900 });
    const resizedCard = await geometry();
    await next.click();
    await expectDeckEnd(page, 'Choose cuisines & ingredients');
    expect(await geometry()).toEqual(resizedCard);
    await expectReadableLayout(page);
    const hintBounds = await card.getByText('or swipe right to go back.', { exact: true }).boundingBox();
    const advanceBounds = await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).boundingBox();
    if (!hintBounds || !advanceBounds) throw new Error('The end-frame hint and next-stage button must be visible.');
    expect(advanceBounds.y).toBeGreaterThanOrEqual(hintBounds.y + hintBounds.height);
    await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Cuisines & ingredients', exact: true })).toBeVisible();
    await expectSinglePrimaryAction(page, 'Find my dishes');
    await expect(page.locator('.deck-end')).toHaveCount(0);
    await headerBack(page);
    await expectDeckEnd(page, 'Choose cuisines & ingredients');
    await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
    await expectNoDeckReplay(page);
    await expect(page.getByRole('radio', { name: '5 out of 5 for Savoury', exact: true })).toBeChecked();
    await expectDeckLayers(page, 5);
    await expectSinglePrimaryAction(page, 'Choose cuisines & ingredients');
    await expect(page.locator('.deck-end')).toHaveCount(0);
    await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
    await page.getByRole('radio', { name: '4 out of 5 for Italian', exact: true }).check();
    for (let index = 0; index < 3; index++) await next.click();
    await expectDeckEnd(page, 'Find my dishes');
    await expectReadableLayout(page);
    await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Your matches', exact: true })).toBeVisible();
    await headerBack(page);
    await expectDeckEnd(page, 'Find my dishes');
    await expect(page.locator('.rating-history')).toContainText('Italian4');
    await page.getByRole('button', { name: 'Previous card', exact: true }).click();
    await expectSinglePrimaryAction(page, 'Find my dishes');
    await expect(page.locator('.deck-end')).toHaveCount(0);
  });
}

test('each taste category has its own end frame and keeps category and progression controls available', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await reachSenses(page);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  for (const [category, count, first] of [
    ['Cuisine', 3, 'Italian'], ['Protein', 2, 'Tofu'], ['Ingredients', 3, 'Mushrooms'],
  ] as const) {
    await page.getByRole('button', { name: category, exact: true }).click();
    for (let index = 0; index < count; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckEnd(page, 'Find my dishes');
    for (const name of ['Cuisine', 'Protein', 'Ingredients', 'Find my dishes']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeEnabled();
    }
    await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
    await expect(page.getByRole('button', { name: category, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { level: 2, name: first, exact: true })).toBeVisible();
    for (let index = 0; index < count; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckEnd(page, 'Find my dishes');
  }
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your matches', exact: true })).toBeVisible();
  await headerBack(page);
  await expectDeckEnd(page, 'Find my dishes');
  await expect(page.getByRole('button', { name: 'Ingredients', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('opening discovery deals the actual cards from back to front and browsing keeps the deck in place', async ({ page }) => {
  await page.addStyleTag({ content: ".card-stack[data-replay='intro'] > .deck-return-card { animation-play-state: paused !important; }" });
  await chooseMealRoute(page, 'what should I cook?');
  const stack = page.locator('.card-stack');
  const arrivals = stack.locator('.deck-return-card');
  await expect(stack).toHaveAttribute('data-replay', 'intro');
  await expect(stack.locator('.playing-card')).toHaveCSS('opacity', '0');
  const keys = ['buttery-noodles', 'mushroom-rice', 'tomato-pasta'];
  for (const [order, key] of keys.entries()) {
    await expect(arrivals.nth(order)).toHaveAttribute('data-card-key', key);
    await expect(arrivals.nth(order)).toHaveCSS('animation-name', 'deck-return');
    await finishDeckAnimation(page, `.deck-return-card[data-card-key='${key}']`, 'deck-return');
  }
  await expectDeckLayers(page, 3);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckLayers(page, 2);
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await headerBack(page);
  await expect(stack).toHaveAttribute('data-replay', 'intro');
  await expect(arrivals).toHaveCount(2);
  await expect(arrivals.last()).toHaveAttribute('data-card-key', 'mushroom-rice');
  await page.emulateMedia({ reducedMotion: 'reduce' });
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

for (const deck of [
  { name: 'Senses', keys: ['saucy', 'crisp', 'chewy', 'soft', 'savoury'], names: ['Saucy', 'Crisp', 'Chewy', 'Soft', 'Savoury'] },
  { name: 'Protein', keys: ['cheese', 'tofu'], names: ['Cheese', 'Tofu'] },
]) {
  test(`${deck.name} restarts only on request and returns every cue in reverse order`, async ({ page }) => {
    await reachSenses(page);
    const advanceLabel = deck.name === 'Senses' ? 'Choose cuisines & ingredients' : 'Find my dishes';
    if (deck.name === 'Protein') {
      await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
      await page.getByRole('button', { name: 'Protein', exact: true }).click();
    }
    for (let index = 1; index < deck.keys.length; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckLayers(page, 1);
    await pauseDeckAnimations(page);
    const stack = page.locator('.card-stack');
    const front = stack.locator(':scope > .playing-card');
    await front.focus();
    await page.keyboard.press('ArrowRight');
    await expectDeckEnd(page, advanceLabel);
    await expect(front.locator('.card-content')).toHaveAttribute('inert', '');
    await expect(page.getByRole('heading', { level: 2, name: deck.names[0], exact: true })).toHaveCount(0);
    await front.focus();
    for (let index = 0; index < 3; index++) await page.keyboard.press('ArrowRight');
    await expectDeckEnd(page, advanceLabel);
    await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
    await expect(stack).toHaveAttribute('data-replay', 'exit');
    await expect(front.locator('.deck-end')).toHaveAttribute('inert', '');
    expect(await page.getByRole('button', { name: advanceLabel, exact: true }).evaluate(button => {
      button.focus();
      return document.activeElement === button;
    })).toBe(false);
    await expect(page.locator('.focus-body .action-row').getByRole('button')).toHaveCount(0);
    await expect(stack).toHaveAttribute('aria-busy', 'true');
    await expect(page.getByRole('button', { name: 'Next card', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Previous card', exact: true })).toBeDisabled();
    await expect(front.locator('.card-content h2')).toHaveText(deck.names[0]);
    for (let index = 0; index < 3; index++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    if (deck.name === 'Protein') await page.getByRole('button', { name: 'Protein', exact: true }).click();
    await expect(stack).toHaveAttribute('data-replay', 'exit');
    await expect(front.locator('.card-content h2')).toHaveText(deck.names[0]);

    await finishDeckAnimation(page, '.card-stack > .playing-card', 'deck-exit');
    await expect(stack).toHaveAttribute('data-replay', 'return');
    await expectSinglePrimaryAction(page, advanceLabel);
    const returning = stack.locator(':scope > .deck-return-card');
    await expect(returning).toHaveCount(deck.keys.length);
    expect(await returning.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-key')))).toEqual(deck.keys);
    await expect(returning.locator('h2')).toHaveText(deck.names);
    await expect(returning.locator('.card-photo')).toHaveCount(deck.keys.length);
    await expect(front).toHaveCSS('opacity', '0');
    await expect(front.locator('.card-content')).toHaveAttribute('inert', '');
    const flights = await returning.evaluateAll(elements => elements.map(element => {
      const animation = element.getAnimations().find(item => item instanceof CSSAnimation && item.animationName === 'deck-return');
      if (!animation?.effect) throw new Error('A returning cue is missing its flight animation.');
      return { delay: animation.effect.getTiming().delay ?? 0, right: element.getBoundingClientRect().right, hidden: element.getAttribute('aria-hidden') };
    }));
    const stackBounds = await stack.boundingBox();
    if (!stackBounds) throw new Error('The rebuilding deck is not visible.');
    for (let index = 0; index < flights.length; index++) {
      expect(flights[index].hidden).toBe('true');
      expect(flights[index].right).toBeLessThan(stackBounds.x);
      if (index > 0) expect(flights[index].delay).toBeGreaterThan(flights[index - 1].delay);
    }
    await front.focus();
    for (let index = 0; index < 3; index++) await page.keyboard.press('ArrowRight');
    for (const key of deck.keys.slice(0, -1)) {
      await finishDeckAnimation(page, `.deck-return-card[data-card-key='${key}']`, 'deck-return');
      await expect(stack).toHaveAttribute('data-replay', 'return');
    }
    await finishDeckAnimation(page, `.deck-return-card[data-card-key='${deck.keys.at(-1)}']`, 'deck-return');
    await expectNoDeckReplay(page);
    await expectDeckLayers(page, deck.keys.length);
    await expect(page.getByRole('heading', { level: 2, name: deck.names.at(-1)!, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next card', exact: true })).toBeEnabled();
  });
}

test('Previous stays in the same deck and returning to a category preserves its position', async ({ page }) => {
  await reachSenses(page);
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await page.getByRole('button', { name: 'Protein', exact: true }).click();
  await pauseDeckAnimations(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Cheese', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expectNoDeckReplay(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Tofu', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cuisine', exact: true }).click();
  await expectNoDeckReplay(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await headerBack(page);
  await expectNoDeckReplay(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Japanese', exact: true })).toBeVisible();
  await expectDeckLayers(page, 2);
});

for (const action of ['category', 'stage progression', 'Back']) {
  test(`${action} cancels a rebuilding deck without a late replay callback`, async ({ page }) => {
    await reachSenses(page);
    if (action !== 'stage progression') {
      await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
      await page.getByRole('button', { name: 'Protein', exact: true }).click();
    }
    for (let index = 0; index < (action === 'stage progression' ? 4 : 1); index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await pauseDeckAnimations(page);
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckEnd(page, action === 'stage progression' ? 'Choose cuisines & ingredients' : 'Find my dishes');
    await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
    await expect(page.locator('.card-stack')).toHaveAttribute('data-replay', 'exit');
    await finishDeckAnimation(page, '.card-stack > .playing-card', 'deck-exit');
    await expect(page.locator('.card-stack')).toHaveAttribute('data-replay', 'return');
    const pendingAnimations = await page.evaluateHandle(() => document.getAnimations().filter(animation =>
      animation instanceof CSSAnimation && ['deck-exit', 'deck-return'].includes(animation.animationName),
    ));
    if (action === 'category') await page.getByRole('button', { name: 'Ingredients', exact: true }).click();
    else if (action === 'stage progression') await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
    else await headerBack(page);
    const expectedCue = action === 'category' ? 'Mushrooms' : action === 'stage progression' ? 'Italian' : 'Savoury';
    await expect(page.getByRole('heading', { level: 2, name: expectedCue, exact: true })).toBeVisible();
    await expectNoDeckReplay(page);
    // Finishing detached native animations must not advance the replacement deck.
    await pendingAnimations.evaluate(animations => animations.forEach(animation => animation.finish()));
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expectNoDeckReplay(page);
    await expect(page.getByRole('heading', { level: 2, name: expectedCue, exact: true })).toBeVisible();
    await pendingAnimations.dispose();
  });
}

for (const phase of ['exit', 'return']) {
  test(`enabling reduced motion during ${phase} finishes the requested restart exactly once`, async ({ page }) => {
    await reachSenses(page);
    await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
    await page.getByRole('button', { name: 'Protein', exact: true }).click();
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await pauseDeckAnimations(page);
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckEnd(page, 'Find my dishes');
    await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
    await expect(page.locator('.card-stack')).toHaveAttribute('data-replay', 'exit');
    if (phase === 'return') {
      await finishDeckAnimation(page, '.card-stack > .playing-card', 'deck-exit');
      await expect(page.locator('.card-stack')).toHaveAttribute('data-replay', 'return');
    }
    const pendingAnimations = await page.evaluateHandle(() => document.getAnimations().filter(animation =>
      animation instanceof CSSAnimation && ['deck-exit', 'deck-return'].includes(animation.animationName),
    ));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expectNoDeckReplay(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Tofu', exact: true })).toBeVisible();
    await expectDeckLayers(page, 2);
    // Finishing a cancelled animation through WAAPI can restore its old fill effect.
    // Exercise late completion without artificially moving the current card offscreen.
    await pendingAnimations.evaluate(animations => animations.forEach(animation => {
      animation.effect?.updateTiming({ fill: 'none' });
      animation.finish();
    }));
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expectNoDeckReplay(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Tofu', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Cheese', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
    await expectDeckEnd(page, 'Find my dishes');
    await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
    await expectNoDeckReplay(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Tofu', exact: true })).toBeVisible();
    await pendingAnimations.dispose();
  });
}

test('reduced motion disables card and selection animations during meal discovery', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDiscovery(page);
  await expect(page.locator('.card-content')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: "Let's cook it", exact: true }).click();
  await expect(page.locator('.choice-badge')).toHaveCSS('animation-name', 'none');
  await confirmDone(page);
  await reachSenses(page);
  for (let index = 0; index < 4; index++) await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await pauseDeckAnimations(page);
  await page.getByRole('button', { name: 'Next card', exact: true }).click();
  await expectDeckEnd(page, 'Choose cuisines & ingredients');
  await page.getByRole('button', { name: 'back to the top of the deck?', exact: true }).click();
  await expectNoDeckReplay(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Savoury', exact: true })).toBeVisible();
  await expectDeckLayers(page, 5);
});
