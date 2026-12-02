// ==============================================================
// Name:    ui/results
// Goal:    The test results every screen shows: runChecks on the stored
//          snapshot, minus the tests the user skipped. In a preview, the
//          sample report, with the temporary sample results while
//          runChecks returns none.
// Exports: computeResults, previewReport
// Depends: checks, measure, fixtures/sample-snapshot, fixtures/sample-results
// ==============================================================
import { runChecks } from '../checks';
import { measureText } from '../measure';
import type { StoredReport } from '../model/snapshot';
import type { TestResult } from '../model/types';
import { sampleSnapshot } from '../fixtures/sample-snapshot';
import { sampleResults } from '../fixtures/sample-results';

/** Every result of `report` in sidebar order, skipped tests removed. */
export function computeResults(report: StoredReport, preview: boolean): TestResult[] {
  let results = runChecks(report.snapshot, { measureText });
  if (preview && results.length === 0) results = sampleResults();
  const skipped = new Set(report.skipped ?? []);
  return results.filter((r) => !skipped.has(r.id));
}

/** The sample page as a stored report, for previews outside the extension. */
export function previewReport(): StoredReport {
  return { tabId: 0, snapshot: sampleSnapshot() };
}
