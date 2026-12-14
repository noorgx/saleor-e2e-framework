import { expect, type Locator, type Page } from '@playwright/test';
import { DashboardPage } from './base';

export class ProductListPage extends DashboardPage {
  readonly search: Locator;
  readonly gridView: Locator;
  readonly createButton: Locator;

  constructor(page: Page) {
    super(page);
    this.search = page.getByRole('textbox', { name: 'Search products...' });
    this.gridView = page.getByRole('radio', { name: 'Grid view' });
    this.createButton = page.getByRole('button', { name: 'Create Product' });
  }

  async open(): Promise<void> {
    await this.goto('/products/');
    await expect(this.search).toBeVisible();
  }

  /** The list view is a canvas grid; the tile view has real elements to assert on. */
  async searchTiles(term: string): Promise<void> {
    await this.gridView.check();
    await this.search.fill(term);
    await expect(this.page).toHaveURL(new RegExp(`query=${encodeURIComponent(term).replace(/%20/g, '(\\+|%20)')}`));
  }

  /** Tiles show the thumbnail (alt = name) or, without media, the name as text. */
  tile(name: string): Locator {
    return this.page
      .getByRole('img', { name, exact: true })
      .or(this.page.getByText(name, { exact: true }))
      .first();
  }
}

export class ProductDetailPage extends DashboardPage {
  readonly name: Locator;
  readonly moreActions: Locator;

  constructor(page: Page) {
    super(page);
    this.name = page.getByRole('textbox', { name: 'Name', exact: true });
    this.moreActions = page.getByRole('button', { name: 'More actions' });
  }

  async open(id: string): Promise<void> {
    await this.goto(`/products/${id}`);
    await expect(this.name).toBeVisible();
  }

  async rename(name: string): Promise<void> {
    await this.name.fill(name);
    await expect(this.saveButton).toBeEnabled();
    await this.saveButton.click();
    // Saved when the form is clean again; callers check the data through the API.
    await expect(this.saveButton).toBeDisabled({ timeout: 15_000 });
  }

  async delete(): Promise<void> {
    await this.moreActions.click();
    await this.page.getByRole('menuitem', { name: /Delete/ }).click();
    await this.page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(this.page).toHaveURL(/\/dashboard\/products\/?(\?|$)/);
  }
}
