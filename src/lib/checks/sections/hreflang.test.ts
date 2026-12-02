// ==============================================================
// Name:    checks/sections/hreflang.test
// Goal:    Self reference, x-default, codes, duplicates, same-origin
//          alternates, and the lock for alternates on other origins.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { hreflangChecks } from './hreflang';
import { blankSnapshot, byId, ids } from '../test-snapshot';
import type { HreflangFact } from '../../model/snapshot';

const PAGE = 'https://site.example/page';
const ok = (href: string): HreflangFact['check'] => ({ status: 200, finalUrl: href, linksBack: true });

function withAlternates(list: HreflangFact[]): ReturnType<typeof blankSnapshot> {
  const s = blankSnapshot();
  s.hreflang = list;
  return s;
}

describe('hreflangChecks', () => {
  test('no tags is one info test', () => {
    expect(ids(hreflangChecks(blankSnapshot()))).toEqual(['hreflang.none:info']);
  });

  test('a complete set passes', () => {
    const fr = 'https://site.example/fr/page';
    const s = withAlternates([
      { lang: 'en', href: PAGE, sameOrigin: true },
      { lang: 'fr', href: fr, sameOrigin: true, check: ok(fr) },
      { lang: 'x-default', href: PAGE, sameOrigin: true },
    ]);
    expect(ids(hreflangChecks(s))).toEqual([
      'hreflang.alternate.fr:pass',
      'hreflang.self:pass',
      'hreflang.x-default:pass',
      'hreflang.codes:pass',
      'hreflang.duplicates:pass',
    ]);
  });

  test('missing self and x-default warn, a bad code fails', () => {
    const fr = 'https://site.example/fr/page';
    const s = withAlternates([{ lang: 'fr_FR', href: fr, sameOrigin: true, check: ok(fr) }]);
    const r = hreflangChecks(s);
    expect(byId(r, 'hreflang.self').status).toBe('warn');
    expect(byId(r, 'hreflang.x-default').status).toBe('warn');
    expect(byId(r, 'hreflang.codes')).toMatchObject({ status: 'fail', found: 'fr_FR: use a hyphen, not an underscore' });
  });

  test('alternates: 404 fails, no return tag fails, redirect warns', () => {
    const a = 'https://site.example/a';
    const b = 'https://site.example/b';
    const c = 'https://site.example/c';
    const s = withAlternates([
      { lang: 'en', href: PAGE, sameOrigin: true },
      { lang: 'de', href: a, sameOrigin: true, check: { status: 404, finalUrl: a, linksBack: null } },
      { lang: 'fr', href: b, sameOrigin: true, check: { status: 200, finalUrl: b, linksBack: false } },
      { lang: 'it', href: c, sameOrigin: true, check: { status: 200, finalUrl: `${c}/`, linksBack: true } },
    ]);
    const r = hreflangChecks(s);
    expect(byId(r, 'hreflang.alternate.de')).toMatchObject({ status: 'fail', title: 'de alternate returns 404' });
    expect(byId(r, 'hreflang.alternate.fr')).toMatchObject({ status: 'fail', title: 'fr alternate does not link back' });
    expect(byId(r, 'hreflang.alternate.fr').fix).toContain(`hreflang="en" href="${PAGE}"`);
    expect(byId(r, 'hreflang.alternate.it').status).toBe('warn');
  });

  test('one language with two URLs fails', () => {
    const s = withAlternates([
      { lang: 'en', href: PAGE, sameOrigin: true },
      { lang: 'en', href: 'https://site.example/en2', sameOrigin: true, check: ok('https://site.example/en2') },
    ]);
    expect(byId(hreflangChecks(s), 'hreflang.duplicates').status).toBe('fail');
  });

  test('other origins without a check are one lock with a request and a skip', () => {
    const s = withAlternates([
      { lang: 'en', href: PAGE, sameOrigin: true },
      { lang: 'de', href: 'https://de.site.example/seite', sameOrigin: false },
      { lang: 'es', href: 'https://es.site.example/pagina', sameOrigin: false },
    ]);
    const lock = byId(hreflangChecks(s), 'hreflang.other-origins');
    expect(lock).toMatchObject({ status: 'lock', title: '2 alternates not checked' });
    expect(lock.actions).toEqual([
      {
        kind: 'request-origins',
        label: 'Allow 2 sites',
        origins: ['https://de.site.example/*', 'https://es.site.example/*'],
        purpose: 'hreflang',
      },
      { kind: 'skip', label: 'Skip' },
    ]);
  });

  test('other origins with a check are judged like same-origin ones', () => {
    const de = 'https://de.site.example/seite';
    const s = withAlternates([
      { lang: 'en', href: PAGE, sameOrigin: true },
      { lang: 'de', href: de, sameOrigin: false, check: { status: 200, finalUrl: de, linksBack: false } },
    ]);
    const r = hreflangChecks(s);
    expect(r.some((t) => t.status === 'lock')).toBe(false);
    expect(byId(r, 'hreflang.alternate.de').status).toBe('fail');
  });
});
