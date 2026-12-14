import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { allureCypress } from 'allure-cypress/reporter';
import { defineConfig } from 'cypress';
import { KNOWN_DASHBOARD_IDS } from './tests/a11y/known-issues';

const apiUrl = process.env.SALEOR_API_URL ?? 'http://localhost:8000/graphql/';
const adminEmail = process.env.SALEOR_ADMIN_EMAIL ?? 'admin@example.com';
const adminPassword = process.env.SALEOR_ADMIN_PASSWORD ?? 'admin';

async function staffLogin(): Promise<string> {
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      query: 'mutation($e: String!, $p: String!) { tokenCreate(email: $e, password: $p) { token errors { message } } }',
      variables: { e: adminEmail, p: adminPassword },
    }),
  });
  const body = (await res.json()) as { data: { tokenCreate: { token: string | null; errors: { message: string }[] } } };
  const { token, errors } = body.data.tokenCreate;
  if (!token) throw new Error(`staff login failed: ${JSON.stringify(errors)}`);
  return token;
}

const storefrontSrc = fileURLToPath(new URL('./.sut/storefront/src', import.meta.url));
const storefrontModules = fileURLToPath(new URL('./.sut/storefront/node_modules', import.meta.url));

/**
 * Cypress covers the dashboard (e2e) and mounts the storefront's own React
 * components (component testing, Vite). Components come from the pinned
 * storefront checkout; React resolves from its node_modules so there is one copy.
 */
export default defineConfig({
  video: false,
  viewportWidth: 1280,
  viewportHeight: 800,
  screenshotOnRunFailure: true,
  retries: { runMode: 2, openMode: 0 },
  defaultCommandTimeout: 10_000,
  e2e: {
    baseUrl: process.env.DASHBOARD_URL ?? 'http://localhost:9000',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    // Cypress 16: public values in `expose`, secrets in `env` (read with cy.env).
    expose: { apiUrl, adminEmail, knownDashboardA11y: KNOWN_DASHBOARD_IDS },
    env: { adminPassword },
    setupNodeEvents(on, config) {
      allureCypress(on, config, { resultsDir: 'allure-results' });
      // One staff login per run, held in the config process (Saleor rate-limits logins per IP).
      let token: Promise<string> | undefined;
      on('task', { staffToken: () => (token ??= staffLogin()) });
      return config;
    },
  },
  component: {
    specPattern: 'cypress/component/**/*.cy.tsx',
    supportFile: 'cypress/support/component.tsx',
    devServer: {
      framework: 'react',
      bundler: 'vite',
      viteConfig: {
        plugins: [react()],
        // Storefront modules read NEXT_PUBLIC_* at import time, as Next.js inlines them.
        define: {
          'process.env': JSON.stringify({
            NEXT_PUBLIC_DEFAULT_CHANNEL: 'default-channel',
            NEXT_PUBLIC_SALEOR_API_URL: 'http://localhost:8000/graphql/',
            NEXT_PUBLIC_STOREFRONT_URL: 'http://localhost:3000',
            NODE_ENV: 'test',
          }),
        },
        resolve: {
          alias: [
            { find: /^@\//, replacement: `${storefrontSrc}/` },
            { find: /^react$/, replacement: `${storefrontModules}/react` },
            { find: /^react\/(.*)$/, replacement: `${storefrontModules}/react/$1` },
            { find: /^react-dom$/, replacement: `${storefrontModules}/react-dom` },
            { find: /^react-dom\/(.*)$/, replacement: `${storefrontModules}/react-dom/$1` },
          ],
          dedupe: ['react', 'react-dom'],
        },
        server: { fs: { allow: ['.', storefrontSrc, storefrontModules] } },
      },
    },
    setupNodeEvents(on, config) {
      allureCypress(on, config, { resultsDir: 'allure-results' });
      return config;
    },
  },
});
