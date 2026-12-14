# 5. Flaky tests: measured from results, gated, quarantined by tag

Date: 2026-12-14. Status: accepted.

## Decision

- CI retries a failed test up to 2 times. A pass on retry is marked flaky in the report, never hidden.
- `scripts/flaky-report.ts` reads Playwright JSON (merged shards, burn-in, or saved runs). Flaky = passed on retry, or mixed outcomes across repeats. Always failing = broken, not flaky.
- Gate: a test not tagged `@quarantine` with a flake rate over 5% fails the report job. The table goes to the job summary.
- `@quarantine` tests are skipped in blocking jobs (`grepInvert`), and run 3 times in a non-blocking job so the rate stays measured.
- Nightly burn-in: stable suites 5 times with no retries, threshold 0.

## First uses

- **Quarantine, then fixed.** The two "new product is found by search" tests reloaded a search until the product showed up. Saleor indexes in a periodic beat job (40 s to about 2 min), and they failed 6 of 6 runs in the quarantine job. Cause: each test searched once before indexing, and later reloads of the same query kept the empty result. Fix: wait until the API's own search finds the product (`waitUntilSearchable`), then search once in the UI. Tag removed.
- **Burn-in caught a race.** 5 repeats, no retries: 2 checkout tests failed 1 of 5 each, stuck on the contact step. Choosing the country re-renders the address form and cleared fields typed during the re-render. `fillAddress` now waits for the US fields and confirms each value.
- **CI gate caught a worker race.** First CI run: a smoke test failed once with "Product type with this Slug already exists", passed on retry, and the flaky report failed the build. On a fresh database two workers both created the shared "E2E simple" product type. Fix: one lookup per process, and a second lookup when the create loses the race. Reproduced first (3 of 4 parallel creates failed), 8 of 8 after.
- **CI gate caught a hydration race.** The empty-bag visual test failed once: the bag never opened. The click landed before React hydrated the cart button (navigation waits only for the first byte, ADR 4). `CartDrawer.open()` now retries the click until the dialog shows, and every test opens the bag through it.
