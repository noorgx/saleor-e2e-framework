import { waitUntilSearchable } from '../../src/api/catalog';
import { expect, test } from '../../src/fixtures';

test.describe('browse the catalog', () => {
  test('home shows featured products that link to their pages @smoke', async ({ storefront, page }) => {
    await storefront.open();
    const featured = page.getByRole('region', { name: 'Featured products' });
    await expect(featured.getByRole('article').first()).toBeVisible();

    const first = featured.getByRole('article').first();
    const name = (await first.getByRole('heading', { level: 3 }).innerText()).trim();
    await first.getByRole('link').first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  });

  test('main navigation reaches the full product list', async ({ storefront, page }) => {
    await storefront.open();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'All', exact: true }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(storefront.main.getByRole('article').first()).toBeVisible();
  });

  test('product page shows name, price and breadcrumb for a new product', async ({ productPage, product }) => {
    await productPage.openProduct(product.slug);
    await expect(productPage.title).toHaveText(product.name);
    await expect(productPage.page.getByText(`$${product.price.toFixed(2)}`).first()).toBeVisible();
    await expect(productPage.breadcrumb.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(productPage.addToBag).toBeEnabled();
  });

  // Findings: the status is 200, not 404 (the page streams, so the status is sent before
  // the not-found boundary renders), and the page carries three robots tags: two
  // "noindex" and one "index, follow". Crawlers apply the strictest, so it stays unindexed.
  // Finding 3: the not-found page prefetches /products without locale and channel, which 404s.
  test('an unknown product slug shows the not-found page, marked noindex', { tag: '@allow-console-errors' }, async ({ storefront, page }) => {
    await page.goto(`/en/default-channel/products/does-not-exist-${Date.now()}`, { waitUntil: 'commit' });
    await expect(storefront.main).toContainText(/not found|404|doesn.t exist/i);
    await expect(page.locator('head meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  });

  test('search finds a seeded product at once', async ({ storefront, page }) => {
    await storefront.open();
    await storefront.searchFor('Apple Juice');
    await expect(page).toHaveURL(/search\?query=/);
    await expect(storefront.productCard('Apple Juice')).toBeVisible();
  });

  // Saleor indexes products in a periodic beat job (40 s to about 2 min); the test waits
  // for the API's search first, then searches once in the UI (README, Finding 4).
  test('a new product is found by search once Saleor has indexed it @slow', async ({ storefront, product, api }, testInfo) => {
    test.setTimeout(240_000);
    const waited = await waitUntilSearchable(api, product.name);
    testInfo.annotations.push({ type: 'index latency', description: `${Math.round(waited / 1000)} s` });
    await storefront.open();
    await storefront.searchFor(product.name);
    await expect(storefront.productCard(product.name)).toBeVisible();
  });

  test('search with no match says so', async ({ storefront, page }) => {
    await storefront.open();
    await storefront.searchFor(`zz-no-such-thing-${Date.now()}`);
    await expect(page.getByText(/no (products|results)/i).first()).toBeVisible();
  });
});
