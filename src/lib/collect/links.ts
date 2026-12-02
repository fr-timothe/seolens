// ==============================================================
// Name:    collect/links
// Goal:    The a[href] links of the live page with their text, rel and
//          whether the raw HTML has them; and the internal URLs whose
//          status the collector checks. Long hrefs are cut, so one page
//          cannot fill storage.session.
// Exports: MAX_LINKS, MAX_LINK_CHARS, MAX_HREF, TRUNCATED_MARK, capHref,
//          isTruncatedHref,
//          rawHrefs, readLinks, internalTargets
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
/**
 * Characters of href, text and selector kept for all links together
 * (2.5 million, about 5 MB as UTF-16): 5,000 links of 2,048 characters
 * would fill storage.session's 10 MB. Past it, later links are left out.
 */
export const MAX_LINK_CHARS = 2_500_000;
/** Characters of an href kept (2,048, the longest URL crawlers commonly take). */
export const MAX_HREF = 2048;
/**
 * Ends a cut href. A resolved http(s) URL never holds a raw "…" (the URL
 * parser percent-encodes it), so the mark cannot clash with a real href.
 */
export const TRUNCATED_MARK = '…';

/** `href`, cut to MAX_HREF characters with TRUNCATED_MARK last when longer. */
export function capHref(href: string): string {
  return href.length > MAX_HREF ? href.slice(0, MAX_HREF - 1) + TRUNCATED_MARK : href;
}

/** True when `href` was cut by capHref: it is not a real URL and must not be fetched. */
export function isTruncatedHref(href: string): boolean {
  return href.length === MAX_HREF && href.endsWith(TRUNCATED_MARK);
}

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
 * The links of `doc` (the live page at `pageUrl`), MAX_LINKS at most and
 * MAX_LINK_CHARS together, each href cut by capHref.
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
  const links: LinkFact[] = [];
  let chars = 0;
  for (const a of Array.from(doc.querySelectorAll('a[href]')).slice(0, MAX_LINKS)) {
    const attr = (a.getAttribute('href') ?? '').trim();
    const resolved = resolveUrl(attr, doc.baseURI || pageUrl);
    const parsed = resolved ? new URL(resolved) : null;
    const isScript = parsed?.protocol === 'javascript:';
    const href = isScript || !resolved ? attr : resolved;
    const link: LinkFact = {
      href: capHref(href),
      ...accessibleText(a),
      rel: relTokens(a),
      internal: parsed !== null && parsed.host === host && isHttpUrl(resolved!),
      protocol: parsed?.protocol ?? '',
      selector: selectorOf(a),
      inRaw: raw === null || (resolved !== null && raw.has(resolved)),
    };
    chars += link.href.length + link.text.length + link.selector.length;
    if (chars > MAX_LINK_CHARS) break;
    links.push(link);
  }
  return links;
}

/**
 * Unique same-origin http(s) URLs of `links`, fragments removed, in page
 * order: the first `max` to check and how many more were left out. Cut
 * hrefs are neither checked nor counted.
 */
export function internalTargets(
  links: LinkFact[],
  origin: string,
  max: number,
): { urls: string[]; skipped: number } {
  const unique = new Set<string>();
  for (const link of links) {
    if (!isHttpUrl(link.href) || isTruncatedHref(link.href)) continue;
    const url = stripFragment(link.href);
    if (new URL(url).origin === origin) unique.add(url);
  }
  const all = [...unique];
  return { urls: all.slice(0, max), skipped: Math.max(0, all.length - max) };
}
