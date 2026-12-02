// ==============================================================
// Name:    checks/sections/headings
// Goal:    The page outline: one H1, no skipped levels, no empty
//          headings, with "Show on page" for each problem.
// Exports: headingsChecks
// Depends: model/snapshot, checks/result, checks/format
// ==============================================================
import type { TestResult } from '../../model/types';
import type { HeadingFact, PageSnapshot } from '../../model/snapshot';
import { makeTest, showOnPage } from '../result';
import { num, plural, quoted } from '../format';

const S = 'headings';

function withAction(selectors: string[], caption: string): { actions?: TestResult['actions'] } {
  const action = showOnPage(selectors, caption);
  return action ? { actions: [action] } : {};
}

function h1Test(headings: HeadingFact[]): TestResult {
  const h1 = headings.filter((h) => h.level === 1);
  if (h1.length === 0) {
    return makeTest(S, 'h1', 'fail', 'No H1', {
      measure: 'Missing',
      says: 'The H1 tells readers, screen readers and search engines what the page is about.',
      fix: 'Add one H1 with the main topic of the page.',
    });
  }
  if (h1.length > 1) {
    return makeTest(S, 'h1', 'warn', 'Several H1 headings', {
      measure: `${num(h1.length)} H1`,
      says: 'Several top-level headings make the main topic of the page less clear.',
      found: h1.map((h) => h.text || '(empty)').join('\n'),
      fix: 'Keep one H1 for the topic of the page and make the others H2.',
      ...withAction(h1.map((h) => h.selector), 'H1 headings'),
    });
  }
  return makeTest(S, 'h1', 'pass', 'One H1', { found: h1[0]?.text ?? '' });
}

function skipsTest(headings: HeadingFact[]): TestResult {
  const skips: { from: HeadingFact; to: HeadingFact }[] = [];
  headings.forEach((h, i) => {
    const prev = headings[i - 1];
    if (prev && h.level > prev.level + 1) skips.push({ from: prev, to: h });
  });
  if (skips.length === 0) {
    return makeTest(S, 'levels', 'pass', 'Heading levels follow in order', { found: 'No level is skipped' });
  }
  const action = withAction(skips.map((x) => x.to.selector), 'Headings after a skipped level');
  const first = skips[0];
  if (skips.length === 1 && first) {
    const name = quoted(first.to.text || '(empty)');
    return makeTest(S, 'levels', 'warn', 'A heading level is skipped', {
      measure: `H${first.from.level}, then H${first.to.level}`,
      says: `${name} is an H${first.to.level} right after an H${first.from.level}. Screen reader users move around the page with this outline.`,
      fix: `Make ${name} an H${first.from.level + 1}.`,
      ...action,
    });
  }
  return makeTest(S, 'levels', 'warn', `${skips.length} heading levels are skipped`, {
    measure: plural(skips.length, 'skip'),
    says: 'Screen reader users move around the page with this outline, and gaps make it harder to follow.',
    found: skips.map((x) => `H${x.from.level} → H${x.to.level}: ${x.to.text || '(empty)'}`).join('\n'),
    fix: 'Use each level in turn: an H4 only under an H3, an H3 only under an H2.',
    ...action,
  });
}

function emptyTest(headings: HeadingFact[]): TestResult {
  const empty = headings.filter((h) => h.text.trim() === '');
  if (empty.length === 0) {
    return makeTest(S, 'empty', 'pass', 'No empty headings', {
      found: `${plural(headings.length, 'heading')}, all with text`,
    });
  }
  return makeTest(S, 'empty', 'warn', empty.length === 1 ? 'A heading is empty' : `${empty.length} headings are empty`, {
    measure: `${num(empty.length)} of ${num(headings.length)}`,
    says: 'Screen readers announce an empty heading, and it adds nothing to the outline.',
    found: empty.map((h) => `H${h.level}: ${h.selector}`).join('\n'),
    mono: true,
    fix: 'Give each one text, or use a styled paragraph instead of a heading.',
    ...withAction(empty.map((h) => h.selector), 'Empty headings'),
  });
}

/** Heading tests; only the H1 test when the page has no heading. Never throws. */
export function headingsChecks(s: PageSnapshot): TestResult[] {
  if (s.headings.length === 0) return [h1Test(s.headings)];
  return [h1Test(s.headings), skipsTest(s.headings), emptyTest(s.headings)];
}
