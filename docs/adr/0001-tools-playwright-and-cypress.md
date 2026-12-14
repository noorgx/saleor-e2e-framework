# 1. Playwright for most suites, Cypress for dashboard e2e and components

Date: 2026-12-14. Status: accepted.

## Context

The brief asks for both tools. Running every test in both would double upkeep for no gain.

## Decision

- **Playwright 1.66 (TypeScript)**: storefront, dashboard, cross-app journeys, visual, accessibility. Projects split them; sharding and blob reports scale CI.
- **Cypress 16.5**: dashboard e2e (`cy.session`, `cy.intercept`, custom commands), and component tests that mount the storefront's own React components from the pinned checkout (Vite dev server, `@/` alias to `.sut/storefront/src`).
- One reporting layer: Allure takes results from both.

## Consequences

- Cypress 16 removed `Cypress.env()`: public values go in `expose`, the password in `env` read with `cy.env()`, the staff token comes from a `cy.task` that logs in once per run in the config process.
- `cypress-axe` does not support Cypress 16 (peer range). A 20-line `checkA11y` command injects `axe-core/axe.min.js` instead.
- Component tests depend on the storefront checkout; a storefront bump can break them. That is intended: it is the storefront's own code under test.
