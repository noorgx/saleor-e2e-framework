import { expect, type Locator, type Page } from '@playwright/test';
import { StorefrontPage } from './base';

export class ProductPage extends StorefrontPage {
  readonly title: Locator;
  readonly addToBag: Locator;
  readonly breadcrumb: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByRole('heading', { level: 1 });
    this.addToBag = page.getByRole('button', { name: 'Add to bag' });
    this.breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  }

  async openProduct(slug: string): Promise<void> {
    await this.open(`/products/${slug}`);
    await expect(this.title).toBeVisible();
  }

  /** Picks a variant option (size, colour) when the product has them. */
  async chooseOption(name: string): Promise<void> {
    await this.page
      .getByRole('button', { name, exact: true })
      .or(this.page.getByRole('radio', { name, exact: true }))
      .first()
      .click();
  }

  async add(): Promise<void> {
    const before = await this.cartCount();
    await this.addToBag.click();
    await this.expectCartCount(before + 1);
  }

  price(): Locator {
    return this.title.locator('xpath=following::*[contains(text(), "$")][1]');
  }
}
