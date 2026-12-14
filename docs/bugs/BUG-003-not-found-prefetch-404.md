# BUG-003: Not-found page prefetches /products without locale and channel

- **Severity:** Minor (console error, wasted request)
- **Version:** storefront 61673d2

## Steps

1. Open http://localhost:3000/en/default-channel/products/does-not-exist
2. DevTools console and network.

## Expected

Links and prefetches on the not-found page keep the `/en/default-channel` prefix.

## Actual

`GET /products?_rsc=...` returns 404; console: "Failed to load resource: the server responded with a status of 404".

## Evidence

The suite's console guard caught it; the test is tagged `@allow-console-errors` with this reference.
