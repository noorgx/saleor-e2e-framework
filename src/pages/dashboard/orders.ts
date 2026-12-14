import { expect, type Locator, type Page } from '@playwright/test';
import { DashboardPage } from './base';

export class OrderDetailPage extends DashboardPage {
  readonly fulfillButton: Locator;
  readonly title: Locator;

  constructor(page: Page) {
    super(page);
    this.fulfillButton = page.getByRole('button', { name: 'Fulfill', exact: true });
    // The header reads "Order #22 Unfulfilled Placed just now" in one block.
    this.title = page.getByText(/^Order #\d+/).first();
  }

  async open(id: string): Promise<void> {
    await this.goto(`/orders/${id}`);
    await expect(this.title).toBeVisible();
  }

  status(text: string): Locator {
    return this.page.getByText(text, { exact: true }).first();
  }

  /** Order lines render in a canvas grid backed by a hidden accessible table. */
  lineCell(text: string): Locator {
    return this.page
      .getByRole('gridcell', { name: text, exact: true })
      .or(this.page.locator('td[role="gridcell"]', { hasText: text }))
      .first();
  }

  async fulfillAll(tracking = 'E2E-TRACK-1'): Promise<void> {
    await this.fulfillButton.click();
    await expect(this.page).toHaveURL(/\/fulfill$/);
    await this.page.getByRole('textbox', { name: 'Tracking number' }).fill(tracking);
    await this.page.getByRole('checkbox', { name: 'Send fulfillment email to customer' }).uncheck();
    await this.page.getByRole('button', { name: 'Fulfill', exact: true }).click();
    await expect(this.page).not.toHaveURL(/\/fulfill$/);
  }
}
