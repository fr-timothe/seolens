// ==============================================================
// Name:    ui/merge
// Goal:    Fold follow-up checks on other sites (hreflang alternates,
//          external link status) into a snapshot, after the user allowed
//          their origins. Pure: returns a new snapshot.
// Exports: alternatesToCheck, externalUrlsToCheck, mergeHreflang,
//          mergeExternalStatus
// Depends: model/snapshot, remote, collect/links
// ==============================================================
import type { HreflangFact, LinkStatus, PageSnapshot } from '../model/snapshot';
import { isTruncatedHref } from '../collect/links';
import { originPattern } from '../remote';

function allowed(url: string, origins: readonly string[]): boolean {
  try {
    return origins.includes(originPattern(url));
  } catch {
    return false;
  }
}

/** The hreflang alternates on another origin that `origins` now covers. */
export function alternatesToCheck(snapshot: PageSnapshot, origins: readonly string[]): HreflangFact[] {
  return snapshot.hreflang.filter((h) => !h.sameOrigin && allowed(h.href, origins));
}

/** Unique http(s) URLs of external links that `origins` now covers; hrefs the collector cut are left out. */
export function externalUrlsToCheck(snapshot: PageSnapshot, origins: readonly string[]): string[] {
  const urls = snapshot.links
    .filter((l) => !l.internal && (l.protocol === 'https:' || l.protocol === 'http:'))
    .map((l) => l.href)
    .filter((href) => !isTruncatedHref(href) && allowed(href, origins));
  return [...new Set(urls)];
}

/** The snapshot with each checked alternate replacing the one with the same lang and href. */
export function mergeHreflang(snapshot: PageSnapshot, checked: readonly HreflangFact[]): PageSnapshot {
  const key = (h: HreflangFact): string => `${h.lang}\n${h.href}`;
  const byKey = new Map(checked.map((h) => [key(h), h]));
  return { ...snapshot, hreflang: snapshot.hreflang.map((h) => byKey.get(key(h)) ?? h) };
}

/** The snapshot with `statuses` added to externalStatus; a newer status for a URL wins. */
export function mergeExternalStatus(snapshot: PageSnapshot, statuses: readonly LinkStatus[]): PageSnapshot {
  const byUrl = new Map((snapshot.externalStatus ?? []).map((s) => [s.url, s]));
  for (const s of statuses) byUrl.set(s.url, s);
  return { ...snapshot, externalStatus: [...byUrl.values()] };
}
