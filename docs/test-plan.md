# Test plan: Saleor storefront and dashboard

Showcase project. Target: self-hosted Saleor, pinned versions (ADR 2).

## Scope

| In                                                                    | Out                                                       |
| --------------------------------------------------------------------- | --------------------------------------------------------- |
| Storefront: browse, PDP, search, bag, checkout up to payment          | Payment apps (none installed; Pay covered via API, ADR 3) |
| Dashboard: sign-in, products (search, edit, delete), order fulfilment | Dashboard settings, apps, translations, discounts         |
| Cross-app journey: shopper order to staff fulfilment                  | Email content (Mailpit catches it; not asserted)          |
| Accessibility (WCAG 2.1 AA, axe) on 5 views + mounted components      | Manual screen-reader passes                               |
| Visual regression on 3 seeded views                                   | Pixel checks on data that changes per run                 |
| Storefront React components in isolation (Cypress)                    | Load and performance (separate project, Q4)               |

## Approach

- Risk first: money paths (bag totals, shipping total, order status) and staff actions with side effects (rename, delete, fulfil) get `@smoke`.
- Each test makes its own data through the API and deletes it after; no test depends on another.
- Assert the effect, not the click: API checks after UI changes (rename, delete, fulfil).
- UI selectors by role and label first, `data-test-id` where Saleor provides it.

## Environments

| Where               | Stack                                    | Browsers                                           |
| ------------------- | ---------------------------------------- | -------------------------------------------------- |
| Local               | Docker Compose + storefront `next start` | Chromium; visual in the Linux Playwright image     |
| CI (GitHub Actions) | fresh stack per job                      | Chromium (all), Firefox (`@smoke`), Cypress Chrome |

## Entry and exit

- Entry: stack healthy (`/health/`), sample data seeded, storefront answers on :3000.
- Exit for a merge: all blocking jobs green, flake rate at most 5% per test (report job), no new axe rule, no new visual diff over 1%.

## Schedule

| When                 | What                                                 |
| -------------------- | ---------------------------------------------------- |
| Every PR and push    | check (lint, types, unit), 3 shards, Cypress, report |
| Nightly 03:00 UTC    | burn-in: stable suites x5, no retries, threshold 0   |
| Always, non-blocking | quarantine job for `@quarantine` tests               |

## Risks

| Risk                                                | Mitigation                                              |
| --------------------------------------------------- | ------------------------------------------------------- |
| Streamed pages never finish loading                 | wait for first byte, then elements (ADR 4)              |
| Background jobs (search index) are slow and untimed | wait on the API's own search before the UI (ADR 5)      |
| Login rate limit per IP                             | one login per run, app token for API calls              |
| Upstream release changes the UI                     | versions pinned; bump on purpose with a baseline review |

## Deliverables

Test cases (`docs/test-cases.md`, 49), bug reports (`docs/bugs/`, 6), reports per CI run (Playwright HTML, Allure, flaky table).
