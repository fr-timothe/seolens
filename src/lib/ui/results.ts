// ==============================================================
// Name:    ui/results
// Goal:    The test results every screen shows: runChecks on the stored
//          snapshot, minus the tests the user skipped. In a preview, the
//          sample page stands in for the analysed one.
// Exports: computeResults, previewReport
// Depends: checks, measure, fixtures/sample-snapshot
// ==============================================================
import { runChecks } from '../checks';
import { measureText } from '../measure';
import type { StoredReport } from '../model/snapshot';
import type { TestResult } from '../model/types';
import { sampleSnapshot } from '../fixtures/sample-snapshot';

/** Every result of `report` in sidebar order, skipped tests removed. */
export function computeResults(report: StoredReport): TestResult[] {
  const skipped = new Set(report.skipped ?? []);
  return runChecks(report.snapshot, { measureText }).filter((r) => !skipped.has(r.id));
}

/** The sample page as a stored report, for previews outside the extension. */
export function previewReport(): StoredReport {
  return { tabId: 0, snapshot: sampleSnapshot() };
}
