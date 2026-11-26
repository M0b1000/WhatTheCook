import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

// Existing journeys dismiss guidance through the same public control as a user.
// The handler remains registered across reloads; guide.spec.ts uses the base fixture.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addLocatorHandler(page.getByRole('button', { name: 'Skip guide', exact: true }), async skip => {
      await skip.click();
    });
    await use(page);
  },
});
