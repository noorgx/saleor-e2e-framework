# Saleor E2E Framework

Test automation for [Saleor](https://github.com/saleor/saleor), an open-source commerce platform, self-hosted from pinned versions: Next.js storefront, React dashboard, GraphQL API. Showcase project.

- **Playwright (TypeScript)**: page objects, fixtures with API-made test data and cleanup, cross-app journeys, visual regression, axe accessibility checks, console-error guard
- **Cypress**: dashboard e2e (`cy.session`, intercepts, custom axe command) and component tests that mount the storefront's own React components
- **Flaky-test detection**: retries reported as flaky, a JSON-based flake gate, `@quarantine` tag, nightly burn-in
- **CI**: GitHub Actions, 3 Playwright shards merged into one report, Allure for both tools

![Containers](docs/diagrams/02-containers.png)

## What is covered

| Suite             | Tests                          | What it checks                                                                                                                                                                          |
| ----------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Storefront        | 16 (+3 smoke on Firefox in CI) | home, nav, PDP, not-found, search, bag (add, quantity, remove, reload), out of stock, checkout contact, email validation, shipping choice and total, payment step without a payment app |
| Dashboard         | 8                              | wrong password, signed-out redirect, product search, rename seen by a shopper, empty name blocked, delete, order fulfil                                                                 |
| Journey           | 1                              | shopper fills bag and checkout in the storefront, order paid, staff fulfil in the dashboard, API says FULFILLED                                                                         |
| Accessibility     | 5                              | axe WCAG 2.1 AA on 3 storefront and 2 dashboard views, against a reviewed baseline                                                                                                      |
| Visual            | 3                              | PDP, empty bag, dashboard sign-in; Linux baselines, 1% pixel tolerance                                                                                                                  |
| Cypress component | 7                              | storefront Button, Checkbox, Badge, DiscountPercentLabel, Accordion, axe on mounted components                                                                                          |
| Cypress e2e       | 5                              | dashboard sidebar navigation, a11y, tile search, product page vs API, unknown product                                                                                                   |
| Unit              | 4                              | flaky-report logic                                                                                                                                                                      |

## Screenshots

Reports from the latest green CI run (artifact `reports`, Saleor 3.23.54 started inside the job), plus the committed visual baselines.

|                                                                                                                                            |                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| ![Playwright report](docs/screenshots/01-pw-report.png) **Playwright HTML report:** 42 of 42 passed across 3 shards, tags per suite        | ![Test steps](docs/screenshots/02-pw-test-steps.png) **A dashboard test:** fulfil a paid order, every step timed                    |
| ![Allure overview](docs/screenshots/03-allure-overview.png) **Allure:** 50 test cases from Playwright and Cypress, 100%                    | ![Allure timeline](docs/screenshots/04-allure-timeline.png) **Allure timeline:** workers running in parallel                        |
| ![PDP baseline](tests/visual/pages.spec.ts-snapshots/storefront-pdp-visual-linux.png) **Visual baseline:** storefront product page (Linux) | ![Dashboard baseline](tests/visual/pages.spec.ts-snapshots/dashboard-login-visual-linux.png) **Visual baseline:** dashboard sign-in |

## How it works

| Concern         | How                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Test data       | fixtures create a product per test through the GraphQL API (unique name, price, stock) and delete it after, pass or fail                                        |
| Login limits    | Saleor blocks an IP after repeated logins; one UI login per run (`storageState`), one app token for API calls, one Cypress login per run (`cy.task`)            |
| Streaming pages | storefront responses can stay open 60 to 300 s; navigation waits for the first byte, then for elements (ADR 4)                                                  |
| Payments        | storefront needs a payment app for Pay; journeys pay with Saleor's dummy gateway via the API (ADR 3)                                                            |
| Async search    | Saleor indexes in a periodic job; tests wait until the API's search finds the product, then search once in the UI                                               |
| Console errors  | an auto fixture fails any test whose page logs an unexpected error; known upstream ones allowlisted with a reason                                               |
| Flaky tests     | CI retries 2x and marks pass-on-retry as flaky; `flaky-report.ts` fails the build over 5% for non-quarantined tests; nightly burn-in 5x with no retries (ADR 5) |
| Baselines       | visual: Linux renders from the Playwright image; a11y: known upstream rules listed with reasons, any new rule fails (ADR 6)                                     |
| Isolation       | every CI job starts its own Saleor in Docker; versions pinned                                                                                                   |

## Numbers

Local run on one laptop, Saleor in Docker, storefront `next start`. Showcase numbers.

| Run                                                                            | Result                                                 | Time                                                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------- |
| Playwright blocking suites (setup, unit, storefront, dashboard, journey, a11y) | 36 passed, 0 skipped                                   | 19 to 94 s (2 search tests wait 0 to 60 s for Saleor's index) |
| Cypress component + e2e                                                        | 12 passed                                              | 35 s                                                          |
| Burn-in x5, no retries, before fix                                             | 114 of 116 passed; 2 checkout tests failed 1 of 5 each | 64 s                                                          |
| Burn-in x5, no retries, after fix                                              | 116 of 116 passed, 0 flaky                             | 71 s                                                          |
| CI: 3 Playwright shards (Chrome, Firefox smoke, visual) + Cypress, merged      | 42 passed, 0 flaky                                     | about 11 min wall clock                                       |
| CI burn-in x5, no retries                                                      | 117 passed, 0 flaky                                    | 5.8 min                                                       |
| New product to searchable (Saleor beat job)                                    | 40 to 60 s measured                                    |                                                               |

## Findings in Saleor

Found while building the suite; written up as bug reports in `docs/bugs/`, worked around here.

1. **Storefront streams stay open.** Home and PDP responses stay open 60 to 90 s, the search page over 300 s, after all content rendered. `load` waits time out.
2. **Unknown product returns 200, not 404,** and the not-found page carries 3 robots tags: two `noindex`, one `index, follow`.
3. **Not-found page prefetches `/products`** without locale and channel, which returns 404.
4. **Search index can stop silently.** With `worker -B`, a worker started before migrations lost its beat process to a missing table and never indexed products again, while one-off tasks kept running. Fixed here with a `migrate` service and a separate `beat` service.
5. **Accessibility:** storefront fails 3 axe rules (footer contrast, links shown by color only, nested controls in the mega menu); dashboard fails 8 (no `lang`, zoom disabled, unnamed icon buttons, list markup, contrast).
6. **Missing image fallback:** products without media request `/placeholder.svg`, which returns 404.
7. **Address form race:** picking a country re-renders the form and can clear fields typed during the re-render (found by burn-in).

## Run it

```bash
npm ci
npx playwright install chromium
npm run sut:up && npm run sut:seed   # Saleor API :8000, dashboard :9000, sample data, admin@example.com / admin (test-only)
npm run sut:storefront               # storefront at the pinned commit on :3000 (first build about 3 min)
npm test                             # Playwright, blocking suites
npm run cy:component && npm run cy:run
```

- Smoke: `npx playwright test --grep @smoke`
- Burn-in and flaky report: `npm run test:burn-in`, then `npm run report:flaky -- test-results/results.json`
- Visual baselines (Docker): `scripts/update-baselines.sh`
- Allure: `npm run report:allure`
- More: `docs/runbook.md`

## Docs

- Diagrams (draw.io, 9 pages): `docs/diagrams/architecture.drawio`, PNGs beside it; source `scripts/generate_diagrams.py`
- ADRs: `docs/adr/` (tools, system under test, payments, streaming pages, flaky detection, baselines)
- Test plan: `docs/test-plan.md`; test cases: `docs/test-cases.md` (49, traced to spec files); bug reports: `docs/bugs/` (6)

## Next

- Self-host the Saleor Dummy Payment App to cover the Pay button in the UI
- Run burn-in history across nights into the flaky report (trend per test)
- Storefront Firefox and WebKit beyond `@smoke`
