# 6. Visual and accessibility baselines

Date: 2026-12-14. Status: accepted.

## Visual

- Baselines are Linux renders made in the official Playwright image (`scripts/update-baselines.sh`, host networking), so fonts match CI. Windows and macOS renders would differ by a few pixels and fail.
- Seeded pages only (Mighty Mug PDP, empty bag, dashboard sign-in); the announcement bar is masked; tolerance 1% of pixels.

## Accessibility

- axe-core with WCAG 2.0/2.1 A and AA tags, on 3 storefront and 2 dashboard views, plus mounted components in Cypress.
- First scan found 3 rules on the storefront and 8 on the dashboard (README, Finding 5). They are upstream issues, so they sit in a reviewed baseline (`tests/a11y/known-issues.ts`) with a reason each; any other rule fails the build.
- Matched by rule id, since targets carry generated class and radix ids that change per build.
