// ==============================================================
// Name:    checks/sections/raw-rendered.test
// Goal:    Head tags, text, links and JSON-LD added by JavaScript, and
//          the single info test when the raw HTML is missing.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { rawRenderedChecks } from './raw-rendered';
import { blankSnapshot, byId } from '../test-snapshot';

describe('rawRenderedChecks', () => {
  test('a fetch sent to another page (a login page) is not compared', () => {
    const s = blankSnapshot();
    s.raw.redirected = true;
    s.raw.finalUrl = new URL('/login?next=%2F', s.url).href;
    const results = rawRenderedChecks(s);
    expect(results.map((r) => [r.id, r.status])).toEqual([['raw-rendered.unavailable', 'info']]);
  });

  test('a redirect that only adds a trailing slash is still compared', () => {
    const s = blankSnapshot();
    s.raw.redirected = true;
    s.raw.finalUrl = s.url.endsWith('/') ? s.url : `${s.url}/`;
    expect(rawRenderedChecks(s).length).toBeGreaterThan(1);
  });

  test('identical documents pass', () => {
    const results = rawRenderedChecks(blankSnapshot());
    expect(results.every((r) => r.status === 'pass' || r.status === 'info')).toBe(true);
    expect(byId(results, 'raw-rendered.title').status).toBe('pass');
    expect(byId(results, 'raw-rendered.robots').status).toBe('info');
  });

  test('a head tag only after JavaScript fails, the H1 only warns', () => {
    const s = blankSnapshot();
    if (!s.raw.facts) throw new Error('fixture');
    s.raw.facts.titles = [];
    s.raw.facts.h1 = [];
    const results = rawRenderedChecks(s);
    expect(byId(results, 'raw-rendered.title')).toMatchObject({ status: 'fail', title: 'Title only after JavaScript' });
    expect(byId(results, 'raw-rendered.h1').status).toBe('warn');
  });

  test('noindex in the raw HTML only fails', () => {
    const s = blankSnapshot();
    if (!s.raw.facts) throw new Error('fixture');
    s.raw.facts.robotsMeta = [{ name: 'robots', content: 'noindex' }];
    s.rendered.robotsMeta = [{ name: 'robots', content: 'index' }];
    expect(byId(rawRenderedChecks(s), 'raw-rendered.robots')).toMatchObject({ status: 'fail', title: 'Raw HTML says noindex' });
  });

  test('a changed canonical warns', () => {
    const s = blankSnapshot();
    if (!s.raw.facts) throw new Error('fixture');
    s.raw.facts.canonicals = ['https://site.example/old'];
    expect(byId(rawRenderedChecks(s), 'raw-rendered.canonical').title).toBe('Canonical changes after JavaScript');
  });

  test('text, links and JSON-LD added by JavaScript warn', () => {
    const s = blankSnapshot();
    if (!s.raw.facts) throw new Error('fixture');
    s.raw.facts.wordCount = 100;
    s.links[0] = { ...s.links[0]!, inRaw: false };
    s.jsonLd = [{ source: '{}', data: { '@type': 'Product' }, error: null, inRaw: false }];
    const results = rawRenderedChecks(s);
    expect(byId(results, 'raw-rendered.main-text')).toMatchObject({ status: 'warn', measure: '100 vs 500 words' });
    expect(byId(results, 'raw-rendered.internal-links')).toMatchObject({ status: 'warn', measure: '0 vs 1 link' });
    expect(byId(results, 'raw-rendered.json-ld').title).toBe('Product JSON-LD added by JavaScript');
  });

  test('without raw HTML, one info test says why', () => {
    const s = blankSnapshot();
    s.raw = { ...s.raw, ok: false, status: 0, facts: null, error: 'Failed to fetch' };
    const results = rawRenderedChecks(s);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: 'raw-rendered.unavailable', status: 'info', found: 'Failed to fetch' });
  });
});
