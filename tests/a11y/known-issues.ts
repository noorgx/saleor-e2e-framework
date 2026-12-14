import type { KnownIssue } from '../../src/support/a11y';

/**
 * Reviewed axe findings in the system under test (upstream Saleor, not this repo).
 * First scan 2026-12-14: storefront 61673d2, dashboard 3.23.47. Matched by rule id,
 * since targets carry generated ids (radix, vanilla-extract) that change per build.
 * Each entry stays until fixed upstream; any other rule fails the build.
 */
export const KNOWN_STOREFRONT: KnownIssue[] = [
  { id: 'color-contrast', reason: 'footer copyright and legal links: muted text on dark background' },
  { id: 'link-in-text-block', reason: 'footer "Saleor" links differ by color only' },
  { id: 'nested-interactive', reason: 'mega-menu triggers wrap a link inside a button (radix NavigationMenu)' },
];

export const KNOWN_DASHBOARD: KnownIssue[] = [
  { id: 'html-has-lang', reason: '<html> has no lang attribute' },
  { id: 'meta-viewport', reason: 'viewport meta disables zoom (user-scalable=no)' },
  { id: 'color-contrast', reason: 'sign-in helper text and links; muted table text' },
  { id: 'button-name', reason: 'icon-only buttons (column picker, filters) without accessible names' },
  { id: 'aria-allowed-attr', reason: 'aria-haspopup on a div' },
  { id: 'list', reason: 'sidebar lists contain non-li children' },
  { id: 'listitem', reason: 'sidebar li elements outside ul/ol' },
  { id: 'aria-progressbar-name', reason: 'loading progress bar has no accessible name' },
];

export const KNOWN_DASHBOARD_IDS = KNOWN_DASHBOARD.map((k) => k.id);
