import { expect, test, type Page } from './fixtures';

const discover = 'what should I cook?';
const hub = 'I know what to cook!';
const plan = 'plan my week!';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function usePremium(page: Page) {
  await button(page, 'Settings').click();
  await page.getByRole('radio', { name: 'Premium', exact: true }).check();
  await button(page, 'Back').click();
}

test('each account uses its chef and background on Home and carries its background into Settings and the hub', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const hats: string[] = [];
  const bodies: string[] = [];
  for (const tier of ['Free', 'Premium']) {
    if (tier === 'Premium') await usePremium(page);
    const color = tier === 'Free' ? 'rgb(0, 0, 0)' : 'rgb(40, 21, 29)';
    const chef = button(page, 'Open meal choices');
    const cloud = button(page, 'whats on your mind?');
    await expect(chef).toBeInViewport({ ratio: 1 });
    await expect(cloud).toBeInViewport({ ratio: 1 });
    await expect(button(page, discover)).toHaveCount(0);
    await expect(button(page, hub)).toHaveCount(0);
    await expect(button(page, plan)).toHaveCount(0);
    await expect(button(page, 'Back')).toHaveCount(0);
    await expect(page.locator('html')).toHaveCSS('background-color', color);
    await expect(page.locator('.app')).toHaveCSS('background-color', color);
    const layers = page.locator('.chef-figure img');
    await expect(layers).toHaveCount(2);
    await expect.poll(() => layers.evaluateAll(images =>
      images.every(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0))).toBe(true);
    hats.push(await page.locator('.chef-hat').getAttribute('src') ?? '');
    bodies.push(await page.locator('.chef-body').getAttribute('src') ?? '');
    await button(page, 'Settings').click();
    await expect(page.locator('html')).toHaveCSS('background-color', color);
    await expect(page.locator('.app')).toHaveCSS('background-color', color);
    await button(page, 'Back').click();
    await expect(chef).toBeVisible();
    await cloud.click();
    await expect(cloud).toHaveCount(0);
    await button(page, hub).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recipe hub');
    await expect(page.locator('html')).toHaveCSS('background-color', color);
    await expect(page.locator('.app')).toHaveCSS('background-color', color);
    await button(page, 'Back').click();
    await expect(button(page, discover)).toBeVisible();
    await button(page, 'Settings').click();
    await button(page, 'Back').click();
    await expect(button(page, hub)).toBeVisible();
    if (tier === 'Free') await page.reload();
  }
  expect(hats[1]).not.toBe(hats[0]);
  expect(bodies[1]).toBe(bodies[0]);
});

test('the thought cloud supports keyboard entry and static cues with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const tier of ['Free', 'Premium']) {
    if (tier === 'Premium') await usePremium(page);
    const cloud = button(page, 'whats on your mind?');
    await expect(cloud).toBeInViewport({ ratio: 1 });
    const moving = await page.locator('.chef-dashboard').evaluate(dashboard =>
      dashboard.getAnimations({ subtree: true }).some(animation => animation.playState === 'running'));
    expect(moving).toBe(false);
    await cloud.press('Enter');
    await expect(button(page, discover)).toBeFocused();
    await expect(cloud).toHaveCount(0);
    await expect(page.locator('.chef-invitation-arrow')).toHaveCount(0);
    await expect(button(page, hub)).toBeVisible();
    await expect(button(page, plan)).toHaveCount(tier === 'Premium' ? 1 : 0);
    await button(page, 'WhatTheCook home').click();
    await expect(cloud).toBeVisible();
  }
});

