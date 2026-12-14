# BUG-004: Embedded beat dies for good when the worker starts before migrations

- **Severity:** Major (search index silently stops; new products never searchable)
- **Version:** ghcr.io/saleor/saleor:3.23.54, `celery ... worker -B` (as in saleor-platform's compose)

## Steps

1. Fresh database. Start the worker with `-B` before running `migrate`.
2. Run migrations; create a product; search for it via `products(search:)`.

## Expected

Beat retries or exits the container, so the problem is visible; product indexed within about a minute.

## Actual

- Worker log: `Process Beat: ... UndefinedTable: relation "checkout_checkout" does not exist`.
- The beat child process is gone; the worker keeps running one-off tasks, so the container looks healthy.
- `search_index_dirty` stays true; the product is never found.

## Workaround in this repo

One-shot `migrate` service that `api`, `worker` and `beat` wait for, and `beat` as its own service (ADR 2).
