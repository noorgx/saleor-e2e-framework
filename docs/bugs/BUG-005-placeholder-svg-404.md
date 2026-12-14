# BUG-005: Products without media request /placeholder.svg, which is missing

- **Severity:** Minor (broken image, console errors)
- **Version:** storefront 61673d2

## Steps

1. Create a product without media (API `productCreate`, publish it).
2. Search for it in the storefront, or open a listing that shows it.

## Expected

A placeholder image renders.

## Actual

`GET /placeholder.svg` returns 404, twice per card.

## Evidence

Console guard in `src/fixtures/index.ts` (allowlisted with this reference).
