// ==============================================================
// Name:    checks/summary
// Goal:    Counts and rankings shared by the quick view, the Overview, the
//          Audit, the sidebar and the exports, so their numbers agree.
// Exports: StatusCounts, counts, problems, fixFirst, sectionStatus,
//          problemCount
// Depends: model/types
// ==============================================================
import { PAGE_QUALITY, SECTIONS, STATUS_ORDER } from '../model/types';
import type { SectionId, Status, TestResult } from '../model/types';

export type StatusCounts = Record<Status, number>;

/** How many tests have each status. */
export function counts(results: readonly TestResult[]): StatusCounts {
  const out: StatusCounts = { fail: 0, warn: 0, lock: 0, info: 0, pass: 0 };
  for (const r of results) out[r.status] += 1;
  return out;
}

/** Failed, then to improve, each in sidebar order. Tests not checked are not problems yet. */
export function problems(results: readonly TestResult[]): TestResult[] {
  const order = (r: TestResult): number => SECTIONS.indexOf(r.section);
  const by = (s: Status): TestResult[] =>
    results.filter((r) => r.status === s).sort((a, b) => order(a) - order(b));
  return [...by('fail'), ...by('warn')];
}

/** Failed and to improve tests of one section, or of every section. */
export function problemCount(results: readonly TestResult[], section?: SectionId): number {
  return results.filter(
    (r) => (r.status === 'fail' || r.status === 'warn') && (!section || r.section === section),
  ).length;
}

/**
 * What to fix first: failures before tips, search before page quality,
 * then at most one tip per section. Returns at most `k` results.
 */
export function fixFirst(results: readonly TestResult[], k: number): TestResult[] {
  const ranked = problems(results)
    .map((r, i) => ({ r, i }))
    .sort(
      (a, b) =>
        Number(a.r.status !== 'fail') - Number(b.r.status !== 'fail') ||
        Number(PAGE_QUALITY.has(a.r.section)) - Number(PAGE_QUALITY.has(b.r.section)) ||
        a.i - b.i,
    )
    .map(({ r }) => r);
  const out: TestResult[] = [];
  const seen = new Set<SectionId>();
  for (const r of ranked) {
    if (r.status === 'warn' && seen.has(r.section)) continue;
    out.push(r);
    seen.add(r.section);
  }
  return out.slice(0, k);
}

/** The worst status among a section's tests, or null when it has none. */
export function sectionStatus(results: readonly TestResult[], section: SectionId): Status | null {
  const found = new Set(results.filter((r) => r.section === section).map((r) => r.status));
  return STATUS_ORDER.find((s) => found.has(s)) ?? null;
}