test('meal choices fit around the centre with separate touch targets on phones and tablets', async ({ page }, testInfo) => {
  const viewport = testInfo.project.name === 'mobile' ? { width: 280, height: 568 } : { width: 768, height: 900 };
  await page.setViewportSize(viewport);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const tier of ['Free', 'Premium']) {
    if (tier === 'Premium') await usePremium(page);
    const chef = button(page, 'Open meal choices');
    for (const height of [viewport.height + 200, viewport.height]) {
      await page.setViewportSize({ width: viewport.width, height });
      const chefBounds = await chef.boundingBox();
      if (!chefBounds) throw new Error('The chef must be visible before opening the menu.');
      expect(Math.abs(chefBounds.x + chefBounds.width / 2 - viewport.width / 2)).toBeLessThan(viewport.width * .08);
      expect(height - chefBounds.y - chefBounds.height).toBeGreaterThanOrEqual(-1);
      expect(height - chefBounds.y - chefBounds.height).toBeLessThan(height * .1);
    }
    await chef.click();
    const names = tier === 'Free' ? [discover, hub] : [discover, hub, plan];
    const items = [];
    for (const name of names) {
      const item = button(page, name);
      await expect(item).toBeInViewport({ ratio: .999 });
      const bounds = await item.boundingBox();
      if (!bounds) throw new Error('Missing meal route ' + name);
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.y).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      items.push(bounds);
    }
    if (tier === 'Free') await expect(button(page, plan)).toHaveCount(0);
    for (const [index, a] of items.entries()) {
      for (const b of items.slice(index + 1)) {
        expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
      }
    }
    const centresX = items.map(r => r.x + r.width / 2);
    const left = Math.min(...items.map(r => r.x));
    const right = Math.max(...items.map(r => r.x + r.width));
    const top = Math.min(...items.map(r => r.y));
    const bottom = Math.max(...items.map(r => r.y + r.height));
    expect(Math.max(...centresX) - Math.min(...centresX)).toBeGreaterThan(viewport.width * .1);
    expect(Math.abs((right + left) / 2 - viewport.width / 2)).toBeLessThan(viewport.width * .15);
    expect(Math.abs((top + bottom) / 2 - viewport.height / 2)).toBeLessThan(viewport.height * .2);
    await expect(button(page, 'Settings')).toBeInViewport({ ratio: 1 });
    await page.reload();
  }
});

test('keyboard activation opens the right meal choices immediately with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const tier of ['Free', 'Premium']) {
    if (tier === 'Premium') await usePremium(page);
    const chef = button(page, 'Open meal choices');
    await chef.focus();
    await chef.press('Space');
    await expect(button(page, discover)).toBeFocused();
    const moving = await page.locator('.chef-dashboard').evaluate(dashboard =>
      dashboard.getAnimations({ subtree: true }).some(animation =>
        Number(animation.effect?.getTiming().duration) > 32 && animation.playState === 'running'));
    expect(moving).toBe(false);
    await page.keyboard.press('Tab');
    await expect(button(page, hub)).toBeFocused();
    if (tier === 'Premium') {
      await page.keyboard.press('Tab');
      await expect(button(page, plan)).toBeFocused();
    }
    await page.keyboard.press('Enter');
    const name = tier === 'Premium' ? plan : hub;
    await expect(page.getByRole('heading', { level: 1, name: tier === 'Premium' ? plan : 'Recipe hub', exact: true })).toBeVisible();
    await page.getByRole('banner').getByRole('button', { name: 'Back', exact: true }).click();
    await expect(button(page, name)).toBeVisible();
    await page.reload();
  }
});

test('the hat opens and the Premium routes rise in sequence before floating', async ({ page }) => {
  await page.goto('/');
  await usePremium(page);
  await page.addStyleTag({ content: '.chef-choice, .chef-choice-label { animation-play-state: paused !important; }' });
  const hat = page.locator('.chef-hat');
  const closedTransform = await hat.evaluate(element => getComputedStyle(element).transform);
  await button(page, 'Open meal choices').click();
  await expect.poll(() => hat.evaluate(element => getComputedStyle(element).transform)).not.toBe(closedTransform);
  const choices = page.locator('.chef-choice');
  await expect(choices).toHaveCount(3);
  const delays = await choices.evaluateAll(items => items.map(item => {
    const rise = item.getAnimations().find(animation => animation instanceof CSSAnimation && animation.animationName === 'chef-idea-rise');
    if (!rise?.effect) throw new Error('The meal choice must have a rise animation.');
    const timing = rise.effect.getTiming();
    const delay = timing.delay ?? 0;
    rise.currentTime = delay;
    const startY = item.getBoundingClientRect().y;
    rise.currentTime = delay + Number(timing.duration);
    return { delay, distance: startY - item.getBoundingClientRect().y };
  }));
  expect(delays[0].delay).toBeLessThan(delays[1].delay);
  expect(delays[1].delay).toBeLessThan(delays[2].delay);
  expect(delays.every(item => item.distance > 12)).toBe(true);
  const floats = await page.locator('.chef-choice-label').evaluateAll(labels => labels.map(label =>
    label.getAnimations().some(animation => animation instanceof CSSAnimation
      && animation.animationName === 'chef-idea-float' && animation.effect?.getTiming().iterations === Infinity)));
  expect(floats).toEqual([true, true, true]);
});
