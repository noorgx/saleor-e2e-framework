# 2. Saleor under test: pinned images, storefront built from a pinned commit

Date: 2026-12-14. Status: accepted.

## Decision

- `docker/compose.yml`: Saleor API 3.23.54, dashboard 3.23.47, PostgreSQL 15, Valkey 8.1, Mailpit. Based on saleor/saleor-platform, trimmed.
- One-shot `migrate` service; `api`, `worker` and `beat` wait for it (`service_completed_successfully`).
- `beat` runs as its own service with Saleor's `DatabaseScheduler`, not `worker -B`.
- Sample data from Saleor's `populatedb` (29 products, 2 channels). Tests create their own products through the API and delete them after.
- Storefront: official saleor/storefront at commit 61673d2, built with pnpm 10.28.1, run with `next start`. CI caches `.next` and the pnpm store per commit.

## Why

- The first stack started the worker before migrations. Its embedded beat crashed on a missing table and never came back, while the worker kept running one-off tasks. Result: products never got indexed for search. Nothing failed loudly. Finding 4 in the README.
- Pinned versions make a red build mean a code change, not an upstream release.
