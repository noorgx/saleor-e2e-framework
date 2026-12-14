import { waitUntilSearchable } from '../../src/api/catalog';
import { expect, test } from '../../src/fixtures';

test.describe('products in the dashboard', () => {
  test('finds a seeded product by search in tile view @smoke', async ({ dashboardProducts }) => {
    await dashboardProducts.open();
    await dashboardProducts.searchTiles('Apple Juice');
    await expect(dashboardProducts.tile('Apple Juice')).toBeVisible();
  });

  // Saleor indexes products in a periodic beat job (40 s to about 2 min); the test waits
  // for the API's search first, then searches once in the UI (README, Finding 4).
  test('a new product is found by search once Saleor has indexed it @slow', async ({ dashboardProducts, product, api }) => {
    test.setTimeout(240_000);
    await waitUntilSearchable(api, product.name);
    await dashboardProducts.open();
    await dashboardProducts.searchTiles(product.name);
    await expect(dashboardProducts.tile(product.name)).toBeVisible();
  });

  test('renames a product and the storefront shows the new name', async ({ dashboardProduct, product, browser, api }) => {
    await dashboardProduct.open(product.id);
    const renamed = `${product.name} Renamed`;
    await dashboardProduct.rename(renamed);
    await expect
      .poll(async () => (await api.gql<{ product: { name: string } }>(`query($id: ID!) { product(id: $id) { name } }`, { id: product.id })).product.name)
      .toBe(renamed);

    // Same data seen by a shopper: separate context, no admin session.
    const shopper = await browser.newPage({ baseURL: process.env.STOREFRONT_URL ?? 'http://localhost:3000' });
    await shopper.goto(`/en/default-channel/products/${product.slug}`, { waitUntil: 'commit' });
    await expect(shopper.getByRole('heading', { level: 1 })).toHaveText(renamed, { timeout: 30_000 });
    await shopper.close();
  });

  test('an empty name cannot be saved', async ({ dashboardProduct, product, api }) => {
    await dashboardProduct.open(product.id);
    await dashboardProduct.name.fill('');
    await expect(dashboardProduct.saveButton).toBeDisabled();
    const res = await api.gql<{ product: { name: string } }>(`query($id: ID!) { product(id: $id) { name } }`, { id: product.id });
    expect(res.product.name).toBe(product.name);
  });

  test('deletes a product', async ({ dashboardProduct, makeProduct, api }) => {
    const p = await makeProduct();
    await dashboardProduct.open(p.id);
    await dashboardProduct.delete();
    const res = await api.gql<{ product: null | { id: string } }>(`query($id: ID!) { product(id: $id) { id } }`, { id: p.id });
    expect(res.product).toBeNull();
  });
});
