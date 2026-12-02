// ==============================================================
// Name:    remote
// Goal:    Follow-up checks on other sites, run from the report page after
//          the user allowed their origins (permissions.request). Requests
//          omit credentials, so they see what a crawler sees.
// Exports: originPattern, checkHreflangAlternates, checkLinkStatus
// Depends: model/snapshot
// ==============================================================
import type { HreflangFact, LinkStatus } from './model/snapshot';

/** The match pattern permissions.request takes for a URL's origin: "https://de.example/*". */
export function originPattern(url: string): string {
  return `${new URL(url).origin}/*`;
}

/**
 * Fetches each alternate and checks that it links back to `pageUrl`.
 * Returns the alternates with `check` filled. Never throws: a failed request gives status 0.
 */
export async function checkHreflangAlternates(
  alternates: HreflangFact[],
  pageUrl: string,
): Promise<HreflangFact[]> {
  void pageUrl;
  return alternates; // Stub: implemented with the collector.
}

/** Where each URL leads (status, redirect). Never throws: a failed request gives status 0. */
export async function checkLinkStatus(urls: string[]): Promise<LinkStatus[]> {
  return urls.map((url) => ({ url, status: 0, redirected: false, finalUrl: url, error: 'Not implemented' }));
}
