// ==============================================================
// Name:    checks/sections/web-vitals
// Goal:    LCP, CLS, INP, FCP and TTFB measured on this visit, rated
//          with web.dev thresholds: good passes, needs improvement warns,
//          poor fails.
// Exports: webVitalsChecks
// Depends: model/snapshot, checks/helpers, checks/result, checks/format
// ==============================================================
import type { Status, TestResult } from '../../model/types';
import type { PageSnapshot } from '../../model/snapshot';
import { CWV_THRESHOLDS, rate, type Rating } from '../helpers';
import { makeTest, showOnPage } from '../result';
import { ms } from '../format';

const S = 'web-vitals';

const STATUS: Readonly<Record<Rating, Status>> = { good: 'pass', 'needs-improvement': 'warn', poor: 'fail' };

function actions(selectors: (string | null)[], caption: string): { actions?: TestResult['actions'] } {
  const action = showOnPage(selectors.filter((x): x is string => x !== null), caption);
  return action ? { actions: [action] } : {};
}

function lcpTest(s: PageSnapshot): TestResult {
  const lcp = s.perf.lcp;
  if (!lcp) {
    return s.perf.supported.lcp
      ? makeTest(S, 'lcp', 'info', 'LCP not measured yet', { found: 'The page has not painted a large element yet' })
      : makeTest(S, 'lcp', 'info', 'LCP is not available in this browser');
  }
  const status = STATUS[rate('lcp', lcp.value)];
  const measure = `LCP ${ms(lcp.value)}`;
  const found = lcp.selector ?? lcp.tag?.toLowerCase() ?? undefined;
  if (status === 'pass') return makeTest(S, 'lcp', 'pass', 'Largest element shows fast', { measure, found, mono: true });
  const image = lcp.tag === 'IMG' || lcp.url !== null;
  return makeTest(S, 'lcp', status, 'Largest element shows slowly', {
    measure,
    says: `The largest element took ${ms(lcp.value)} to show. Google counts LCP as good up to ${ms(CWV_THRESHOLDS.lcp[0])}.`,
    found,
    mono: true,
    fix: image
      ? 'Serve the image smaller, add fetchpriority="high" to it and never lazy-load it.'
      : 'Speed up the server response, and load the CSS and fonts this text needs earlier.',
    ...actions([lcp.selector], 'Largest element'),
  });
}

function clsTest(s: PageSnapshot): TestResult {
  const cls = s.perf.cls;
  if (!cls) {
    return s.perf.supported.cls
      ? makeTest(S, 'cls', 'info', 'CLS not measured yet', { found: 'No layout shift reported so far' })
      : makeTest(S, 'cls', 'info', 'CLS is not available in this browser', {
          found: 'Firefox has no Layout Instability API. Measure CLS in Chrome.',
        });
  }
  const status = STATUS[rate('cls', cls.value)];
  const measure = `CLS ${cls.value.toFixed(2)}`;
  if (status === 'pass') return makeTest(S, 'cls', 'pass', 'The layout is stable', { measure, found: `Under ${CWV_THRESHOLDS.cls[0]}` });
  const top = [...cls.sources].sort((a, b) => b.value - a.value)[0];
  const where = top?.selector ? ` The largest shift came from ${top.selector}, ${ms(top.time)} after the page started loading.` : '';
  return makeTest(S, 'cls', status, 'The layout shifts while loading', {
    measure,
    says: `Content moves under the reader's eyes.${where} Google counts CLS as good up to ${CWV_THRESHOLDS.cls[0]}.`,
    found: top?.selector ?? undefined,
    mono: true,
    fix: 'Reserve space for what loads late (images, ads, banners), or show it over the content.',
    ...actions(cls.sources.map((x) => x.selector), 'Elements that shifted'),
  });
}

function inpTest(s: PageSnapshot): TestResult {
  const inp = s.perf.inp;
  if (!inp) {
    return s.perf.supported.inp
      ? makeTest(S, 'inp', 'info', 'INP needs interactions', {
          found: 'Click, tap or type on the page in its tab, then measure again',
        })
      : makeTest(S, 'inp', 'info', 'INP is not available in this browser');
  }
  const status = STATUS[rate('inp', inp.value)];
  const measure = `INP ${ms(inp.value)}`;
  if (status === 'pass') {
    return makeTest(S, 'inp', 'pass', 'Interactions respond fast', { measure, found: `Under ${ms(CWV_THRESHOLDS.inp[0])}` });
  }
  const target = inp.selector ? ` on ${inp.selector}` : '';
  return makeTest(S, 'inp', status, 'An interaction is slow', {
    measure,
    says: `A ${inp.type}${target} took ${ms(inp.value)} to show a change. Google counts INP as good up to ${ms(CWV_THRESHOLDS.inp[0])}.`,
    found: inp.selector ?? undefined,
    mono: true,
    fix: "Split the long task behind this interaction, or defer the work that doesn't change the screen.",
    ...actions([inp.selector], 'Slow interaction target'),
  });
}

function simpleTest(
  s: PageSnapshot,
  metric: 'fcp' | 'ttfb',
): TestResult {
  const value = s.perf[metric];
  const label = metric.toUpperCase();
  if (value === null) return makeTest(S, metric, 'info', `${label} not measured`);
  const status = STATUS[rate(metric, value)];
  const measure = `${label} ${ms(value)}`;
  const good = ms(CWV_THRESHOLDS[metric][0]);
  const isFcp = metric === 'fcp';
  if (status === 'pass') {
    return makeTest(S, metric, 'pass', isFcp ? 'First content shows fast' : 'Server answers fast', { measure, found: `Under ${good}` });
  }
  return makeTest(S, metric, status, isFcp ? 'First content shows slowly' : 'Server answers slowly', {
    measure,
    says: isFcp
      ? `Visitors look at a blank page for ${ms(value)}. Good is up to ${good}.`
      : `The server took ${ms(value)} to send the first byte. Good is up to ${good}, and every other metric waits for it.`,
    fix: isFcp
      ? 'Cut render-blocking CSS and scripts, and speed up the server response.'
      : 'Cache the page on the server or a CDN, and look for slow database queries.',
  });
}

/** Core Web Vitals tests, measured on this visit. Never throws. */
export function webVitalsChecks(s: PageSnapshot): TestResult[] {
  return [lcpTest(s), clsTest(s), inpTest(s), simpleTest(s, 'fcp'), simpleTest(s, 'ttfb')];
}
