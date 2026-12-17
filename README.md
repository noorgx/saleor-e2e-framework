# Saleor E2E Framework: Playwright and Cypress suites for an open-source shop

Showcase project. Test automation for [Saleor](https://github.com/saleor/saleor), an open-source commerce platform, self-hosted from pinned versions: Next.js storefront, React dashboard, GraphQL API.

- **Playwright (TypeScript)**: page objects, fixtures with API-made test data and cleanup, cross-app journeys, visual regression, axe accessibility checks, console-error guard
- **Cypress**: dashboard e2e (`cy.session`, intercepts, custom axe command) and component tests that mount the storefront's own React components
- **Flaky-test detection**: retries reported as flaky, a JSON-based flake gate, `@quarantine` tag, nightly burn-in
- **CI**: GitHub Actions, 3 Playwright shards merged into one report, Allure for both tools

![Allure overview](docs/screenshots/03-allure-overview.png)

## Results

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

What is covered:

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

## What testing found

Found while building the suite; written up as bug reports in `docs/bugs/`, worked around here.

1. **Storefront streams stay open.** Home and PDP responses stay open 60 to 90 s, the search page over 300 s, after all content rendered. `load` waits time out.
2. **Unknown product returns 200, not 404,** and the not-found page carries 3 robots tags: two `noindex`, one `index, follow`.
3. **Not-found page prefetches `/products`** without locale and channel, which returns 404.
4. **Search index can stop silently.** With `worker -B`, a worker started before migrations lost its beat process to a missing table and never indexed products again, while one-off tasks kept running. Fixed here with a `migrate` service and a separate `beat` service.
5. **Accessibility:** storefront fails 3 axe rules (footer contrast, links shown by color only, nested controls in the mega menu); dashboard fails 8 (no `lang`, zoom disabled, unnamed icon buttons, list markup, contrast).
6. **Missing image fallback:** products without media request `/placeholder.svg`, which returns 404.
7. **Address form race:** picking a country re-renders the form and can clear fields typed during the re-render (found by burn-in).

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

## Screenshots

Reports from the latest green CI run (artifact `reports`, Saleor 3.23.54 started inside the job). Committed visual baselines: [storefront product page](tests/visual/pages.spec.ts-snapshots/storefront-pdp-visual-linux.png), [dashboard sign-in](tests/visual/pages.spec.ts-snapshots/dashboard-login-visual-linux.png) (Linux).

<!-- gallery:screenshots:start -->
4 screenshots from local runs (showcase, not client data).

<table>
<tr><td width="50%" valign="top"><a href="docs/screenshots/01-pw-report.png"><img src="docs/screenshots/01-pw-report.png" alt="Playwright HTML report: 42 of 42 passed across 3 shards, tags per suite"></a><br><sub>Playwright HTML report: 42 of 42 passed across 3 shards, tags per suite</sub></td><td width="50%" valign="top"><a href="docs/screenshots/02-pw-test-steps.png"><img src="docs/screenshots/02-pw-test-steps.png" alt="A dashboard test: fulfil a paid order, every step timed"></a><br><sub>A dashboard test: fulfil a paid order, every step timed</sub></td></tr>
<tr><td width="50%" valign="top"><a href="docs/screenshots/03-allure-overview.png"><img src="docs/screenshots/03-allure-overview.png" alt="Allure: 50 test cases from Playwright and Cypress, 100%"></a><br><sub>Allure: 50 test cases from Playwright and Cypress, 100%</sub></td><td width="50%" valign="top"><a href="docs/screenshots/04-allure-timeline.png"><img src="docs/screenshots/04-allure-timeline.png" alt="Allure timeline: workers running in parallel"></a><br><sub>Allure timeline: workers running in parallel</sub></td></tr>
</table>
<!-- gallery:screenshots:end -->

## Architecture

<!-- gallery:architecture:start -->
Nine draw.io diagrams; source in `docs/diagrams/architecture.drawio`. Click for full size.

<table>
<tr><td width="33%" valign="top"><a href="docs/diagrams/1-context.png"><img src="docs/diagrams/1-context.png" alt="1. System context"></a><br><sub>1. System context</sub></td><td width="33%" valign="top"><a href="docs/diagrams/2-containers.png"><img src="docs/diagrams/2-containers.png" alt="2. Containers"></a><br><sub>2. Containers</sub></td><td width="33%" valign="top"><a href="docs/diagrams/3-deployment.png"><img src="docs/diagrams/3-deployment.png" alt="3. CI deployment"></a><br><sub>3. CI deployment</sub></td></tr>
<tr><td width="33%" valign="top"><a href="docs/diagrams/4-data-flow.png"><img src="docs/diagrams/4-data-flow.png" alt="4. Data flow"></a><br><sub>4. Data flow</sub></td><td width="33%" valign="top"><a href="docs/diagrams/5-sequence.png"><img src="docs/diagrams/5-sequence.png" alt="5. Sequence"></a><br><sub>5. Sequence</sub></td><td width="33%" valign="top"><a href="docs/diagrams/6-use-cases.png"><img src="docs/diagrams/6-use-cases.png" alt="6. Use cases"></a><br><sub>6. Use cases</sub></td></tr>
<tr><td width="33%" valign="top"><a href="docs/diagrams/7-modules.png"><img src="docs/diagrams/7-modules.png" alt="7. Modules"></a><br><sub>7. Modules</sub></td><td width="33%" valign="top"><a href="docs/diagrams/8-data-model.png"><img src="docs/diagrams/8-data-model.png" alt="8. ERD"></a><br><sub>8. ERD</sub></td><td width="33%" valign="top"><a href="docs/diagrams/9-state-machines.png"><img src="docs/diagrams/9-state-machines.png" alt="9. State machines"></a><br><sub>9. State machines</sub></td></tr>
</table>
<!-- gallery:architecture:end -->

- Diagrams (draw.io, 9 pages): `docs/diagrams/architecture.drawio`, PNGs beside it; source `scripts/generate_diagrams.py`
- Test plan: `docs/test-plan.md`; test cases: `docs/test-cases.md` (49, traced to spec files); bug reports: `docs/bugs/` (6)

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

## Cloud version

No cloud deployment. Every CI job starts its own Saleor in Docker; versions pinned.

## Decisions

<!-- gallery:decisions:start -->
- [1. Playwright for most suites, Cypress for dashboard e2e and components](docs/adr/0001-tools-playwright-and-cypress.md)
- [2. Saleor under test: pinned images, storefront built from a pinned commit](docs/adr/0002-system-under-test.md)
- [3. Order journeys pay through the API with Saleor's dummy gateway](docs/adr/0003-payments-through-dummy-gateway.md)
- [4. Storefront navigation waits for the first byte, then for elements](docs/adr/0004-navigation-on-streaming-pages.md)
- [5. Flaky tests: measured from results, gated, quarantined by tag](docs/adr/0005-flaky-test-detection.md)
- [6. Visual and accessibility baselines](docs/adr/0006-visual-and-a11y-baselines.md)
<!-- gallery:decisions:end -->

## Limits

Not done yet:

- Self-host the Saleor Dummy Payment App to cover the Pay button in the UI
- Run burn-in history across nights into the flaky report (trend per test)
- Storefront Firefox and WebKit beyond `@smoke`
