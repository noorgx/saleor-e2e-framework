import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import { expect } from '@playwright/test';

export type KnownIssue = { id: string; target?: string; reason: string };

/**
 * Runs axe (WCAG 2.1 A/AA) and fails on any violation not in the reviewed baseline.
 * The full result is attached to the report; known issues stay visible but do not
 * block, so a new violation is the only thing that turns the build red.
 */
export const expectNoNewA11yViolations = async (page: Page, testInfo: TestInfo, known: KnownIssue[] = [], include?: string) => {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  await testInfo.attach('axe-results.json', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });

  const isKnown = (id: string, target: string) => known.some((k) => k.id === id && (!k.target || target.includes(k.target)));
  const fresh = results.violations.flatMap((v) =>
    v.nodes.filter((n) => !isKnown(v.id, n.target.join(' '))).map((n) => `${v.id} (${v.impact}): ${n.target.join(' ')} - ${v.help}`),
  );
  expect(fresh, 'new accessibility violations').toEqual([]);
};
