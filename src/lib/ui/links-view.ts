// ==============================================================
// Name:    ui/links-view
// Goal:    The links table of the report: one row per unique URL with its
//          anchor text, rel values and where it leads, the filters over
//          those rows, and the counts beside them.
// Exports: LinkRow, LinkFilter, LinkCounts, StatusView, linkRows,
//          linkCounts, filterRows, statusView, isMarked, MARKED_RELS
// Depends: model/snapshot, collect/url, collect/net
// ==============================================================
import { CROSS_ORIGIN_REDIRECT } from '../collect/net';
import { isHttpUrl, stripFragment } from '../collect/url';
import type { LinkFact, LinkStatus, PageSnapshot } from '../model/snapshot';

/** The rel values that change how search engines treat a link. */
export const MARKED_RELS: readonly string[] = ['nofollow', 'sponsored', 'ugc'];

export interface LinkRow {
  href: string;
  /** The first non-empty anchor text, or "". */
  text: string;
  /** Distinct rel values over every link to this URL, in page order. */
  rel: string[];
  internal: boolean;
  /** An http: or https: link. */
  web: boolean;
  /** Links on the page to this URL. */
  count: number;
  selectors: string[];
  /** Where it leads, or null when it was not checked. */
  status: LinkStatus | null;
}

export type LinkFilter = 'all' | 'internal' | 'external' | 'rel';

export interface LinkCounts {
  links: number;
  unique: number;
  internal: number;
  external: number;
  /** Links with nofollow, sponsored or ugc. */
  marked: number;
}

/** How a row's status reads: its words and its tone. `none` is plain grey text. */
export interface StatusView {
  label: string;
  tone: 'pass' | 'warn' | 'fail' | 'lock' | 'none';
}

/** True when the link has nofollow, sponsored or ugc. */
export function isMarked(rel: readonly string[]): boolean {
  return rel.some((r) => MARKED_RELS.includes(r));
}

/**
 * One row per unique href with the checked status when there is one: broken links first, then
 * the ones to improve, then the rest, each in page order. Never throws.
 */
export function linkRows(snapshot: PageSnapshot): LinkRow[] {
  const known = new Map<string, LinkStatus>();
  for (const s of [...snapshot.linkStatus.checked, ...(snapshot.externalStatus ?? [])]) known.set(s.url, s);
  const rows = new Map<string, LinkRow>();
  for (const link of snapshot.links) {
    const row = rows.get(link.href) ?? newRow(link, known);
    row.count += 1;
    row.selectors.push(link.selector);
    if (!row.text && link.text) row.text = link.text;
    for (const r of link.rel) if (!row.rel.includes(r)) row.rel.push(r);
    rows.set(link.href, row);
  }
  const rank = { fail: 0, warn: 1 } as Record<StatusView['tone'], number | undefined>;
  return [...rows.values()]
    .map((row, i) => ({ row, key: rank[statusView(row).tone] ?? 2, i }))
    .sort((a, b) => a.key - b.key || a.i - b.i)
    .map(({ row }) => row);
}

function newRow(link: LinkFact, known: ReadonlyMap<string, LinkStatus>): LinkRow {
  const web = isHttpUrl(link.href);
  // The collector checks each URL once, without its #fragment.
  const status = web ? (known.get(link.href) ?? known.get(stripFragment(link.href)) ?? null) : null;
  return { href: link.href, text: '', rel: [], internal: link.internal, web, count: 0, selectors: [], status };
}

/** The figures of the Counts card. `links` counts every a[href]; `unique`, distinct URLs. */
export function linkCounts(snapshot: PageSnapshot, rows: readonly LinkRow[]): LinkCounts {
  const links = snapshot.links;
  return {
    links: links.length,
    unique: rows.length,
    internal: links.filter((l) => l.internal).length,
    external: links.filter((l) => !l.internal).length,
    marked: links.filter((l) => isMarked(l.rel)).length,
  };
}

/** The rows that pass `filter` and contain every word of `query` in their URL or anchor text. */
export function filterRows(rows: readonly LinkRow[], filter: LinkFilter, query: string): LinkRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (filter === 'internal' && !row.internal) return false;
    if (filter === 'external' && row.internal) return false;
    if (filter === 'rel' && !isMarked(row.rel)) return false;
    const haystack = `${row.href} ${row.text}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** What the Status column says for `row`. */
export function statusView(row: LinkRow): StatusView {
  const s = row.status;
  if (!row.web) return { label: 'Not a web link', tone: 'none' };
  if (!s) return { label: 'Not checked', tone: row.internal ? 'none' : 'lock' };
  if (s.status === 0) {
    return s.error === CROSS_ORIGIN_REDIRECT
      ? { label: 'Leaves the site', tone: 'warn' }
      : { label: 'No answer', tone: 'fail' };
  }
  if (s.status >= 400) return { label: `HTTP ${s.status}`, tone: 'fail' };
  if (s.redirected) return { label: 'Redirects', tone: 'warn' };
  if (s.status >= 300) return { label: `HTTP ${s.status}`, tone: 'warn' };
  return { label: `HTTP ${s.status}`, tone: 'pass' };
}
