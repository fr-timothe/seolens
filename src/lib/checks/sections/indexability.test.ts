// ==============================================================
// Name:    checks/sections/indexability.test
// Goal:    Status, robots meta, X-Robots-Tag, canonical, robots.txt and
//          lang on small hand-built snapshots.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { indexabilityChecks } from './indexability';
import { blankSnapshot, byId, ids, textFile } from '../test-snapshot';

describe('indexabilityChecks', () => {
  test('a clean page passes every test', () => {
    expect(ids(indexabilityChecks(blankSnapshot()))).toEqual([
      'indexability.status:pass',
      'indexability.robots-meta:pass',
      'indexability.x-robots-tag:pass',
      'indexability.canonical:pass',
      'indexability.robots-txt:pass',
      'indexability.lang:pass',
    ]);
  });

  test('uses the navigation status, then the raw status', () => {
    const s = blankSnapshot();
    s.perf.navigationStatus = 404;
    expect(byId(indexabilityChecks(s), 'indexability.status')).toMatchObject({ status: 'fail', measure: 'HTTP 404' });
    s.perf.navigationStatus = null;
    s.raw.status = 503;
    expect(byId(indexabilityChecks(s), 'indexability.status').title).toBe('Returns HTTP 503');
  });

  test('robots meta: noindex for googlebot fails, nofollow warns, bingbot is ignored', () => {
    const s = blankSnapshot();
    s.rendered.robotsMeta = [{ name: 'googlebot', content: 'NoIndex' }];
    expect(byId(indexabilityChecks(s), 'indexability.robots-meta').status).toBe('fail');
    s.rendered.robotsMeta = [{ name: 'robots', content: 'index, nofollow' }];
    expect(byId(indexabilityChecks(s), 'indexability.robots-meta').status).toBe('warn');
    s.rendered.robotsMeta = [{ name: 'bingbot', content: 'noindex' }];
    expect(byId(indexabilityChecks(s), 'indexability.robots-meta').status).toBe('pass');
  });

  test('X-Robots-Tag: noindex for all or googlebot fails, for another bot passes', () => {
    const s = blankSnapshot();
    s.raw.xRobotsTag = 'noindex';
    expect(byId(indexabilityChecks(s), 'indexability.x-robots-tag').status).toBe('fail');
    s.raw.xRobotsTag = 'googlebot: nofollow, otherbot: noindex';
    expect(byId(indexabilityChecks(s), 'indexability.x-robots-tag').status).toBe('warn');
    s.raw.xRobotsTag = 'otherbot: noindex, max-snippet: 20';
    expect(byId(indexabilityChecks(s), 'indexability.x-robots-tag').status).toBe('pass');
  });

  test('canonical: missing warns, conflicting fails, elsewhere warns, query-less self passes', () => {
    const s = blankSnapshot();
    s.rendered.canonicals = [];
    expect(byId(indexabilityChecks(s), 'indexability.canonical').status).toBe('warn');
    s.rendered.canonicals = ['https://site.example/a', 'https://site.example/b'];
    expect(byId(indexabilityChecks(s), 'indexability.canonical').status).toBe('fail');
    s.rendered.canonicals = ['https://site.example/other'];
    expect(byId(indexabilityChecks(s), 'indexability.canonical').title).toBe('Canonical points to another URL');
    s.url = 'https://site.example/page?utm_source=x#top';
    s.rendered.canonicals = ['https://site.example/page'];
    expect(byId(indexabilityChecks(s), 'indexability.canonical').status).toBe('pass');
  });

  test('robots.txt: blocked fails with the line, 5xx fails, 404 passes', () => {
    const s = blankSnapshot();
    s.robotsTxt = textFile('/robots.txt', 'User-agent: *\nDisallow: /pa');
    expect(byId(indexabilityChecks(s), 'indexability.robots-txt')).toMatchObject({
      status: 'fail',
      found: 'Line 2: Disallow: /pa',
    });
    s.robotsTxt = { ...s.robotsTxt, ok: false, text: null, status: 500 };
    expect(byId(indexabilityChecks(s), 'indexability.robots-txt').status).toBe('fail');
    s.robotsTxt = { ...s.robotsTxt, status: 404 };
    expect(byId(indexabilityChecks(s), 'indexability.robots-txt').status).toBe('pass');
  });

  test('lang: missing or invalid warns', () => {
    const s = blankSnapshot();
    s.rendered.lang = null;
    expect(byId(indexabilityChecks(s), 'indexability.lang').status).toBe('warn');
    s.rendered.lang = 'english';
    expect(byId(indexabilityChecks(s), 'indexability.lang').title).toBe('Language code is not valid');
  });
});
