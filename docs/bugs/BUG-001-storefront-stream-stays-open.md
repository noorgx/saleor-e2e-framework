# BUG-001: Storefront responses stay open after the page has rendered

- **Severity:** Major (monitoring, crawlers and tests that wait for `load` time out)
- **Version:** storefront 61673d2, `next start`, Saleor 3.23.54 on localhost

## Steps

1. `curl -s -o /dev/null -w "%{time_total}\n" --max-time 300 http://localhost:3000/en/default-channel/search?query=juice`
2. Open the same URL in Chromium with DevTools; watch the document request.

## Expected

The response ends once the page has streamed (a few seconds).

## Actual

- Home and PDP: the response stays open 60 to 90 s after all content rendered.
- Search: body not finished after 300 s (`UND_ERR_BODY_TIMEOUT` in Node fetch).
- Static routes answer in milliseconds. No outbound request from the storefront process was pending.

## Evidence

Playwright `waitUntil: 'load'` and `'domcontentloaded'` time out; `'commit'` plus element waits pass (ADR 4).
