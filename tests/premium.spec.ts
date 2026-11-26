import { expect, test, type Page } from './fixtures';
import { chooseMealRoute } from './dashboard';
import { expectDeckFootprint, measureDeckFootprint } from './deck-layout';

async function switchToPremium(page: Page) {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('radio', { name: 'Premium', exact: true }).check();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
}

test('Premium starts every discovery with a labelled sample card and expands it only on request', async ({ page }) => {
  await switchToPremium(page);
  const next = page.getByRole('button', { name: 'Next card', exact: true });
  const card = page.locator('.playing-card');
  await chooseMealRoute(page, 'what should I cook?');
  await expect(card).toContainText('Balance my week');
  await expect(card).toContainText('Demo card.');
  await expect(card).toContainText('Est. £4.85 total');
  await expect(card).toContainText('2 servings');
  await expect(page.locator('.card-back')).toHaveCount(3);
  await next.click();
  await expect(card.getByRole('heading')).toHaveText('Tomato & garlic pasta');
  const spice = card.locator('.card-photo').getByRole('button', { name: 'Spice it up', exact: true });
  await expect(spice).toBeInViewport({ ratio: 1 });
  await spice.click();
  await page.getByRole('button', { name: /Swap basil for chilli flakes/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chilli & tomato pasta');
  await expect(page.getByText('½ tsp chilli flakes', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Let's cook it" }).click();
  await expect(page.getByRole('heading', { name: 'Method' })).toBeVisible();
  const back = page.getByRole('button', { name: 'Back', exact: true });
  await back.click();
  await back.click();
  await back.click();
  await expect(card.getByRole('heading')).toHaveText('Tomato & garlic pasta');
  const previous = page.getByRole('button', { name: 'Previous card', exact: true });
  await previous.click();
  await card.getByRole('button', { name: 'Discover more' }).click();
  await expect(card.getByRole('heading')).toHaveText('Lemon & mushroom rice');
  await expect(page.locator('.card-stack')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.deck-return-card')).toHaveCount(0);
  await previous.click();
  await expect(card.getByRole('button', { name: /dishes added/ })).toBeDisabled();
  await expect(page.locator('.card-back')).toHaveCount(4);
  for (const name of ['Lemon & mushroom rice', 'Miso mushroom udon', 'Tomato & garlic pasta', 'Garlic mushroom rice', 'Garlic butter noodles']) {
    await next.click();
    await expect(card.getByRole('heading')).toHaveText(name);
  }
  await next.click();
  await expect(card.getByRole('heading')).toHaveText('Nothing catches your eye?');
  await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toHaveCount(0);
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(card.getByRole('heading')).toHaveText('Garlic butter noodles');
  await next.click();
  await page.getByRole('button', { name: 'Choose flavours & textures', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flavours & textures');
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await chooseMealRoute(page, 'what should I cook?');
  await expect(card.getByRole('button', { name: 'Discover more' })).toBeEnabled();
  await expect(page.locator('.card-back')).toHaveCount(3);
});

test('Discover more slides out the balance card and deals just the two new dishes from the left', async ({ page }) => {
  await switchToPremium(page);
  await chooseMealRoute(page, 'what should I cook?');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addStyleTag({ content: `
    .card-stack[data-replay='insert-exit'] > .playing-card,
    .card-stack[data-replay='insert'] > .deck-return-card { animation-play-state: paused !important; }
  ` });

  const stack = page.locator('.card-stack');
  const front = stack.locator('.playing-card');
  const incoming = stack.locator('.deck-return-card');
  const originalDish = stack.locator('.card-back-dish');
  const cook = page.getByRole('button', { name: "Let's cook it", exact: true });
  const footprint = await measureDeckFootprint(page);
  await front.getByRole('button', { name: 'Discover more' }).press('Enter');
  await expect(stack).toHaveAttribute('data-replay', 'insert-exit');
  await expectDeckFootprint(page, footprint);
  await expect(front).toContainText('Balance my week');
  await expect(originalDish.locator('h2')).toHaveText('Tomato & garlic pasta');
  await expect(originalDish).toHaveCSS('opacity', '1');
  await expect(incoming).toHaveCount(0);
  await expect(cook).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Next card' })).toBeDisabled();
  await front.press('ArrowRight');
  await front.evaluate(element => {
    const exit = element.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'deck-exit');
    if (!exit?.effect) throw new Error('Expected the balance card to use the deck exit.');
    const startX = element.getBoundingClientRect().x;
    exit.currentTime = Number(exit.effect.getTiming().duration) * .8;
    if (element.getBoundingClientRect().x >= startX) throw new Error('The balance card did not move left.');
    exit.finish();
  });

  await expect(stack).toHaveAttribute('data-replay', 'insert');
  await expectDeckFootprint(page, footprint);
  await expect(originalDish).toHaveCSS('opacity', '1');
  await expect(originalDish).toHaveCSS('animation-name', 'none');
  await expect(cook).toBeDisabled();
  await expect(incoming.locator('h2')).toHaveText(['Miso mushroom udon', 'Lemon & mushroom rice']);
  expect(await incoming.evaluateAll(layers => layers.map(layer => (layer as HTMLElement).offsetHeight)))
    .toEqual([footprint.card.height, footprint.card.height]);
  expect(await incoming.last().evaluate(layer => (layer as HTMLElement).offsetWidth)).toBe(footprint.card.width);
  const stackBounds = await stack.boundingBox();
  if (!stackBounds) throw new Error('Expected the deck to remain visible.');
  const flights = await incoming.evaluateAll(layers => layers.map(layer => {
    const flight = layer.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'deck-return');
    if (!flight?.effect) throw new Error('Expected the new dish to use the deck entrance.');
    return { delay: flight.effect.getTiming().delay ?? 0, right: layer.getBoundingClientRect().right };
  }));
  expect(flights[0].right).toBeLessThan(stackBounds.x);
  expect(flights[1].right).toBeLessThan(stackBounds.x);
  expect(flights[1].delay).toBeGreaterThan(flights[0].delay);
  await incoming.first().evaluate(layer => layer.getAnimations()[0].finish());
  await expect(stack).toHaveAttribute('data-replay', 'insert');
  await incoming.last().evaluate(layer => layer.getAnimations()[0].finish());

  await expect(stack).not.toHaveAttribute('aria-busy', 'true');
  await expect(incoming).toHaveCount(0);
  await expect(cook).toBeEnabled();
  await expect(front.getByRole('heading')).toHaveText('Lemon & mushroom rice');
  await expect(stack.locator('.card-back')).toHaveCount(4);
  await expectDeckFootprint(page, footprint);
  await page.getByRole('button', { name: 'Next card' }).click();
  await expect(front.getByRole('heading')).toHaveText('Miso mushroom udon');
  await expectDeckFootprint(page, footprint);
});

test('Something cheaper waits at its end frame and Back preserves the review choice', async ({ page }) => {
  await switchToPremium(page);
  await chooseMealRoute(page, 'what should I cook?');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next card' }).click();
  await page.getByRole('button', { name: 'Choose flavours & textures', exact: true }).click();
  await page.getByRole('button', { name: 'Choose cuisines & ingredients', exact: true }).click();
  await page.getByRole('button', { name: 'Find my dishes', exact: true }).click();
  await expect(page.locator('.playing-card .recipe-price')).toBeVisible();
  await page.getByRole('button', { name: 'What would help?' }).click();
  await page.getByRole('button', { name: /Something cheaper/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Something cheaper', exact: true })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Discovery progress', exact: true })).toHaveCount(0);
  for (const cost of ['£1.90', '£2.35', '£2.95']) {
    await expect(page.locator('.playing-card')).toContainText(`Est. ${cost} total`);
    await expect(page.getByRole('button', { name: 'Not this one' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Next card', exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing catches your eye?', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: "Let's cook it", exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Sorry, no match this time');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: "I'll do it myself" }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recipe hub');
  const back = page.getByRole('button', { name: 'Back', exact: true });
  await back.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sorry, no match this time');
  await back.click();
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing catches your eye?', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await expect(page.locator('.playing-card h2')).toHaveText('Garlic mushroom rice');
  await expect(page.locator('.playing-card')).toContainText('Est. £2.95 total');
});

test('either side can be inspected and both can be selected from the same main', async ({ page }) => {
  await switchToPremium(page);
  await chooseMealRoute(page, 'I know what to cook!');
  const hubCard = page.locator('.hub-card').filter({ has: page.getByRole('heading', { name: 'Tomato & garlic pasta', exact: true }) });
  await expect(hubCard.getByRole('button', { name: 'Spice it up' })).toBeVisible();
  await hubCard.getByRole('button', { name: 'Preview Tomato & garlic pasta' }).click();
  const commit = page.getByRole('button', { name: "Let's cook it" });
  await commit.click();
  const back = page.getByRole('button', { name: 'Back', exact: true });
  for (const name of ['Crunchy cucumber salad', 'Sesame tofu bites']) {
    const side = page.getByRole('button', { name: `Preview ${name}` });
    await side.scrollIntoViewIfNeeded();
    const mainScroll = await page.evaluate(() => window.scrollY);
    await side.click();
    await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
    await commit.click();
    await expect(page.getByRole('heading', { name: 'Method' })).toBeVisible();
    await back.click();
    await expect(page.getByText('RECIPE PREVIEW', { exact: true })).toBeVisible();
    await back.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tomato & garlic pasta');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(mainScroll, 0);
  }
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm & go home' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Loved food' }).click();
  const names = page.getByRole('list', { name: 'Loved dishes' }).getByRole('heading');
  expect((await names.allTextContents()).slice(0, 3)).toEqual(['Sesame tofu bites', 'Crunchy cucumber salad', 'Tomato & garlic pasta']);
});
