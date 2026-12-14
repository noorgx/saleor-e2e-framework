import { completeWithDummyPayment, createCheckout } from '../../src/api/checkout';
import { expect, test } from '../../src/fixtures';

test.describe('orders in the dashboard', () => {
  test('a paid order shows its lines and can be fulfilled @smoke', async ({ api, product, dashboardOrder }) => {
    const checkout = await createCheckout(api, [{ variantId: product.variantId, quantity: 2 }]);
    const order = await completeWithDummyPayment(api, checkout.id);

    await dashboardOrder.open(order.orderId);
    await expect(dashboardOrder.title).toContainText(`Order #${order.number}`);
    await expect(dashboardOrder.status('Unfulfilled')).toBeVisible();
    await expect(dashboardOrder.status('Paid')).toBeVisible();
    await expect(dashboardOrder.lineCell(product.name)).toHaveText(product.name);

    await dashboardOrder.fulfillAll();
    await expect(dashboardOrder.status('Fulfilled')).toBeVisible();

    const res = await api.gql<{ order: { status: string } }>(`query($id: ID!) { order(id: $id) { status } }`, { id: order.orderId });
    expect(res.order.status).toBe('FULFILLED');
  });
});
