// ==============================================================
// Name:    remote
// Goal:    Follow-up checks on other sites, run from the report page after
//          the user allowed their origins (permissions.request). Requests
//          omit credentials, so they see what a crawler sees. The collector
//          runs the same checks on the page's own origin.
// Exports: originPattern, checkHreflangAlternates, checkLinkStatus
// Depends: model/snapshot, collect/net, collect/hreflang
// ==============================================================
import { linksBackTo } from './collect/hreflang';
import { errorText, failedFetch, fetchOmit, looksLikeHtml, mapLimit, readCapped } from './collect/net';
import type { HreflangCheck, HreflangFact, LinkStatus } from './model/snapshot';

/** Requests run at the same time. */
const PARALLEL = 6;
/** HTML read from an alternate to find its hreflang tags. */
const MAX_ALTERNATE_HTML = 2 * 1024 * 1024;

/** The match pattern permissions.request takes for a URL's origin: "https://de.example/*". */
export function originPattern(url: string): string {
  return `${new URL(url).origin}/*`;
}

async function checkAlternate(href: string, pageUrl: string): Promise<HreflangCheck> {
  try {
    const res = await fetchOmit(href);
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
 * Fetches each alternate and checks that it links back to `pageUrl`.
 * Returns the alternates with `check` filled. Never throws: a failed request gives status 0.
 */
export async function checkHreflangAlternates(
  alternates: HreflangFact[],
  pageUrl: string,
): Promise<HreflangFact[]> {
  return mapLimit(alternates, PARALLEL, async (fact) => ({
    ...fact,
    check: await checkAlternate(fact.href, pageUrl),
  }));
}

async function statusOf(url: string): Promise<LinkStatus> {
  try {
    let res = await fetchOmit(url, { method: 'HEAD' });
    if (res.status === 405 || res.status === 501) {
      res = await fetchOmit(url, { method: 'GET' });
      await res.body?.cancel();
    }
    return { url, status: res.status, redirected: res.redirected, finalUrl: res.url || url };
  } catch (err) {
    return { url, status: 0, finalUrl: url, ...(await failedFetch(url, err)) };
  }
}

/**
 * Where each URL leads (status, redirect). Never throws: a failed request
 * gives status 0; a redirect to an origin it may not read also sets `redirected`.
 */
export async function checkLinkStatus(urls: string[]): Promise<LinkStatus[]> {
  return mapLimit(urls, PARALLEL, statusOf);
}
