// ==============================================================
// Name:    collect/status
// Goal:    The collector's checks of its own site: where internal links
//          lead and whether same-origin hreflang alternates link back.
//          Requests never leave the page's origin (fetchSameOrigin) and
//          none starts after the analysis deadline.
// Exports: PARALLEL, checkSameOriginLinks, checkSameOriginAlternates
// Depends: collect/net, collect/budget, collect/hreflang, model/snapshot
// ==============================================================
import type { HreflangCheck, HreflangFact, LinkStatus } from '../model/snapshot';
import { type Clock, mapUntil } from './budget';
import { linksBackTo } from './hreflang';
import { errorText, failedFetch, fetchSameOrigin, looksLikeHtml, readCapped } from './net';

/** Requests run at the same time. */
export const PARALLEL = 6;
/** HTML read from an alternate to find its hreflang tags. */
const MAX_ALTERNATE_HTML = 2 * 1024 * 1024;

async function statusOf(url: string, deadline: number): Promise<LinkStatus> {
  try {
    let res = await fetchSameOrigin(url, { method: 'HEAD' });
    if (res.status === 405 || res.status === 501) {
      res = await fetchSameOrigin(url, { method: 'GET' });
      await res.body?.cancel();
    }
    return { url, status: res.status, redirected: res.redirected, finalUrl: res.url || url };
  } catch (err) {
    return { url, status: 0, finalUrl: url, ...(await failedFetch(url, err, deadline)) };
  }
}

async function checkAlternate(href: string, pageUrl: string): Promise<HreflangCheck> {
  try {
    const res = await fetchSameOrigin(href);
    const finalUrl = res.url || href;
    const contentType = res.headers.get('content-type');
    if (!res.ok || !contentType || !/html/i.test(contentType)) {
      await res.body?.cancel();
      return { status: res.status, finalUrl, linksBack: null };
    }
    const { text } = await readCapped(res, MAX_ALTERNATE_HTML);
    if (!looksLikeHtml(contentType, text)) return { status: res.status, finalUrl, linksBack: null };
    const doc = new DOMParser().parseFromString(text, 'text/html');
    return { status: res.status, finalUrl, linksBack: linksBackTo(doc, finalUrl, pageUrl) };
  } catch (err) {
    return { status: 0, finalUrl: href, linksBack: null, error: errorText(err) };
  }
}

/**
 * Where each same-origin URL leads. `unchecked` counts the URLs left out
 * because the deadline passed. Never rejects: a failed request gives status 0.
 */
export async function checkSameOriginLinks(
  urls: string[],
  deadline: number,
  now?: Clock,
): Promise<{ checked: LinkStatus[]; unchecked: number }> {
  const results = await mapUntil(urls, PARALLEL, deadline, (url) => statusOf(url, deadline), now);
  const checked = results.filter((r): r is LinkStatus => r !== undefined);
  return { checked, unchecked: results.length - checked.length };
}

/**
 * The same-origin `alternates` with `check` filled; those reached after the
 * deadline are returned without `check` (not checked). Never rejects.
 */
export async function checkSameOriginAlternates(
  alternates: HreflangFact[],
  pageUrl: string,
  deadline: number,
): Promise<HreflangFact[]> {
  const checks = await mapUntil(alternates, PARALLEL, deadline, (fact) => checkAlternate(fact.href, pageUrl));
  return alternates.map((fact, i) => (checks[i] ? { ...fact, check: checks[i] } : fact));
}
