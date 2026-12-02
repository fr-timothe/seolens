// ==============================================================
// Name:    checks/sections/contrast
// Goal:    Text colour pairs below WCAG 2.2 AA (4.5:1, 3:1 for large
//          text), with a passing colour computed for each, and the pairs
//          that pass. Page quality, never a ranking factor.
// Exports: contrastChecks
// Depends: model/snapshot, checks/helpers, checks/contrast-fix,
//          checks/result, checks/format
// ==============================================================
import type { TestResult } from '../../model/types';
import type { ContrastPair, PageSnapshot } from '../../model/snapshot';
import { contrastRatio, contrastThreshold, formatRatio } from '../helpers';
import { passingColour } from '../contrast-fix';
import { makeTest, showOnPage } from '../result';
import { num, plural } from '../format';

const S = 'contrast';

const up = (hex: string): string => hex.toUpperCase();

function fixFor(pairs: ContrastPair[], threshold: number): string {
  const lines = pairs.map((p) => {
    const colour = passingColour(p.fg, p.bg, threshold);
    if (!colour) return `${up(p.fg)} on ${up(p.bg)}: no text colour reaches ${threshold}:1, change the background.`;
    return `Use ${colour} instead of ${up(p.fg)}: ${formatRatio(contrastRatio(colour, p.bg))} on ${up(p.bg)}.`;
  });
  return lines.join(' ');
}

function failTest(pairs: ContrastPair[], large: boolean): TestResult {
  const threshold = contrastThreshold(large);
  const elements = pairs.reduce((n, p) => n + p.count, 0);
  const action = showOnPage(
    pairs.flatMap((p) => p.selectors),
    `${large ? 'Large text' : 'Text'} below ${threshold}:1`,
  );
  return makeTest(S, large ? 'large' : 'normal', 'fail', large ? 'Large text contrast is too low' : 'Text contrast is too low', {
    measure: plural(pairs.length, 'colour pair'),
    says: `${plural(elements, 'element')} ${elements === 1 ? 'uses' : 'use'} colours below ${threshold}:1, the WCAG AA minimum for ${large ? 'large' : 'normal'} text. Many people struggle to read them, in sunlight even more.`,
    found: pairs.map((p) => `${up(p.fg)} on ${up(p.bg)}: ${formatRatio(contrastRatio(p.fg, p.bg))} (${p.sample})`).join('\n'),
    mono: true,
    fix: fixFor(pairs, threshold),
    ...(action ? { actions: [action] } : {}),
  });
}

/** Contrast tests over the measured colour pairs. Never throws. */
export function contrastChecks(s: PageSnapshot): TestResult[] {
  const { pairs, skipped } = s.contrast;
  const out: TestResult[] = [];
  if (pairs.length === 0) {
    out.push(makeTest(S, 'none', 'info', 'No text measured', { found: 'The page has no visible text SEOLens could read' }));
  } else {
    const failing = pairs.filter((p) => contrastRatio(p.fg, p.bg) < contrastThreshold(p.large));
    const normal = failing.filter((p) => !p.large);
    const large = failing.filter((p) => p.large);
    if (normal.length > 0) out.push(failTest(normal, false));
    if (large.length > 0) out.push(failTest(large, true));
    const passing = pairs.length - failing.length;
    if (passing > 0) {
      out.push(
        makeTest(S, 'passing', 'pass', failing.length > 0 ? 'Other colour pairs pass' : 'All text reaches AA', {
          measure: plural(passing, 'pair'),
          found: failing.length > 0 ? 'All other text reaches AA' : `${num(s.contrast.checked)} text elements measured`,
        }),
      );
    }
  }
  if (skipped > 0) {
    out.push(
      makeTest(S, 'skipped', 'info', `${plural(skipped, 'element')} not measured`, {
        found: 'Text over an image or a gradient: check it by eye',
      }),
    );
  }
  return out;
}
