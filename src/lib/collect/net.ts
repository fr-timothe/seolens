// ==============================================================
// Name:    collect/net
// Goal:    Network helpers for the collector and the remote checks:
//          fetch without credentials under a timeout, read a capped body,
//          run tasks a few at a time.
// Exports: TIMEOUT_MS, CROSS_ORIGIN_REDIRECT, fetchOmit, fetchSameOrigin,
//          readCapped, mapLimit, errorText, looksLikeHtml, failedFetch
// ==============================================================

/** Timeout of one request, body included. */
export const TIMEOUT_MS = 8000;

/** fetch() with credentials omitted and an 8 s timeout. Rejects like fetch. */
export function fetchOmit(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    credentials: 'omit',
    redirect: 'follow',
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/**
 * fetchOmit for the collector: a redirect to another origin fails before
 * that hop is sent (Fetch spec, mode "same-origin"), so the page's site is
 * the only one asked; same-origin redirects are followed. Content scripts
 * fetch with the page's origin in Chrome and in Firefox MV3 (Firefox 101+).
 * Rejects like fetch, also on a cross-origin redirect.
 */
export function fetchSameOrigin(url: string, init: RequestInit = {}): Promise<Response> {
  return fetchOmit(url, { ...init, mode: 'same-origin' });
}

/** `error` of a request that redirected to an origin it may not read (CORS). */
export const CROSS_ORIGIN_REDIRECT = 'Redirected to another origin';

/**
 * Why a request to `url` failed with `err`: a cross-origin redirect (a fetch
 * would fail on CORS or on mode "same-origin") is told apart by asking again
 * without following it. Past `deadline` (epoch ms), it does not ask again and
 * gives `err`. Never rejects.
 */
export async function failedFetch(
  url: string,
  err: unknown,
  deadline?: number,
): Promise<{ redirected: boolean; error: string }> {
  if (deadline !== undefined && Date.now() >= deadline) return { redirected: false, error: errorText(err) };
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      credentials: 'omit',
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.type === 'opaqueredirect') return { redirected: true, error: CROSS_ORIGIN_REDIRECT };
  } catch {
    // Same failure again: keep the first error.
  }
  return { redirected: false, error: errorText(err) };
}

/** The message of a thrown value. */
export function errorText(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

/**
 * Reads at most `maxBytes` of the body as UTF-8. `bytes` is the
 * Content-Length when given, else the bytes read. Rejects on a network error.
 */
export async function readCapped(
  res: Response,
  maxBytes: number,
): Promise<{ text: string; bytes: number; truncated: boolean }> {
  const declared = Number(res.headers.get('content-length'));
  if (!res.body) {
    const text = await res.text();
    return { text, bytes: declared || text.length, truncated: false };
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let read = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const room = maxBytes - read;
    const chunk = value.byteLength > room ? value.subarray(0, room) : value;
    text += decoder.decode(chunk, { stream: true });
    read += chunk.byteLength;
    if (value.byteLength > room) {
      truncated = true;
      await reader.cancel();
      break;
    }
  }
  text += decoder.decode();
  return { text, bytes: declared > 0 ? declared : read, truncated };
}

/** True when the content type or the start of `text` says HTML. */
export function looksLikeHtml(contentType: string | null, text: string): boolean {
  if (contentType && /html/i.test(contentType)) return true;
  return /^\s*(<!doctype html|<html[\s>]|<head[\s>]|<body[\s>])/i.test(text.slice(0, 512));
}

/** Runs `task` on each item, `limit` at a time, results in input order. */
export async function mapLimit<T, R>(items: readonly T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
