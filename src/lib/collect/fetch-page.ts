// ==============================================================
// Name:    collect/fetch-page
// Goal:    Fetch the current URL again, as a crawler that runs no
//          JavaScript gets it, and read its DocFacts.
// Exports: RawResult, fetchRawPage
// Depends: collect/net, collect/doc-facts, model/snapshot
// ==============================================================
import type { RawPage } from '../model/snapshot';
import { readDocFacts } from './doc-facts';
import { failedFetch, fetchSameOrigin, readCapped } from './net';

/** Raw HTML read at most, 5 MB: larger pages are parsed from their start. */
const MAX_HTML = 5 * 1024 * 1024;

export interface RawResult {
  raw: RawPage;
  /** The parsed raw HTML, for inRaw; null when not HTML or failed. */
  doc: Document | null;
}

/**
 * Fetches `url` (fragment removed) without credentials, never leaving its
 * origin. Never rejects: failures are in `raw.error`; a redirect to another
 * origin also sets `raw.redirected`. No redirect probe after `deadline`.
 */
export async function fetchRawPage(url: string, deadline?: number): Promise<RawResult> {
  const target = url.split('#')[0]!;
  try {
    const res = await fetchSameOrigin(target);
    const contentType = res.headers.get('content-type');
    const raw: RawPage = {
      ok: true,
      status: res.status,
      redirected: res.redirected,
      finalUrl: res.url || target,
      contentType,
      xRobotsTag: res.headers.get('x-robots-tag'),
      facts: null,
    };
    if (!contentType || !/html/i.test(contentType)) {
      await res.body?.cancel();
      return { raw, doc: null };
    }
    const { text } = await readCapped(res, MAX_HTML);
    const doc = new DOMParser().parseFromString(text, 'text/html');
    raw.facts = readDocFacts(doc, raw.finalUrl);
    return { raw, doc };
  } catch (err) {
    return {
      raw: {
        ok: false,
        status: 0,
        finalUrl: target,
        contentType: null,
        xRobotsTag: null,
        facts: null,
        ...(await failedFetch(target, err, deadline)),
      },
      doc: null,
    };
  }
}
