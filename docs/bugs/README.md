# Bug reports

Found while building the suite against Saleor 3.23.54, dashboard 3.23.47, storefront 61673d2. Written for the upstream tracker; not filed (showcase project).

| ID                                                 | Title                                                                | Severity | Area                  |
| -------------------------------------------------- | -------------------------------------------------------------------- | -------- | --------------------- |
| [BUG-001](BUG-001-storefront-stream-stays-open.md) | Storefront responses stay open after the page has rendered           | Major    | Storefront            |
| [BUG-002](BUG-002-unknown-product-200.md)          | Unknown product returns HTTP 200 with conflicting robots tags        | Major    | Storefront, SEO       |
| [BUG-003](BUG-003-not-found-prefetch-404.md)       | Not-found page prefetches /products without locale and channel       | Minor    | Storefront            |
| [BUG-004](BUG-004-embedded-beat-dies.md)           | Embedded beat dies for good when the worker starts before migrations | Major    | API, worker           |
| [BUG-005](BUG-005-placeholder-svg-404.md)          | Products without media request /placeholder.svg, which is missing    | Minor    | Storefront            |
| [BUG-006](BUG-006-accessibility.md)                | Accessibility: 3 axe rules on the storefront, 8 on the dashboard     | Major    | Storefront, dashboard |
