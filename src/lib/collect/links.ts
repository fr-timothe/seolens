// ==============================================================
// Name:    collect/links
// Goal:    The a[href] links of the live page with their text, rel and
//          whether the raw HTML has them; and the internal URLs whose
//          status the collector checks.
// Exports: MAX_LINKS, rawHrefs, readLinks, internalTargets
// Depends: collect/doc-facts, collect/text, collect/url, collect/selector,
//          model/snapshot
// ==============================================================
import type { LinkFact } from '../model/snapshot';
import { relTokens } from './doc-facts';
import type { SelectorBuilder } from './selector';
import { clip } from './text';
import { isHttpUrl, resolveUrl, stripFragment } from './url';

/** Links kept in a snapshot; a page with more keeps the first ones. */
export const MAX_LINKS = 5000;

/** Resolved hrefs of the a[href] elements of `doc`, against `base`. */
export function rawHrefs(doc: Document, base: string): Set<string> {
  const baseHref = doc.querySelector('base[href]')?.getAttribute('href');
  const effective = (baseHref && resolveUrl(baseHref, base)) || base;
  const out = new Set<string>();
  for (const a of Array.from(doc.querySelectorAll('a[href]'))) {
    const href = resolveUrl(a.getAttribute('href') ?? '', effective);
    if (href) out.add(href);
  }
  return out;
}

function accessibleText(a: Element): Pick<LinkFact, 'text' | 'textSource'> {
  const text = clip(a.textContent ?? '', 200);
  if (text) return { text, textSource: 'text' };
  const alt = Array.from(a.querySelectorAll('img[alt]'))
    .map((img) => clip(img.getAttribute('alt') ?? '', 200))
    .find(Boolean);
  if (alt) return { text: alt, textSource: 'alt' };
  const label = clip(a.getAttribute('aria-label') ?? '', 200);
  if (label) return { text: label, textSource: 'aria-label' };
  const title = clip(a.getAttribute('title') ?? '', 200);
  if (title) return { text: title, textSource: 'title' };
  return { text: '', textSource: 'none' };
}

/**
 * The links of `doc` (the live page at `pageUrl`), MAX_LINKS at most.
 * `inRaw` is true when `raw` holds the same resolved href; when the raw HTML
 * could not be read (`raw` null) it is true, so no link is blamed on JavaScript.
 */
export function readLinks(
  doc: Document,
  pageUrl: string,
  raw: Set<string> | null,
  selectorOf: SelectorBuilder,
): LinkFact[] {
  const host = new URL(pageUrl).host;
  return Array.from(doc.querySelectorAll('a[href]'))
    .slice(0, MAX_LINKS)
    .map((a) => {
      const attr = (a.getAttribute('href') ?? '').trim();
      const resolved = resolveUrl(attr, doc.baseURI || pageUrl);
      const parsed = resolved ? new URL(resolved) : null;
      const isScript = parsed?.protocol === 'javascript:';
      const href = isScript || !resolved ? attr : resolved;
      return {
        href,
        ...accessibleText(a),
        rel: relTokens(a),
        internal: parsed !== null && parsed.host === host && isHttpUrl(resolved!),
        protocol: parsed?.protocol ?? '',
        selector: selectorOf(a),
        inRaw: raw === null || (resolved !== null && raw.has(resolved)),
      };
    });
}

/**
 * Unique same-origin http(s) URLs of `links`, fragments removed, in page
 * order: the first `max` to check and how many more were left out.
 */
export function internalTargets(
  links: LinkFact[],
  origin: string,
  max: number,
): { urls: string[]; skipped: number } {
  const unique = new Set<string>();
  for (const link of links) {
    if (!isHttpUrl(link.href)) continue;
    const url = stripFragment(link.href);
    if (new URL(url).origin === origin) unique.add(url);
  }
  const all = [...unique];
  return { urls: all.slice(0, max), skipped: Math.max(0, all.length - max) };
}
