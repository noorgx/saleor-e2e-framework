/**
 * Flaky-test detection from Playwright JSON reports.
 *
 *   tsx scripts/flaky-report.ts <results.json> [more.json ...] [--threshold 0.05]
 *
 * Input: one or more reports (shards of one run, nightly burn-in with --repeat-each,
 * or reports downloaded from earlier CI runs). A test is flaky when the same code both
 * passed and failed: it passed on a retry, or some repeats failed and others passed.
 * Output: a markdown table (also appended to $GITHUB_STEP_SUMMARY), flaky-report.json,
 * and exit code 1 when a test that is not tagged @quarantine flakes above the threshold.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

type Result = { status: 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted'; retry: number; duration: number };
type JsonTest = { projectName: string; status: 'expected' | 'unexpected' | 'flaky' | 'skipped'; results: Result[] };
type Spec = { title: string; file: string; line: number; tags?: string[]; tests: JsonTest[] };
type Suite = { title: string; specs?: Spec[]; suites?: Suite[] };
type Report = { suites: Suite[] };

export type Row = {
  id: string;
  project: string;
  attempts: number;
  failures: number;
  flakyRuns: number;
  failedRuns: number;
  runs: number;
  flakeRate: number;
  quarantined: boolean;
};

const walk = function* (suites: Suite[], path: string[] = []): Generator<{ spec: Spec; path: string[] }> {
  for (const s of suites) {
    for (const spec of s.specs ?? []) yield { spec, path: [...path, s.title].filter(Boolean) };
    yield* walk(s.suites ?? [], [...path, s.title]);
  }
};

export const analyse = (reports: Report[]): Row[] => {
  const rows = new Map<string, Row>();
  for (const report of reports) {
    for (const { spec, path } of walk(report.suites)) {
      for (const t of spec.tests) {
        if (t.status === 'skipped') continue;
        const id = `${spec.file}:${spec.line} ${[...path.slice(1), spec.title].join(' > ')}`;
        const key = `${t.projectName}|${id}`;
        const row = rows.get(key) ?? {
          id,
          project: t.projectName,
          attempts: 0,
          failures: 0,
          flakyRuns: 0,
          failedRuns: 0,
          runs: 0,
          flakeRate: 0,
          quarantined: false,
        };
        row.runs += 1;
        row.attempts += t.results.length;
        row.failures += t.results.filter((r) => r.status !== 'passed' && r.status !== 'skipped').length;
        if (t.status === 'flaky') row.flakyRuns += 1;
        if (t.status === 'unexpected') row.failedRuns += 1;
        row.quarantined ||= (spec.tags ?? []).includes('@quarantine') || spec.title.includes('@quarantine');
        rows.set(key, row);
      }
    }
  }
  for (const r of rows.values()) {
    // Mixed outcomes across runs count as flaky too (burn-in: some repeats fail, some pass).
    const mixed = r.failedRuns > 0 && r.failedRuns < r.runs ? r.failedRuns : 0;
    r.flakeRate = (r.flakyRuns + mixed) / r.runs;
  }
  return [...rows.values()].sort((a, b) => b.flakeRate - a.flakeRate || b.failures - a.failures);
};

const main = () => {
  const args = process.argv.slice(2);
  const ti = args.indexOf('--threshold');
  const threshold = ti >= 0 ? Number(args[ti + 1]) : 0.05;
  const files = args.filter((a, i) => !a.startsWith('--') && (ti < 0 || i !== ti + 1));
  if (files.length === 0) {
    console.error('usage: tsx scripts/flaky-report.ts <results.json> [...] [--threshold 0.05]');
    process.exit(2);
  }
  const rows = analyse(files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as Report));
  const flaky = rows.filter((r) => r.flakeRate > 0);
  const offenders = flaky.filter((r) => r.flakeRate > threshold && !r.quarantined);

  const lines = [
    `### Flaky tests (${files.length} report${files.length > 1 ? 's' : ''}, ${rows.length} tests)`,
    '',
    flaky.length === 0 ? 'No flaky tests.' : '| Test | Project | Runs | Flaky | Failed | Rate | Quarantined |',
    ...(flaky.length ? ['|---|---|---|---|---|---|---|'] : []),
    ...flaky.map(
      (r) => `| ${r.id} | ${r.project} | ${r.runs} | ${r.flakyRuns} | ${r.failedRuns} | ${(r.flakeRate * 100).toFixed(0)}% | ${r.quarantined ? 'yes' : 'no'} |`,
    ),
    '',
    offenders.length ? `**${offenders.length} test(s) above ${(threshold * 100).toFixed(0)}%: fix or tag @quarantine.**` : '',
  ];
  const md = lines.join('\n');
  console.log(md);
  writeFileSync('flaky-report.json', JSON.stringify({ threshold, rows }, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);
  process.exit(offenders.length ? 1 : 0);
};

if (process.argv[1]?.endsWith('flaky-report.ts')) main();
