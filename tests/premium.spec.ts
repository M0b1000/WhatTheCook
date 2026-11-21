import { expect, test, type Page } from '@playwright/test';

async function switchToPremium(page: Page) {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('radio', { name: 'Premium', exact: true }).check();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
}

test('Premium starts every discovery with a labelled sample card and expands it only on request', async ({ page }) => {
  await switchToPremium(page);
  const discover = page.getByRole('button', { name: /WhatTheCook\? Help me find/ });
  const next = page.getByRole('button', { name: 'Next card', exact: true });
  const card = page.locator('.playing-card');
  await discover.click();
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
  await page.getByRole('button', { name: 'Previous card', exact: true }).click();
  await card.getByRole('button', { name: 'Discover more' }).click();
  await expect(card.getByRole('button', { name: /dishes added/ })).toBeDisabled();
  await expect(page.locator('.card-back')).toHaveCount(4);
  for (const name of ['Lemon & mushroom rice', 'Miso mushroom udon', 'Tomato & garlic pasta', 'Garlic mushroom rice', 'Garlic butter noodles']) {
    await next.click();
    await expect(card.getByRole('heading')).toHaveText(name);
  }
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('What feels');
  await page.getByRole('button', { name: 'WhatTheCook home', exact: true }).click();
  await discover.click();
  await expect(card.getByRole('button', { name: 'Discover more' })).toBeEnabled();
  await expect(page.locator('.card-back')).toHaveCount(3);
});

test('Something cheaper has a bounded GBP batch and Back preserves the final card', async ({ page }) => {
  await switchToPremium(page);
  await page.getByRole('button', { name: /WhatTheCook\? Help me find/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next card' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Show my dishes' }).click();
  await expect(page.locator('.playing-card .recipe-price')).toBeVisible();
  await page.getByRole('button', { name: 'What would help?' }).click();
  await page.getByRole('button', { name: /Something cheaper/ }).click();
  for (const cost of ['£1.90', '£2.35', '£2.95']) {
    await expect(page.locator('.playing-card')).toContainText(`Est. ${cost} total`);
    await page.getByRole('button', { name: 'Not this one' }).click();
  }
  await page.getByRole('button', { name: "I'll do it myself" }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('JustCookIt!');
  const back = page.getByRole('button', { name: 'Back', exact: true });
  await back.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sorry');
  await back.click();
  await expect(page.locator('.playing-card h2')).toHaveText('Garlic mushroom rice');
});

test('either side can be inspected and both can be selected from the same main', async ({ page }) => {
  await switchToPremium(page);
  await page.getByRole('button', { name: /JustCookIt!/ }).click();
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

test('all three Premium routes fit their cards on a tablet', async ({ page }) => {
  await switchToPremium(page);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => document.fonts.ready);
  const cards = page.locator('.premium-routes .route-card');
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) {
    const fits = await card.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      return [...button.children].every(child => {
        const content = child.getBoundingClientRect();
        return content.left >= bounds.left && content.right <= bounds.right;
      });
    });
    expect(fits).toBe(true);
  }
});
