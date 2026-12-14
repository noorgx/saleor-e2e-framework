import { expect, type Locator, type Page } from '@playwright/test';
import { testAddress } from '../../api/checkout';

export class CheckoutPage {
  readonly email: Locator;
  readonly continueToPayment: Locator;
  readonly steps: Locator;
  readonly summary: Locator;
  readonly payButton: Locator;
  readonly noGateway: Locator;

  constructor(readonly page: Page) {
    this.email = page.getByRole('textbox', { name: 'Email address' });
    this.continueToPayment = page.getByRole('button', { name: /Continue to (payment|shipping|delivery)/ });
    this.steps = page.getByRole('navigation', { name: 'Checkout steps' });
    this.summary = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Order Summary' }) });
    this.payButton = page.getByRole('button', { name: /^Pay / });
    this.noGateway = page.getByText('No payment gateway configured');
  }

  async fillContact(email: string): Promise<void> {
    await this.fillStable(this.email, email);
  }

  /**
   * Fills whichever address form is on screen (shipping on step 1, billing on payment).
   * Picking the country re-renders the form (US adds "Zip code" and "State"); values
   * typed during that re-render were lost in 2 of 116 burn-in runs. So: country first,
   * wait for the US fields, then fill and confirm each value.
   */
  async fillAddress(scope: Locator = this.page.locator('body')): Promise<void> {
    const a = testAddress;
    await scope.getByRole('combobox', { name: 'Country/Region' }).first().selectOption({ label: 'United States' });
    const postal = scope.getByRole('textbox', { name: /zip code/i }).first();
    await expect(postal).toBeVisible();
    await this.fillStable(scope.getByRole('textbox', { name: 'First name' }).first(), a.firstName);
    await this.fillStable(scope.getByRole('textbox', { name: 'Last name' }).first(), a.lastName);
    await this.fillStable(scope.getByRole('textbox', { name: 'Street address' }).first(), a.streetAddress1);
    await this.fillStable(scope.getByRole('textbox', { name: 'City' }).first(), a.city);
    await this.fillStable(postal, a.postalCode);
    const state = scope.getByRole('combobox', { name: /^(state|province)/i }).first();
    await state.selectOption({ label: 'California' });
    await expect(state).not.toHaveValue('');
    // Nothing cleared by a late re-render.
    await expect(scope.getByRole('textbox', { name: 'First name' }).first()).toHaveValue(a.firstName);
    await expect(scope.getByRole('textbox', { name: 'City' }).first()).toHaveValue(a.city);
    await expect(postal).toHaveValue(a.postalCode);
  }

  /** Fill, then confirm the value stuck; refill if a re-render cleared it. */
  private async fillStable(field: Locator, value: string): Promise<void> {
    await expect(async () => {
      await field.fill(value);
      await expect(field).toHaveValue(value, { timeout: 1_000 });
    }).toPass({ timeout: 10_000 });
  }

  async expectStep(name: 'Information' | 'Shipping' | 'Payment'): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`step=${name === 'Information' ? 'contact' : name.toLowerCase()}`));
  }

  summaryTotal(): Locator {
    return this.summary.getByText('Total', { exact: true }).locator('xpath=following-sibling::*[1]');
  }
}
