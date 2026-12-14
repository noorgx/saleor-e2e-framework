import { test as base, expect } from '@playwright/test';
import { type CreatedProduct, createProduct, deleteProduct } from '../api/catalog';
import { SaleorApi } from '../api/saleor';
import { OrderDetailPage } from '../pages/dashboard/orders';
import { ProductDetailPage, ProductListPage } from '../pages/dashboard/products';
import { StorefrontPage } from '../pages/storefront/base';
import { CartDrawer } from '../pages/storefront/cart';
import { CheckoutPage } from '../pages/storefront/checkout';
import { ProductPage } from '../pages/storefront/product';

/** Console errors the self-hosted storefront always prints; anything else fails the test. */
const KNOWN_CONSOLE_ERRORS = [
  /_vercel\/(speed-insights|insights)/, // Vercel analytics script, absent when self-hosted
  /Failed to load resource: .*favicon/,
  /404 .*@ http:\/\/[^/]+\/placeholder\.svg/, // Finding 6: image fallback for products without media is missing
];

type Fixtures = {
  api: SaleorApi;
  /** A fresh published product with stock; deleted after the test. */
  product: CreatedProduct;
  makeProduct: (opts?: Parameters<typeof createProduct>[1]) => Promise<CreatedProduct>;
  storefront: StorefrontPage;
  productPage: ProductPage;
  cart: CartDrawer;
  checkout: CheckoutPage;
  dashboardProducts: ProductListPage;
  dashboardProduct: ProductDetailPage;
  dashboardOrder: OrderDetailPage;
  consoleErrors: string[];
};

type WorkerFixtures = { adminApi: SaleorApi };

export const test = base.extend<Fixtures, WorkerFixtures>({
  // One admin token per worker: cheap, and keeps setup off the browser.
  adminApi: [async ({}, use) => use(await SaleorApi.forTests()), { scope: 'worker' }],
  api: async ({ adminApi }, use) => use(adminApi),

  makeProduct: async ({ adminApi }, use) => {
    const created: string[] = [];
    await use(async (opts) => {
      const p = await createProduct(adminApi, opts);
      created.push(p.id);
      return p;
    });
    // Cleanup even when the test failed; ignore products the test itself deleted.
    await Promise.all(created.map((id) => deleteProduct(adminApi, id).catch(() => undefined)));
  },
  product: async ({ makeProduct }, use) => use(await makeProduct()),

  storefront: async ({ page }, use) => use(new StorefrontPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cart: async ({ page }, use) => use(new CartDrawer(page)),
  checkout: async ({ page }, use) => use(new CheckoutPage(page)),
  dashboardProducts: async ({ page }, use) => use(new ProductListPage(page)),
  dashboardProduct: async ({ page }, use) => use(new ProductDetailPage(page)),
  dashboardOrder: async ({ page }, use) => use(new OrderDetailPage(page)),

  // Auto fixture: collects console errors and fails the test on unexpected ones.
  consoleErrors: [
    async ({ page }, use, testInfo) => {
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        // Resource errors carry the URL in the location, not in the text.
        const line = `${m.text()} @ ${m.location().url}`;
        if (!KNOWN_CONSOLE_ERRORS.some((r) => r.test(line))) errors.push(line);
      });
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      await use(errors);
      if (errors.length) await testInfo.attach('console-errors.txt', { body: errors.join('\n'), contentType: 'text/plain' });
      if (!testInfo.tags.includes('@allow-console-errors')) expect(errors, 'unexpected browser console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
