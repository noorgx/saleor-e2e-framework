import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { test as setup } from '@playwright/test';
import { SaleorApi } from '../src/api/saleor';

const TOKEN_FILE = '.auth/app-token.txt';

/**
 * One staff login per run, then an app token for all workers. Saleor rate-limits
 * logins per IP; logging in from every worker trips it. App tokens do not expire
 * and are the intended way for automation to call the API.
 */
setup('saleor app token', async () => {
  mkdirSync('.auth', { recursive: true });
  if (existsSync(TOKEN_FILE)) {
    const token = readFileSync(TOKEN_FILE, 'utf8').trim();
    try {
      await new SaleorApi(token).gql('{ shop { name } app { id } }');
      process.env.SALEOR_APP_TOKEN = token;
      return;
    } catch {
      // stale token (database reset): make a new one
    }
  }
  const staff = await SaleorApi.asAdmin();
  const res = await staff.mutate<{ appCreate: { authToken: string } }>(
    `mutation { appCreate(input: { name: "e2e-framework", permissions: [MANAGE_PRODUCTS, MANAGE_PRODUCT_TYPES_AND_ATTRIBUTES, MANAGE_ORDERS, MANAGE_CHECKOUTS, HANDLE_PAYMENTS, MANAGE_CHANNELS, MANAGE_USERS] }) { authToken errors { field message } } }`,
  );
  writeFileSync(TOKEN_FILE, res.appCreate.authToken);
  process.env.SALEOR_APP_TOKEN = res.appCreate.authToken;
});
