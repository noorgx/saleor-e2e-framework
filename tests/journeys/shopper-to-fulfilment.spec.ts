import { completeWithDummyPayment } from '../../src/api/checkout';
import { env } from '../../src/env';
import { expect, test } from '../../src/fixtures';
import { OrderDetailPage } from '../../src/pages/dashboard/orders';

/**
 * Cross-app journey: a shopper fills the bag and checkout in the storefront, the
 * order is paid with Saleor's dummy gateway (the storefront needs a payment app
 * for its Pay button), staff fulfil it in the dashboard, the API agrees.
 */
test('shopper buys in the storefront, staff fulfils in the dashboard @smoke', async ({ productPage, cart, checkout, product, api, browser }) => {
  await test.step('shopper adds the product and opens checkout', async () => {
    await productPage.openProduct(product.slug);
    await productPage.add();
    await cart.open();
    await cart.goToCheckout();
    await checkout.fillContact(`journey+${Date.now()}@example.com`);
    await checkout.fillAddress();
    // Saves contact and shipping address on the checkout.
    await checkout.continueToPayment.click();
    await expect(productPage.page).toHaveURL(/step=(shipping|delivery|payment)/, { timeout: 20_000 });
  });

  const checkoutId = cart.checkoutId();
  const order = await test.step('payment with the dummy gateway', async () => completeWithDummyPayment(api, checkoutId));

  await test.step('staff fulfil the order', async () => {
    const staff = await browser.newContext({ baseURL: env.dashboardUrl, storageState: '.auth/admin.json' });
    const page = await staff.newPage();
    const detail = new OrderDetailPage(page);
    await detail.open(order.orderId);
    await expect(detail.lineCell(product.name)).toHaveText(product.name);
    await detail.fulfillAll();
    await expect(detail.status('Fulfilled')).toBeVisible();
    await staff.close();
  });

  await test.step('the API reports the order fulfilled', async () => {
    const res = await api.gql<{ order: { status: string; userEmail: string } }>(`query($id: ID!) { order(id: $id) { status userEmail } }`, {
      id: order.orderId,
    });
    expect(res.order.status).toBe('FULFILLED');
    expect(res.order.userEmail).toMatch(/^journey\+/);
  });
});
