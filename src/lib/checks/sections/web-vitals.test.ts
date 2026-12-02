// ==============================================================
// Name:    checks/sections/web-vitals.test
// Goal:    Ratings to statuses, and the info tests for metrics a browser
//          cannot measure or that need interactions.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { webVitalsChecks } from './web-vitals';
import { blankSnapshot, byId, ids } from '../test-snapshot';

describe('webVitalsChecks', () => {
  test('good values pass', () => {
    expect(ids(webVitalsChecks(blankSnapshot())).every((x) => x.endsWith(':pass'))).toBe(true);
  });

  test('needs improvement warns, poor fails, with show-on-page', () => {
    const s = blankSnapshot();
    s.perf.lcp = { value: 5000, selector: 'img.hero', tag: 'IMG', url: 'https://site.example/h.jpg' };
    s.perf.cls = { value: 0.18, sources: [{ selector: 'div.ad', value: 0.15, time: 1800 }] };
    s.perf.ttfb = 1000;
    const r = webVitalsChecks(s);
    expect(byId(r, 'web-vitals.lcp')).toMatchObject({ status: 'fail', measure: 'LCP 5.0 s' });
    expect(byId(r, 'web-vitals.cls')).toMatchObject({ status: 'warn', measure: 'CLS 0.18', found: 'div.ad' });
    expect(byId(r, 'web-vitals.cls').actions?.[0]?.kind).toBe('show-on-page');
    expect(byId(r, 'web-vitals.ttfb').status).toBe('warn');
  });

  test('CLS in Firefox and INP without interactions are information', () => {
    const s = blankSnapshot();
    s.perf.cls = null;
    s.perf.supported.cls = false;
    s.perf.inp = null;
    const r = webVitalsChecks(s);
    expect(byId(r, 'web-vitals.cls')).toMatchObject({ status: 'info', title: 'CLS is not available in this browser' });
    expect(byId(r, 'web-vitals.inp')).toMatchObject({ status: 'info', title: 'INP needs interactions' });
  });
});
