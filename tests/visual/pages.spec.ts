import { env, storefrontPath } from '../../src/env';
import { expect, test } from '../../src/fixtures';

/**
 * Screenshot comparison on seeded, stable pages. Baselines are Linux (CI) renders,
 * made in the official Playwright Docker image (scripts/update-baselines.sh), so
 * font rendering matches CI. Dynamic regions are masked.
 */
test.describe('visual regression', () => {
  test('storefront product page', async ({ page }) => {
    await page.goto(`${env.storefrontUrl}${storefrontPath('/products/mighty-mug')}`, { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mighty Mug');
    await page
      .getByRole('img', { name: /Mighty Mug - View 1/ })
      .first()
      .waitFor();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot('storefront-pdp.png', {
      mask: [page.getByRole('region', { name: 'Store announcement' })],
      fullPage: false,
    });
  });

  test('storefront empty bag', async ({ page }) => {
    await page.goto(`${env.storefrontUrl}${storefrontPath()}`, { waitUntil: 'commit' });
    await page.getByTestId('CartNavItem').click();
    const bag = page.getByRole('dialog', { name: 'Your Bag' });
    await expect(bag).toBeVisible();
    await expect(bag).toHaveScreenshot('storefront-empty-bag.png');
  });

  test('dashboard sign-in', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${env.dashboardUrl}/dashboard/`);
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
    await expect(page).toHaveScreenshot('dashboard-login.png');
    await ctx.close();
  });
});
