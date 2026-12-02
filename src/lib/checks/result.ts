// ==============================================================
// Name:    checks/result
// Goal:    Build TestResult objects and their common actions, so every
//          section writes ids and buttons the same way.
// Exports: TestDetails, makeTest, showOnPage, skipAction
// Depends: model/types
// ==============================================================
import type { SectionId, Status, TestAction, TestResult } from '../model/types';

export type TestDetails = Partial<Pick<TestResult, 'measure' | 'says' | 'found' | 'mono' | 'fix' | 'actions'>>;

/** A test of `section` with the stable id "<section>.<name>". Never fails. */
export function makeTest(
  section: SectionId,
  name: string,
  status: Status,
  title: string,
  details: TestDetails = {},
): TestResult {
  return { id: `${section}.${name}`, section, status, title, ...details };
}

/** "Show on page" for these selectors; null when there is nothing to outline. */
export function showOnPage(selectors: readonly string[], caption: string, label = 'Show on page'): TestAction | null {
  const unique = [...new Set(selectors.filter((s) => s.length > 0))];
  if (unique.length === 0) return null;
  return { kind: 'show-on-page', label, target: { kind: 'elements', selectors: unique, caption } };
}

/** The "Skip" button of a test not checked. */
export function skipAction(): TestAction {
  return { kind: 'skip', label: 'Skip' };
}
