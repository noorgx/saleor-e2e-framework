import { expect, test } from '../../src/fixtures';

test.describe('cart', () => {
  test('adding a product updates the badge and the bag @smoke', async ({ productPage, cart, product }) => {
    await productPage.openProduct(product.slug);
    await productPage.add();

    await cart.open();
    await expect(cart.line(product.name)).toBeVisible();
    await expect(cart.subtotal).toHaveText(`$${product.price.toFixed(2)}`);
  });

  test('changing quantity recalculates the subtotal', async ({ productPage, cart, product }) => {
    await productPage.openProduct(product.slug);
    await productPage.add();
    await cart.open();

    await cart.increase(product.name);
    await expect(cart.subtotal).toHaveText(`$${(product.price * 2).toFixed(2)}`);
  });

  test('removing the last line empties the bag', async ({ productPage, cart, product, storefront }) => {
    await productPage.openProduct(product.slug);
    await productPage.add();
    await cart.open();

    await cart.remove(product.name);
    await expect(cart.dialog.getByText(/empty/i)).toBeVisible();
    await storefront.expectCartCount(0);
  });

  test('the bag survives a reload (cart kept in a cookie)', async ({ productPage, cart, product, page }) => {
    await productPage.openProduct(product.slug);
    await productPage.add();

    await page.reload({ waitUntil: 'commit' });
    await productPage.expectCartCount(1);
    await cart.open();
    await expect(cart.line(product.name)).toBeVisible();
  });

  test('an out-of-stock product cannot be added', async ({ productPage, makeProduct }) => {
    const p = await makeProduct({ stock: 0 });
    await productPage.openProduct(p.slug);
    await expect(productPage.addToBag.or(productPage.page.getByRole('button', { name: /sold out|out of stock/i }))).toBeDisabled();
  });
});
