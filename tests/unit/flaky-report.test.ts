import { expect, test } from '@playwright/test';
import { analyse } from '../../scripts/flaky-report';

const report = (status: 'expected' | 'unexpected' | 'flaky', results: ('passed' | 'failed')[], title = 'adds to bag', tags: string[] = []) => ({
  suites: [
    {
      title: 'cart.spec.ts',
      specs: [],
      suites: [
        {
          title: 'cart',
          specs: [
            {
              title,
              file: 'cart.spec.ts',
              line: 3,
              tags,
              tests: [{ projectName: 'storefront', status, results: results.map((s, retry) => ({ status: s, retry, duration: 10 })) }],
            },
          ],
        },
      ],
    },
  ],
});

test.describe('flaky report', () => {
  test('a pass on retry counts as flaky', () => {
    const [row] = analyse([report('flaky', ['failed', 'passed'])]);
    expect(row).toMatchObject({ runs: 1, flakyRuns: 1, failures: 1, flakeRate: 1 });
  });

  test('burn-in with mixed outcomes counts the failing repeats', () => {
    const rows = analyse([report('expected', ['passed']), report('unexpected', ['failed']), report('expected', ['passed']), report('expected', ['passed'])]);
    expect(rows[0]).toMatchObject({ runs: 4, failedRuns: 1, flakeRate: 0.25 });
  });

  test('a test that always fails is broken, not flaky', () => {
    const rows = analyse([report('unexpected', ['failed']), report('unexpected', ['failed'])]);
    expect(rows[0]?.flakeRate).toBe(0);
  });

  test('quarantine tags are recognised', () => {
    const [row] = analyse([report('flaky', ['failed', 'passed'], 'slow search @quarantine')]);
    expect(row?.quarantined).toBe(true);
  });
});
