import { expect, type Locator, type Page } from '@playwright/test';

/** Dashboard routes live under /dashboard/. */
export class DashboardPage {
  readonly nav: Locator;
  readonly saveButton: Locator;
  readonly notifications: Locator;

  constructor(readonly page: Page) {
    this.nav = page.getByRole('complementary');
    this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    this.notifications = page.getByRole('region', { name: /Notifications/ });
  }

  async goto(path: string): Promise<void> {
    await this.page.goto(`/dashboard${path}`);
    await expect(this.page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0, { timeout: 20_000 });
  }

  async expectToast(text: RegExp | string): Promise<void> {
    await expect(this.notifications.getByText(text).first()).toBeVisible();
  }
}
