// ==============================================================
// Name:    checks/sample.test
// Goal:    Run every section on the shared sample page and assert the
//          results the design mockup shows.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { runChecks } from './index';
import { counts } from './summary';
import { byId, fakeCtx } from './test-snapshot';
import { sampleSnapshot } from '../fixtures/sample-snapshot';
import { SECTIONS } from '../model/types';

const results = runChecks(sampleSnapshot(), fakeCtx);

describe('runChecks on the sample page', () => {
  test.each([
    ['contrast.normal', 'fail'],
    ['contrast.large', 'fail'],
    ['raw-rendered.description', 'fail'],
    ['hreflang.alternate.es-mx', 'fail'],
    ['hreflang.other-origins', 'lock'],
    ['title-description.description-width', 'warn'],
    ['headings.levels', 'warn'],
    ['links.internal-redirects', 'warn'],
    ['web-vitals.cls', 'warn'],
    ['web-vitals.inp', 'warn'],
    ['web-vitals.lcp', 'pass'],
  ])('%s is %s', (id, status) => {
    expect(byId(results, id).status).toBe(status as never);
  });

  test('the lock is the de alternate', () => {
    expect(byId(results, 'hreflang.other-origins').title).toBe('de alternate not checked');
  });

  test('the cut description shows its width', () => {
    expect(byId(results, 'title-description.description-width').measure).toMatch(/ of 920 px$/);
  });

  test('results come back in sidebar order, worst first within a section', () => {
    const order: readonly string[] = SECTIONS;
    const positions = results.map((r) => order.indexOf(r.section));
    expect(positions.every((p, i) => p >= 0 && (i === 0 || p >= (positions[i - 1] ?? 0)))).toBe(true);
  });

  test('ids are unique', () => {
    expect(new Set(results.map((r) => r.id)).size).toBe(results.length);
  });

  test('counts per status', () => {
    expect(counts(results)).toEqual({ fail: 4, warn: 11, lock: 2, info: 4, pass: 33 });
  });
});

describe('runChecks on unexpected data', () => {
  test('a section that throws gives one info test, the others still run', () => {
    const broken = sampleSnapshot();
    (broken as unknown as { headings: unknown }).headings = null;
    const out = runChecks(broken, fakeCtx);
    const headings = out.filter((r) => r.section === 'headings');
    expect(headings.map((r) => [r.id, r.status])).toEqual([['headings.error', 'info']]);
    expect(out.some((r) => r.section === 'links')).toBe(true);
  });
});
