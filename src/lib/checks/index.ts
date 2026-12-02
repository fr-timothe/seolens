// ==============================================================
// Name:    checks/index
// Goal:    Run every test on a snapshot, in sidebar order.
// Exports: runChecks
// Depends: model/types, model/snapshot, checks/context
// ==============================================================
import type { TestResult } from '../model/types';
import type { PageSnapshot } from '../model/snapshot';
import type { CheckContext } from './context';

/**
 * Runs every test on `snapshot`. Pure: no browser API, no network.
 * Returns the results grouped by section in sidebar order, tests in a stable order.
 */
export function runChecks(snapshot: PageSnapshot, ctx: CheckContext): TestResult[] {
  // Placeholder until the section modules land.
  void snapshot;
  void ctx;
  return [];
}
