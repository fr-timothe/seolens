// ==============================================================
// Name:    ui/route.test
// Goal:    Report routes survive a trip through the hash, and unknown
//          hashes fall back to the overview.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { parseRoute, routeHref, type Route } from './route';

describe('route', () => {
  test('a route and its hash round-trip', () => {
    const routes: Route[] = [
      { page: 'overview' },
      { page: 'export' },
      { page: 'section', section: 'links', link: 'https://a.example/b?c=1#d' },
      { page: 'section', section: 'headings', test: 'headings.h1' },
    ];
    for (const route of routes) expect(parseRoute(routeHref(route))).toEqual(route);
  });

  test('unknown pages and sections give the overview', () => {
    expect(parseRoute('#/nope')).toEqual({ page: 'overview' });
    expect(parseRoute('#/section/nope')).toEqual({ page: 'overview' });
    expect(parseRoute('')).toEqual({ page: 'overview' });
  });
});
