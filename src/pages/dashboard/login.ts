import { expect, type Page } from '@playwright/test';

export class DashboardLogin {
  constructor(readonly page: Page) {}

  async login(email: string, password: string): Promise<void> {
    await this.page.goto('/dashboard/');
    await this.page.getByRole('textbox', { name: 'Email address' }).fill(email);
    await this.page.getByRole('textbox', { name: 'Password' }).fill(password);
    await this.page.getByRole('button', { name: 'Log in' }).click();
  }

  async expectLoggedIn(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/(home|$)/);
    await expect(this.page.getByRole('complementary')).toBeVisible();
  }

  async expectError(): Promise<void> {
    await expect(
      this.page
        .getByRole('alert')
        .or(this.page.getByText(/incorrect|invalid|Please/i))
        .first(),
    ).toBeVisible();
  }
}
