// ==============================================================
// Name:    ui/links-view.test
// Goal:    The links table: one row per URL, statuses found without the
//          #fragment, problems first, and how each status reads.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { CROSS_ORIGIN_REDIRECT } from '../collect/net';
import { sampleSnapshot } from '../fixtures/sample-snapshot';
import type { LinkFact, LinkStatus, PageSnapshot } from '../model/snapshot';
import { filterRows, linkCounts, linkRows, statusView, type LinkRow } from './links-view';

function link(href: string, extra: Partial<LinkFact> = {}): LinkFact {
  return {
    href,
    text: '',
    textSource: 'none',
    rel: [],
    internal: href.startsWith('https://www.a.example'),
    protocol: href.slice(0, href.indexOf(':') + 1),
    selector: 'a',
    inRaw: true,
    ...extra,
  };
}

function status(url: string, code: number, extra: Partial<LinkStatus> = {}): LinkStatus {
  return { url, status: code, redirected: false, finalUrl: url, ...extra };
}

function page(links: LinkFact[], checked: LinkStatus[]): PageSnapshot {
  return { ...sampleSnapshot(), links, linkStatus: { checked, skipped: 0 } };
}

describe('linkRows', () => {
  const snapshot = page(
    [
      link('https://www.a.example/ok', { text: 'Ok' }),
      link('https://www.a.example/gone#top'),
      link('https://www.a.example/ok', { rel: ['nofollow'] }),
      link('mailto:hi@a.example'),
      link('https://b.example/', { rel: ['sponsored'] }),
    ],
    [status('https://www.a.example/ok', 200), status('https://www.a.example/gone', 404)],
  );
  const rows = linkRows(snapshot);

  test('one row per URL, broken first, status found without the fragment', () => {
    expect(rows.map((r) => r.href)).toEqual([
      'https://www.a.example/gone#top',
      'https://www.a.example/ok',
      'mailto:hi@a.example',
      'https://b.example/',
    ]);
    expect(rows[0]?.status?.status).toBe(404);
    expect(rows[1]).toMatchObject({ count: 2, text: 'Ok', rel: ['nofollow'] });
  });

  test('counts and filters', () => {
    expect(linkCounts(snapshot, rows)).toEqual({ links: 5, unique: 4, internal: 3, external: 2, marked: 2 });
    expect(filterRows(rows, 'rel', '').length).toBe(2);
    expect(filterRows(rows, 'external', '').length).toBe(2);
    expect(filterRows(rows, 'external', 'b.example').length).toBe(1);
    expect(filterRows(rows, 'internal', 'gone top').length).toBe(1);
  });
});

describe('statusView', () => {
  const row = (s: LinkStatus | null, extra: Partial<LinkRow> = {}): LinkRow => ({
    href: 'https://b.example/',
    text: '',
    rel: [],
    internal: false,
    web: true,
    count: 1,
    selectors: [],
    status: s,
    ...extra,
  });

  test('each case reads in words, with its tone', () => {
    expect(statusView(row(null))).toEqual({ label: 'Not checked', tone: 'lock' });
    expect(statusView(row(null, { internal: true }))).toEqual({ label: 'Not checked', tone: 'none' });
    expect(statusView(row(null, { web: false }))).toEqual({ label: 'Not a web link', tone: 'none' });
    expect(statusView(row(status('x', 0, { error: CROSS_ORIGIN_REDIRECT })))).toEqual({ label: 'Leaves the site', tone: 'warn' });
    expect(statusView(row(status('x', 0)))).toEqual({ label: 'No answer', tone: 'fail' });
    expect(statusView(row(status('x', 410)))).toEqual({ label: 'HTTP 410', tone: 'fail' });
    expect(statusView(row(status('x', 200, { redirected: true })))).toEqual({ label: 'Redirects', tone: 'warn' });
    expect(statusView(row(status('x', 200)))).toEqual({ label: 'HTTP 200', tone: 'pass' });
  });
});
