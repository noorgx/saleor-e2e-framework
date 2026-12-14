# 4. Storefront navigation waits for the first byte, then for elements

Date: 2026-12-14. Status: accepted.

## Context

Self-hosted storefront pages stream with React Server Components. Some responses stay open 60 to 90 s, and the search page body did not finish within 300 s, though every visible element had rendered. Waiting for `load` or `domcontentloaded` timed out. Static routes answer in milliseconds.

## Decision

`page.goto(url, { waitUntil: 'commit' })`, then web-first assertions on the element the test needs. The storefront's own e2e suite does the same in places.

## Consequences

A test never waits on the open stream. Time spent on the root cause was capped; it is logged as Finding 1 for upstream.
