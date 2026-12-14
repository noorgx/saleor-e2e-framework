import { expect, type Locator, type Page } from '@playwright/test';

/** The slide-over bag ("Your Bag" dialog). */
export class CartDrawer {
  readonly dialog: Locator;
  readonly checkout: Locator;
  readonly subtotal: Locator;

  constructor(readonly page: Page) {
    this.dialog = page.getByRole('dialog', { name: 'Your Bag' });
    this.checkout = this.dialog.getByRole('link', { name: 'Checkout' });
    this.subtotal = this.dialog.getByText('Subtotal').locator('xpath=following-sibling::*[1]');
  }

  /**
   * Navigation waits only for the first byte, so the button can be clicked before React
   * hydrates it and the click does nothing (seen once in CI). Retry until the bag opens.
   */
  async open(): Promise<void> {
    await expect(async () => {
      await this.page.getByTestId('CartNavItem').click();
      await expect(this.dialog).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
  }

  line(name: string): Locator {
    return this.dialog.getByRole('listitem').filter({ has: this.page.getByRole('link', { name, exact: true }) });
  }

  async quantity(name: string): Promise<number> {
    const line = this.line(name);
    const text = await line.getByRole('button', { name: 'Decrease quantity' }).locator('xpath=following-sibling::*[1]').innerText();
    return Number(text);
  }

  async increase(name: string): Promise<void> {
    const before = await this.quantity(name);
    await this.line(name).getByRole('button', { name: 'Increase quantity' }).click();
    await expect.poll(() => this.quantity(name)).toBe(before + 1);
  }

  async remove(name: string): Promise<void> {
    await this.line(name)
      .getByRole('button', { name: `Remove ${name}` })
      .click();
    await expect(this.line(name)).toHaveCount(0);
  }

  async goToCheckout(): Promise<void> {
    await this.checkout.click();
    await this.page.waitForURL(/\/checkout\?checkout=/);
  }

  checkoutId(): string {
    const url = new URL(this.page.url());
    const id = url.searchParams.get('checkout');
    if (!id) throw new Error(`not on a checkout URL: ${url}`);
    return id;
  }
}
