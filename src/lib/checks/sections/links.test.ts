// ==============================================================
// Name:    checks/sections/links.test
// Goal:    Broken and redirected internal links, the external links lock
//          and its follow-up, links without text, javascript: and rel.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { linksChecks } from './links';
import { CROSS_ORIGIN_REDIRECT } from '../../collect/net';
import { blankSnapshot, byId, ids } from '../test-snapshot';
import type { LinkFact } from '../../model/snapshot';

const link = (href: string, extra: Partial<LinkFact> = {}): LinkFact => ({
  href,
  text: 'Text',
  textSource: 'text',
  rel: [],
  internal: href.startsWith('https://site.example'),
  protocol: href.split(':')[0] + ':',
  selector: `a[href="${href}"]`,
  inRaw: true,
  ...extra,
});

describe('linksChecks', () => {
  test('a clean page passes', () => {
    expect(ids(linksChecks(blankSnapshot()))).toEqual([
      'links.internal-ok:pass',
      'links.text:pass',
      'links.javascript:pass',
      'links.rel:pass',
    ]);
  });

  test('broken internal links fail, redirects warn, skipped is info', () => {
    const s = blankSnapshot();
    s.links = [link('https://site.example/a'), link('https://site.example/b')];
    s.linkStatus = {
      checked: [
        { url: 'https://site.example/a', status: 404, redirected: false, finalUrl: 'https://site.example/a' },
        { url: 'https://site.example/b', status: 200, redirected: true, finalUrl: 'https://site.example/b2' },
      ],
      skipped: 3,
    };
    const r = linksChecks(s);
    expect(byId(r, 'links.internal-broken')).toMatchObject({ status: 'fail', measure: 'HTTP 404', found: '/a → 404' });
    expect(byId(r, 'links.internal-redirects')).toMatchObject({ status: 'warn', fix: 'Link straight to /b2.' });
    expect(byId(r, 'links.internal-skipped').status).toBe('info');
    expect(r.some((t) => t.id === 'links.internal-ok')).toBe(false);
  });

  test('a link that redirects to another site warns as a redirect, not as broken', () => {
    const s = blankSnapshot();
    s.links = [link('https://site.example/go')];
    s.linkStatus = {
      checked: [
        {
          url: 'https://site.example/go',
          status: 0,
          redirected: true,
          finalUrl: 'https://site.example/go',
          error: CROSS_ORIGIN_REDIRECT,
        },
      ],
      skipped: 0,
    };
    const r = linksChecks(s);
    expect(r.some((t) => t.id === 'links.internal-broken')).toBe(false);
    expect(byId(r, 'links.internal-redirects')).toMatchObject({
      status: 'warn',
      found: '/go → another site (not followed)',
      fix: 'Link straight to where each link lands.',
    });
    expect(byId(r, 'links.internal-ok').status).toBe('pass');
  });

  test('external links wait for permission, then broken ones warn', () => {
    const s = blankSnapshot();
    s.links.push(link('https://a.example/1'), link('https://a.example/2'), link('https://b.example/'));
    const lock = byId(linksChecks(s), 'links.external');
    expect(lock).toMatchObject({ status: 'lock', measure: '3 links' });
    expect(lock.actions?.[0]).toEqual({
      kind: 'request-origins',
      label: 'Check status codes',
      origins: ['https://a.example/*', 'https://b.example/*'],
      purpose: 'external-links',
    });
    s.externalStatus = [
      { url: 'https://a.example/1', status: 200, redirected: false, finalUrl: 'https://a.example/1' },
      { url: 'https://b.example/', status: 0, redirected: false, finalUrl: 'https://b.example/', error: 'timeout' },
    ];
    expect(byId(linksChecks(s), 'links.external')).toMatchObject({ status: 'warn', measure: '1 of 2' });
  });

  test('no text, javascript: and internal nofollow warn', () => {
    const s = blankSnapshot();
    s.links.push(
      link('https://site.example/img', { text: '', textSource: 'none' }),
      link('javascript:void(0)', { internal: false }),
      link('https://site.example/login', { rel: ['nofollow'] }),
    );
    const r = linksChecks(s);
    expect(byId(r, 'links.text').status).toBe('warn');
    expect(byId(r, 'links.javascript').status).toBe('warn');
    expect(byId(r, 'links.rel').title).toBe('Internal links have nofollow');
  });
});
