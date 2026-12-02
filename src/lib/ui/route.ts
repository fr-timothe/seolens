// ==============================================================
// Name:    ui/route
// Goal:    The report's routes, read from and written to the URL hash:
//          #/overview, #/audit, #/section/<id>, #/serp, #/export,
//          #/settings. A section may select a link (?link=<url>) or open
//          a test (?test=<id>).
// Exports: Route, parseRoute, routeHref
// Depends: model/types
// ==============================================================
import { SECTIONS, type SectionId } from '../model/types';

export type Route =
  | { page: 'overview' }
  | { page: 'audit' }
  | { page: 'section'; section: SectionId; link?: string; test?: string }
  | { page: 'serp' }
  | { page: 'export' }
  | { page: 'settings' };

type SimplePage = Exclude<Route['page'], 'section'>;
const SIMPLE: readonly SimplePage[] = ['overview', 'audit', 'serp', 'export', 'settings'];

/** The route of a hash such as "#/section/links?link=https%3A%2F%2Fa.example". Unknown hashes give the overview. */
export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const cut = raw.indexOf('?');
  const path = cut < 0 ? raw : raw.slice(0, cut);
  const params = new URLSearchParams(cut < 0 ? '' : raw.slice(cut + 1));
  const parts = path.split('/').filter(Boolean);
  const section = SECTIONS.find((s) => s === parts[1]);
  if (parts[0] === 'section' && section) {
    const route: Route = { page: 'section', section };
    const link = params.get('link');
    const test = params.get('test');
    if (link) route.link = link;
    if (test) route.test = test;
    return route;
  }
  const page = SIMPLE.find((p) => p === parts[0]);
  return page && parts.length === 1 ? { page } : { page: 'overview' };
}

/** The hash of a route, with its leading "#/". */
export function routeHref(route: Route): string {
  if (route.page !== 'section') return `#/${route.page}`;
  const params = new URLSearchParams();
  if (route.link) params.set('link', route.link);
  if (route.test) params.set('test', route.test);
  const query = params.toString();
  return `#/section/${route.section}${query ? `?${query}` : ''}`;
}
