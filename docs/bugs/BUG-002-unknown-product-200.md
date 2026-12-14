# BUG-002: Unknown product returns HTTP 200 with conflicting robots tags

- **Severity:** Major (soft 404 for crawlers and uptime checks)
- **Version:** storefront 61673d2

## Steps

1. `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/en/default-channel/products/does-not-exist`
2. View source of the same page; search for `name="robots"`.

## Expected

Status 404; one robots tag, `noindex`.

## Actual

- Status **200** (the stream starts before the not-found boundary renders).
- Three robots tags: `noindex`, `noindex`, `index, follow`.

## Evidence

`tests/storefront/browse.spec.ts`, "an unknown product slug shows the not-found page, marked noindex".
