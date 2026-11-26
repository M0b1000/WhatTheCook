import { expect, test, type Page } from './fixtures';
import { chooseMealRoute } from './dashboard';
import { expectCardContentFits, expectDeckFootprint, measureDeckFootprint, type DeckFootprint } from './deck-layout';

async function setTierFromHome(page: Page, tier: 'Free' | 'Premium') {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('radio', { name: tier, exact: true }).check();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
}

async function expectReferenceSize(page: Page, reference: DeckFootprint['card']) {
  expect((await measureDeckFootprint(page)).card).toEqual(reference);
  await expectCardContentFits(page);
}

async function reviewDeck(page: Page, count: number, reference: DeckFootprint['card'], footprint?: DeckFootprint) {
  const stable = footprint ?? await measureDeckFootprint(page);
  const next = page.getByRole('button', { name: 'Next card', exact: true });
  for (let index = 0; index < count; index++) {
    await expect(page.locator('.card-stack > .card-back')).toHaveCount(Math.min(count - index - 1, 4));
    await expectDeckFootprint(page, stable);
    await expectReferenceSize(page, reference);
    await next.click();
  }
  await expect(page.locator('.card-stack > .playing-card')).toHaveAttribute('data-at-end', 'true');
  await expect(page.locator('.card-stack > .card-back')).toHaveCount(0);
  await expectDeckFootprint(page, stable);
  await expectReferenceSize(page, reference);
  await expect(next).toBeDisabled();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expect(page.locator('.card-stack > .playing-card')).not.toHaveAttribute('data-at-end', 'true');
  await expectDeckFootprint(page, stable);
  await expectReferenceSize(page, reference);
  await next.click();
  await expectDeckFootprint(page, stable);
}

for (const tier of ['Free', 'Premium'] as const) {
  test(`${tier} swipe cards retain the Balance card size across decks, end frames, and viewport changes`, async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const originalViewport = page.viewportSize()!;
    const resizedViewport = testInfo.project.name === 'mobile' ? { width: 280, height: 568 } : { width: 768, height: 900 };
    let previousReference: DeckFootprint['card'] | undefined;

    for (const viewport of [originalViewport, resizedViewport]) {
      await test.step(`${viewport.width}px viewport`, async () => {
        await page.setViewportSize(viewport);
        await setTierFromHome(page, 'Premium');
        await chooseMealRoute(page, 'what should I cook?');
        await expect(page.locator('.playing-card')).toContainText('Balance my week');
        const reference = (await measureDeckFootprint(page)).card;
        if (previousReference) expect(reference.width).not.toBe(previousReference.width);
        previousReference = reference;
        await expectCardContentFits(page);

        if (tier === 'Free') {
          await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
          await setTierFromHome(page, tier);
          await chooseMealRoute(page, 'what should I cook?');
        } else {
          const beforeExpansion = await measureDeckFootprint(page);
          await page.getByRole('button', { name: 'Discover more', exact: true }).click();
          await expectDeckFootprint(page, beforeExpansion);
          await page.getByRole('button', { name: 'Previous card', exact: true }).click();
          await expect(page.getByRole('button', { name: /dishes added/ })).toBeDisabled();
          await expectDeckFootprint(page, beforeExpansion);
        }
        await reviewDeck(page, tier === 'Premium' ? 6 : 3, reference);
        await page.getByRole('button', { name: 'Choose flavours & textures', exact: true }).click();

        await expectReferenceSize(page, reference);
        await page.getByRole('radio', { name: '5 out of 5 for Savoury', exact: true }).check();
        await expectReferenceSize(page, reference);
        // The new rating chip adds information outside the card; measure positions after it appears.
        await expect(page.locator('.rating-history')).toContainText('Savoury5');
        await reviewDeck(page, 5, reference);
        await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();

        const categoryFootprint = await measureDeckFootprint(page);
        for (const [category, count] of [['Cuisine', 3], ['Protein', 2], ['Ingredients', 3]] as const) {
          await page.getByRole('button', { name: category, exact: true }).click();
          await reviewDeck(page, count, reference, categoryFootprint);
        }
        await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
        await reviewDeck(page, 3, reference);
        await page.getByRole('button', { name: 'What else can I try?', exact: true }).click();

        const routes = ['Something different', 'Something easier', 'Something familiar'];
        if (tier === 'Premium') routes.push('Something cheaper');
        for (const route of routes) {
          await page.getByRole('button', { name: new RegExp(`^${route}`) }).click();
          await reviewDeck(page, 3, reference);
          await page.getByRole('button', { name: 'Back', exact: true }).click();
        }
        await page.getByRole('button', { name: /^Help me choose/ }).click();
        await expectReferenceSize(page, reference);
        await expect(page.getByRole('button', { name: 'Next card', exact: true })).toHaveCount(0);
        await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
      });
    }
  });
}
