import { mkdirSync } from 'node:fs';
import { test as setup } from '@playwright/test';
import { env } from '../src/env';
import { DashboardLogin } from '../src/pages/dashboard/login';

// Log in once through the real form; every dashboard test reuses the session.
setup('dashboard admin session', async ({ page }) => {
  mkdirSync('.auth', { recursive: true });
  await page.context().clearCookies();
  const login = new DashboardLogin(page);
  await page.goto(`${env.dashboardUrl}/dashboard/`);
  await page.getByRole('textbox', { name: 'Email address' }).fill(env.adminEmail);
  await page.getByRole('textbox', { name: 'Password' }).fill(env.adminPassword);
  await page.getByRole('button', { name: 'Log in' }).click();
  await login.expectLoggedIn();
  await page.context().storageState({ path: '.auth/admin.json' });
});
