import { expect, test } from '../../src/fixtures';
import { DashboardLogin } from '../../src/pages/dashboard/login';

test.describe('dashboard sign-in', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('wrong password is rejected @smoke', async ({ page }) => {
    const login = new DashboardLogin(page);
    await login.login('admin@example.com', 'wrong-password');
    await login.expectError();
    await expect(page).not.toHaveURL(/\/dashboard\/home/);
  });

  test('a protected page sends a signed-out user to sign in', async ({ page }) => {
    await page.goto('/dashboard/orders/');
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  });
});
