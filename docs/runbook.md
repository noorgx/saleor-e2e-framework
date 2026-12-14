# Runbook

## Start the system under test

```bash
npm ci
npm run sut:up          # docker compose: migrate, api, worker, beat, dashboard, db, cache, mailpit
npm run sut:seed        # populatedb (29 products) + admin@example.com / admin (test-only)
npm run sut:storefront  # clone storefront at the pinned commit, build once, start on :3000
```

- API http://localhost:8000/graphql/, dashboard http://localhost:9000/dashboard/, storefront http://localhost:3000/en/default-channel, Mailpit http://localhost:8025
- Rebuild the storefront: `REBUILD=1 npm run sut:storefront`. Another commit: `STOREFRONT_REF=<sha>`.

## Run tests

| What                     | Command                                                                          |
| ------------------------ | -------------------------------------------------------------------------------- |
| Smoke gate               | `npx playwright test --grep @smoke`                                              |
| One suite                | `npm run test:storefront`, `test:dashboard`, `test:a11y`                         |
| Everything blocking      | `npm test`                                                                       |
| Quarantined only         | `INCLUDE_QUARANTINE=1 npx playwright test --grep @quarantine`                    |
| Burn-in (5x, no retries) | `npm run test:burn-in`, then `npm run report:flaky -- test-results/results.json` |
| Cypress                  | `npm run cy:component`, `npm run cy:run`                                         |
| Allure                   | `npm run report:allure` (Java 17+)                                               |

## Common failures

| Symptom                                                    | Cause                                           | Fix                                                                                                                                |
| ---------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `Logging has been suspended ... too many logging attempts` | Saleor rate-limits staff logins per IP          | Wait the time it names. Tests use one app token (`.auth/app-token.txt`) and one UI login per run; do not log in per test           |
| New products never appear in search                        | `beat` not running or started before migrations | `docker compose -f docker/compose.yml logs beat` should show `update-products-search-vectors` sends; `docker compose restart beat` |
| Storefront `goto` times out                                | streamed response kept open (Finding 1)         | Use the page objects' `open()`, which waits for `commit`                                                                           |
| Visual test fails locally on Windows/macOS                 | baselines are Linux renders                     | Run `scripts/update-baselines.sh` (Docker, host networking) or rely on CI                                                          |
| a11y test fails                                            | a new axe rule fired                            | Fix it, or add it to `tests/a11y/known-issues.ts` with a reason after review                                                       |
| `unexpected browser console errors`                        | page logged an error                            | Fix, or allowlist in `src/fixtures/index.ts` with the reason                                                                       |

## Quarantine a flaky test

1. The report job names it with its flake rate.
2. Add `{ tag: '@quarantine' }` and a comment with the cause.
3. It leaves blocking jobs and keeps running in the quarantine job.
4. When fixed, remove the tag; nightly burn-in must stay green.

## Reset

`docker compose -f docker/compose.yml down -v` drops all data; then `sut:up` and `sut:seed` again, and delete `.auth/`.
