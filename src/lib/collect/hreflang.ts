// ==============================================================
// Name:    collect/hreflang
// Goal:    The hreflang alternates of the live page, and which of them
//          the collector may check itself (same origin, 20 at most).
// Exports: MAX_ALTERNATES, readHreflang, sameOriginToCheck, linksBackTo
// Depends: collect/doc-facts, collect/url, model/snapshot
// ==============================================================
import type { HreflangFact } from '../model/snapshot';
import { hreflangElements } from './doc-facts';
import { resolveUrl, sameUrlLoosely } from './url';

/** Same-origin alternates the collector checks. */
export const MAX_ALTERNATES = 20;

/** Every link[rel=alternate][hreflang][href] of `doc`, resolved against `pageUrl`. */
export function readHreflang(doc: Document, pageUrl: string): HreflangFact[] {
  const origin = new URL(pageUrl).origin;
  const out: HreflangFact[] = [];
  for (const el of hreflangElements(doc)) {
    const href = resolveUrl(el.getAttribute('href') ?? '', doc.baseURI || pageUrl);
    if (!href) continue;
    out.push({ lang: el.getAttribute('hreflang') ?? '', href, sameOrigin: new URL(href).origin === origin });
  }
  return out;
}

/** Indexes in `facts` of the same-origin alternates to check, MAX_ALTERNATES at most. */
export function sameOriginToCheck(facts: HreflangFact[]): number[] {
  return facts
    .map((fact, index) => (fact.sameOrigin ? index : -1))
    .filter((index) => index >= 0)
    .slice(0, MAX_ALTERNATES);
}

/**
 * True when `doc` (fetched from `docUrl`) has a link[rel=alternate][hreflang]
 * that resolves to `pageUrl`, ignoring the fragment and a trailing slash.
 */
export function linksBackTo(doc: Document, docUrl: string, pageUrl: string): boolean {
  const baseHref = doc.querySelector('base[href]')?.getAttribute('href');
  const base = (baseHref && resolveUrl(baseHref, docUrl)) || docUrl;
  return hreflangElements(doc).some((el) => {
    const href = resolveUrl(el.getAttribute('href') ?? '', base);
    return href !== null && sameUrlLoosely(href, pageUrl);
  });
}
