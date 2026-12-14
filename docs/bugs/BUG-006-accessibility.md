# BUG-006: Accessibility: 3 axe rules on the storefront, 8 on the dashboard

- **Severity:** Major (WCAG 2.1 AA failures, some critical)
- **Version:** storefront 61673d2, dashboard 3.23.47; axe-core 4.14.1, tags wcag2a, wcag2aa, wcag21a, wcag21aa

## Storefront (home, PDP)

| Rule               | Impact  | Where                                      |
| ------------------ | ------- | ------------------------------------------ |
| color-contrast     | serious | footer copyright and legal links           |
| link-in-text-block | serious | footer "Saleor" links differ by color only |
| nested-interactive | serious | mega-menu triggers: link inside button     |

## Dashboard (sign-in, product list)

| Rule                  | Impact   | Where                                 |
| --------------------- | -------- | ------------------------------------- |
| button-name           | critical | icon-only buttons (columns, filters)  |
| aria-allowed-attr     | critical | `aria-haspopup` on a div              |
| html-has-lang         | serious  | `<html>` without `lang`               |
| color-contrast        | serious  | sign-in helper text, muted table text |
| list, listitem        | serious  | sidebar list markup                   |
| meta-viewport         | moderate | zoom disabled                         |
| aria-progressbar-name | serious  | loading bar without a name            |

## Evidence

`tests/a11y/pages.spec.ts` attaches full axe JSON per view; baseline with reasons in `tests/a11y/known-issues.ts`.
