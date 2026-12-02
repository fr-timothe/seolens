// ==============================================================
// Name:    collect/fetch-text
// Goal:    Fetch a text file of the page's origin: robots.txt, llms.txt,
//          llms-full.txt (512 kB at most).
// Exports: MAX_TEXT_BYTES, fetchTextFile
// Depends: collect/net, model/snapshot
// ==============================================================
import type { FetchedText } from '../model/snapshot';
import { failedFetch, fetchOmit, looksLikeHtml, readCapped } from './net';

export const MAX_TEXT_BYTES = 512 * 1024;

/**
 * Fetches `url` without credentials. Never rejects: a failed request gives
 * status 0 and `error`; a redirect to another origin also sets `redirected`.
 */
export async function fetchTextFile(url: string): Promise<FetchedText> {
  const empty = { text: null, truncated: false, bytes: 0 };
  try {
    const res = await fetchOmit(url);
    const contentType = res.headers.get('content-type');
    const base = { url, status: res.status, finalUrl: res.url || url, redirected: res.redirected, contentType };
    if (!res.ok) {
      await res.body?.cancel();
      return { ...base, ok: false, ...empty };
    }
    const body = await readCapped(res, MAX_TEXT_BYTES);
    if (looksLikeHtml(contentType, body.text)) return { ...base, ok: false, ...empty };
    return { ...base, ok: true, ...body };
  } catch (err) {
    return { url, status: 0, ok: false, finalUrl: url, contentType: null, ...empty, ...(await failedFetch(url, err)) };
  }
}
