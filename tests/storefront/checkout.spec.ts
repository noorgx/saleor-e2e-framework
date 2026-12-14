import { expect, test } from '../../src/fixtures';

test.describe('checkout', () => {
  test.beforeEach(async ({ productPage, cart, product }) => {
    await productPage.openProduct(product.slug);
    await productPage.add();
    await cart.open();
    await cart.goToCheckout();
  });

  test('starts at contact with the order summary @smoke', async ({ checkout, product }) => {
    await checkout.expectStep('Information');
    await expect(checkout.summary.getByText(product.name)).toBeVisible();
    await expect(checkout.steps.getByRole('button', { name: /Payment/ })).toBeDisabled();
  });

  test('rejects an invalid email', async ({ checkout, page }) => {
    await checkout.fillContact('not-an-email');
    await checkout.continueToPayment.click();
    await expect(page.getByText(/valid email|invalid/i).first()).toBeVisible();
    await checkout.expectStep('Information');
  });

  test('reaches the payment step with contact and address', async ({ checkout, page }) => {
    await checkout.fillContact(`shopper+${Date.now()}@example.com`);
    await checkout.fillAddress();
    await checkout.continueToPayment.click();
    // Shipping products may show a delivery method choice first.
    const delivery = page.getByRole('radio').first();
    if (await delivery.isVisible().catch(() => false)) {
      await delivery.check();
      await checkout.continueToPayment.click();
    }
    await expect(page).toHaveURL(/step=(payment|shipping)/);
  });

  test('shipping choice shows in the summary; without a payment app Pay stays blocked', async ({ checkout, page, product }) => {
    await checkout.fillContact(`shopper+${Date.now()}@example.com`);
    await checkout.fillAddress();
    await checkout.continueToPayment.click();
    await expect(page).toHaveURL(/step=shipping/, { timeout: 20_000 });
    // Seeded methods: Default (free) preselected, then paid carriers.
    // The input is visually hidden under a styled circle; users click the label.
    await page.locator('label').filter({ hasText: /^EMS/ }).click();
    await expect(page.getByRole('radio', { name: /^EMS / })).toBeChecked();
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page).toHaveURL(/step=payment/, { timeout: 20_000 });
    // Saved on continue: the summary adds shipping to the total.
    await expect(checkout.summary).toContainText('$34.20');
    await expect(checkout.summary).toContainText(`$${(product.price + 34.2).toFixed(2)}`);
    await expect(checkout.noGateway).toBeVisible();
    await expect(checkout.payButton).toBeDisabled();
  });
});
