import { defineConfig, devices } from '@playwright/test';
import { env } from './src/env';

const CI = Boolean(process.env.CI);

/**
 * Projects:
 *   setup      logs in to the dashboard once, saves the session (storageState)
 *   storefront shopper flows on the Next.js storefront (Chromium + Firefox in CI)
 *   dashboard  admin flows, reuses the saved session
 *   visual     screenshot comparison, Chromium only, fixed viewport
 *   a11y       axe-core scans with a reviewed baseline
 * Tags: @smoke (fast gate), @quarantine (known flaky, run in a non-blocking job).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0, // a pass on retry is reported as flaky, not hidden
  workers: CI ? 2 : undefined,
  timeout: 45_000,
  expect: { timeout: 10_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  grepInvert: process.env.INCLUDE_QUARANTINE ? undefined : /@quarantine/,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['allure-playwright', { resultsDir: 'allure-results', detail: false, environmentInfo: { saleor: process.env.SALEOR_VERSION ?? '3.23.54' } }],
    ...(CI ? [['blob', { outputDir: 'blob-report' }] as const] : []),
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    { name: 'unit', testDir: './tests/unit' },
    {
      name: 'storefront',
      testDir: './tests/storefront',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], baseURL: env.storefrontUrl },
    },
    ...(CI
      ? [
          {
            name: 'storefront-firefox',
            testDir: './tests/storefront',
            dependencies: ['setup'],
            grep: /@smoke/,
            use: { ...devices['Desktop Firefox'], baseURL: env.storefrontUrl },
          },
        ]
      : []),
    {
      name: 'dashboard',
      testDir: './tests/dashboard',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], baseURL: env.dashboardUrl, storageState: '.auth/admin.json' },
    },
    {
      name: 'journeys',
      testDir: './tests/journeys',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], baseURL: env.storefrontUrl },
    },
    {
      name: 'visual',
      testDir: './tests/visual',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
    },
    {
      name: 'a11y',
      testDir: './tests/a11y',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
