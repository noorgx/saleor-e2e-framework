# Test cases

Generated from the suites (`npx playwright test --list`, Cypress `it()` titles). ID order follows the files. P1 = `@smoke` (fast gate on every PR, also on Firefox in CI); P2 = full run.

| ID     | Area              | Case                                                                          | Priority | Spec                                              |
| ------ | ----------------- | ----------------------------------------------------------------------------- | -------- | ------------------------------------------------- |
| TC-001 | Framework         | a pass on retry counts as flaky                                               | P2       | `tests/unit/flaky-report.test.ts:28`              |
| TC-002 | Framework         | burn-in with mixed outcomes counts the failing repeats                        | P2       | `tests/unit/flaky-report.test.ts:33`              |
| TC-003 | Framework         | a test that always fails is broken, not flaky                                 | P2       | `tests/unit/flaky-report.test.ts:38`              |
| TC-004 | Framework         | quarantine tags are recognised                                                | P2       | `tests/unit/flaky-report.test.ts:43`              |
| TC-005 | Storefront        | home shows featured products that link to their pages @smoke                  | P1       | `tests/storefront/browse.spec.ts:5`               |
| TC-006 | Storefront        | main navigation reaches the full product list                                 | P2       | `tests/storefront/browse.spec.ts:16`              |
| TC-007 | Storefront        | product page shows name, price and breadcrumb for a new product               | P2       | `tests/storefront/browse.spec.ts:23`              |
| TC-008 | Storefront        | an unknown product slug shows the not-found page, marked noindex              | P2       | `tests/storefront/browse.spec.ts:35`              |
| TC-009 | Storefront        | search finds a seeded product at once                                         | P2       | `tests/storefront/browse.spec.ts:41`              |
| TC-010 | Storefront        | a new product is found by search once Saleor has indexed it @slow             | P2       | `tests/storefront/browse.spec.ts:50`              |
| TC-011 | Storefront        | search with no match says so                                                  | P2       | `tests/storefront/browse.spec.ts:59`              |
| TC-012 | Storefront        | adding a product updates the badge and the bag @smoke                         | P1       | `tests/storefront/cart.spec.ts:4`                 |
| TC-013 | Storefront        | changing quantity recalculates the subtotal                                   | P2       | `tests/storefront/cart.spec.ts:13`                |
| TC-014 | Storefront        | removing the last line empties the bag                                        | P2       | `tests/storefront/cart.spec.ts:22`                |
| TC-015 | Storefront        | the bag survives a reload (cart kept in a cookie)                             | P2       | `tests/storefront/cart.spec.ts:32`                |
| TC-016 | Storefront        | an out-of-stock product cannot be added                                       | P2       | `tests/storefront/cart.spec.ts:42`                |
| TC-017 | Storefront        | starts at contact with the order summary @smoke                               | P1       | `tests/storefront/checkout.spec.ts:11`            |
| TC-018 | Storefront        | rejects an invalid email                                                      | P2       | `tests/storefront/checkout.spec.ts:17`            |
| TC-019 | Storefront        | reaches the payment step with contact and address                             | P2       | `tests/storefront/checkout.spec.ts:24`            |
| TC-020 | Storefront        | shipping choice shows in the summary; without a payment app Pay stays blocked | P2       | `tests/storefront/checkout.spec.ts:37`            |
| TC-021 | Dashboard         | wrong password is rejected @smoke                                             | P1       | `tests/dashboard/auth.spec.ts:7`                  |
| TC-022 | Dashboard         | a protected page sends a signed-out user to sign in                           | P2       | `tests/dashboard/auth.spec.ts:14`                 |
| TC-023 | Dashboard         | a paid order shows its lines and can be fulfilled @smoke                      | P1       | `tests/dashboard/orders.spec.ts:5`                |
| TC-024 | Dashboard         | finds a seeded product by search in tile view @smoke                          | P1       | `tests/dashboard/products.spec.ts:5`              |
| TC-025 | Dashboard         | a new product is found by search once Saleor has indexed it @slow             | P2       | `tests/dashboard/products.spec.ts:13`             |
| TC-026 | Dashboard         | renames a product and the storefront shows the new name                       | P2       | `tests/dashboard/products.spec.ts:21`             |
| TC-027 | Dashboard         | an empty name cannot be saved                                                 | P2       | `tests/dashboard/products.spec.ts:36`             |
| TC-028 | Dashboard         | deletes a product                                                             | P2       | `tests/dashboard/products.spec.ts:44`             |
| TC-029 | Journey           | shopper buys in the storefront, staff fulfils in the dashboard @smoke         | P1       | `tests/journeys/shopper-to-fulfilment.spec.ts:11` |
| TC-030 | Visual            | storefront product page                                                       | P2       | `tests/visual/pages.spec.ts:11`                   |
| TC-031 | Visual            | storefront empty bag                                                          | P2       | `tests/visual/pages.spec.ts:25`                   |
| TC-032 | Visual            | dashboard sign-in                                                             | P2       | `tests/visual/pages.spec.ts:32`                   |
| TC-033 | Accessibility     | storefront home                                                               | P2       | `tests/a11y/pages.spec.ts:8`                      |
| TC-034 | Accessibility     | storefront product page                                                       | P2       | `tests/a11y/pages.spec.ts:14`                     |
| TC-035 | Accessibility     | storefront bag                                                                | P2       | `tests/a11y/pages.spec.ts:20`                     |
| TC-036 | Accessibility     | dashboard sign-in                                                             | P2       | `tests/a11y/pages.spec.ts:26`                     |
| TC-037 | Accessibility     | dashboard product list                                                        | P2       | `tests/a11y/pages.spec.ts:35`                     |
| TC-038 | Cypress component | Button fires onClick, and not when disabled                                   | P2       | `cypress/component/ui.cy.tsx:9`                   |
| TC-039 | Cypress component | Button variants change the classes, not the semantics                         | P2       | `cypress/component/ui.cy.tsx:24`                  |
| TC-040 | Cypress component | Checkbox toggles and reports its state                                        | P2       | `cypress/component/ui.cy.tsx:38`                  |
| TC-041 | Cypress component | Badge renders its text                                                        | P2       | `cypress/component/ui.cy.tsx:50`                  |
| TC-042 | Cypress component | DiscountPercentLabel shows a rounded negative percent                         | P2       | `cypress/component/ui.cy.tsx:55`                  |
| TC-043 | Cypress component | Accordion opens and closes a section, with a native button for keyboard users | P2       | `cypress/component/ui.cy.tsx:60`                  |
| TC-044 | Cypress component | the mounted components pass an axe scan                                       | P2       | `cypress/component/ui.cy.tsx:77`                  |
| TC-045 | Cypress e2e       | opens the main sections from the sidebar                                      | P2       | `cypress/e2e/navigation.cy.ts:4`                  |
| TC-046 | Cypress e2e       | the products page has no new accessibility violations                         | P2       | `cypress/e2e/navigation.cy.ts:18`                 |
| TC-047 | Cypress e2e       | search in tile view shows the seeded "Apple Juice"                            | P2       | `cypress/e2e/products.cy.ts:6`                    |
| TC-048 | Cypress e2e       | a product page loads the same data the API returns                            | P2       | `cypress/e2e/products.cy.ts:14`                   |
| TC-049 | Cypress e2e       | shows a not-found state for an unknown product id                             | P2       | `cypress/e2e/products.cy.ts:25`                   |

49 cases. Setup steps (app token, admin session) are not cases.
