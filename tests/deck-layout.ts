import { expect, type Page } from './fixtures';

export async function measureDeckFootprint(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  return page.locator('.card-stack').evaluate(stack => {
    const card = stack.querySelector<HTMLElement>(':scope > .playing-card')!;
    const body = stack.parentElement!;
    const rect = (element: Element | null) => {
      if (!element) return null;
      const bounds = element.getBoundingClientRect();
      // Document coordinates remain comparable when clicking a control scrolls it into view.
      return { x: bounds.x + scrollX, y: bounds.y + scrollY, width: bounds.width, height: bounds.height };
    };
    return {
      card: { width: card.offsetWidth, height: card.offsetHeight },
      stack: rect(stack),
      browse: rect(body.querySelector(':scope > .browse-hint')),
      actions: rect(body.querySelector(':scope > .deck-action-slot, :scope > .action-row')),
      recovery: rect(body.querySelector(':scope > .recovery-link')),
    };
  });
}

export type DeckFootprint = Awaited<ReturnType<typeof measureDeckFootprint>>;

export async function expectDeckFootprint(page: Page, expected: DeckFootprint) {
  await expect.poll(async () => {
    const actual = await measureDeckFootprint(page);
    const differences: string[] = [];
    for (const key of Object.keys(expected) as (keyof DeckFootprint)[]) {
      const before = expected[key];
      const after = actual[key];
      if (!before || !after) {
        if (before !== after) differences.push(`${key}: changed presence`);
        continue;
      }
      for (const dimension of Object.keys(before) as (keyof typeof before)[]) {
        if (Math.abs(before[dimension] - after[dimension]) > 1) {
          differences.push(`${key}.${dimension}: ${before[dimension]} -> ${after[dimension]}`);
        }
      }
    }
    return differences;
  }).toEqual([]);
}

export async function expectCardContentFits(page: Page) {
  await expect.poll(() => page.locator('.card-stack > .playing-card').evaluate(card => {
    const bounds = card.getBoundingClientRect();
    const failures: string[] = [];
    const check = (rect: DOMRect, label: string) => {
      if (!rect.width || !rect.height) return;
      if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1
        || rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1) failures.push(label);
    };
    const visible = (element: Element) => !element.closest('[aria-hidden="true"], .sr-only')
      && element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent?.trim() || !node.parentElement || !visible(node.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) check(rect, node.textContent.trim());
    }
    for (const control of card.querySelectorAll('button, label, a[href]')) {
      if (visible(control)) check(control.getBoundingClientRect(), control.textContent?.trim() || control.tagName);
    }
    if (bounds.left < -1 || bounds.right > innerWidth + 1) failures.push('Card exceeds viewport width');
    return failures;
  })).toEqual([]);
}
