import { env, storefrontPath } from '../../src/env';
import { expect, test } from '../../src/fixtures';
import { expectNoNewA11yViolations } from '../../src/support/a11y';
import { KNOWN_DASHBOARD, KNOWN_STOREFRONT } from './known-issues';

test.describe('accessibility (axe, WCAG 2.1 AA)', () => {
  test('storefront home', async ({ page }, testInfo) => {
    await page.goto(`${env.storefrontUrl}${storefrontPath()}`, { waitUntil: 'commit' });
    await expect(page.getByRole('region', { name: 'Featured products' })).toBeVisible();
    await expectNoNewA11yViolations(page, testInfo, KNOWN_STOREFRONT);
  });

  test('storefront product page', async ({ page }, testInfo) => {
    await page.goto(`${env.storefrontUrl}${storefrontPath('/products/mighty-mug')}`, { waitUntil: 'commit' });
    await expect(page.getByRole('button', { name: 'Add to bag' })).toBeVisible();
    await expectNoNewA11yViolations(page, testInfo, KNOWN_STOREFRONT);
  });

  test('storefront bag', async ({ page }, testInfo) => {
    await page.goto(`${env.storefrontUrl}${storefrontPath()}`, { waitUntil: 'commit' });
    await page.getByTestId('CartNavItem').click();
    await expect(page.getByRole('dialog', { name: 'Your Bag' })).toBeVisible();
    await expectNoNewA11yViolations(page, testInfo, KNOWN_STOREFRONT, '[role="dialog"]');
  });

  test('dashboard sign-in', async ({ browser }, testInfo) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`${env.dashboardUrl}/dashboard/`);
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
    await expectNoNewA11yViolations(page, testInfo, KNOWN_DASHBOARD);
    await ctx.close();
  });

  test('dashboard product list', async ({ browser }, testInfo) => {
    const ctx = await browser.newContext({ storageState: '.auth/admin.json' });
    const page = await ctx.newPage();
    await page.goto(`${env.dashboardUrl}/dashboard/products/`);
    await expect(page.getByRole('textbox', { name: 'Search products...' })).toBeVisible();
    await expectNoNewA11yViolations(page, testInfo, KNOWN_DASHBOARD);
    await ctx.close();
  });
});
