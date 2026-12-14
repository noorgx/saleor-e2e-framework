import { expect, type Locator, type Page } from '@playwright/test';
import { storefrontPath } from '../../env';

/**
 * Shared storefront chrome. Navigation waits for the first byte only ("commit"):
 * the self-hosted storefront keeps some streamed responses open (see README,
 * Findings), so tests wait for the element they need instead of the load event.
 */
export class StorefrontPage {
  readonly header: Locator;
  readonly search: Locator;
  readonly cartButton: Locator;
  readonly main: Locator;

  constructor(readonly page: Page) {
    this.header = page.getByRole('banner');
    this.search = page.getByRole('textbox', { name: 'Search for products' });
    this.cartButton = page.getByTestId('CartNavItem');
    this.main = page.getByRole('main').first();
  }

  async open(path = ''): Promise<void> {
    await this.page.goto(storefrontPath(path), { waitUntil: 'commit' });
    await expect(this.header).toBeVisible();
  }

  async cartCount(): Promise<number> {
    const label = (await this.cartButton.getAttribute('aria-label')) ?? (await this.cartButton.innerText());
    return Number(label.match(/(\d+) items?/)?.[1] ?? 0);
  }

  async expectCartCount(n: number): Promise<void> {
    await expect(this.cartButton).toContainText(`${n} item${n === 1 ? '' : 's'} in cart`);
  }

  async searchFor(term: string): Promise<void> {
    await this.search.fill(term);
    await this.search.press('Enter');
  }

  productCard(name: string): Locator {
    return this.main.getByRole('article').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }
}
