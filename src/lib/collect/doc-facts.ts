// ==============================================================
// Name:    collect/doc-facts
// Goal:    Read the DocFacts of one HTML document: the live DOM, or the
//          raw HTML parsed with DOMParser. Same code for both, so the
//          "raw vs rendered" tests compare like with like.
// Exports: readDocFacts, bodyText, relTokens, hreflangElements, jsonLdScripts,
//          jsonLdTypes
// Depends: collect/text, collect/url, model/snapshot
// ==============================================================
import type { DocFacts } from '../model/snapshot';
import { collapse, countWords } from './text';
import { resolveUrl } from './url';

/** link[rel=alternate][hreflang] elements of `doc`. */
export function hreflangElements(doc: Document): Element[] {
  return Array.from(doc.querySelectorAll('link[hreflang]')).filter((l) => relTokens(l).includes('alternate'));
}

const SKIP_TEXT = new Set(['script', 'style', 'template', 'noscript']);
const CRAWLER_META = /^(robots|[a-z-]*bot[a-z-]*)$/;

/** The rel tokens of an element, lowercased. */
export function relTokens(el: Element): string[] {
  return (el.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
}

/** Text of the body without script, style, template and noscript, as one string. */
export function bodyText(doc: Document): string {
  const out: string[] = [];
  const walk = (node: Node): void => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) out.push(child.nodeValue ?? '');
      else if (child.nodeType === 1 && !SKIP_TEXT.has((child as Element).localName)) {
        out.push(' ');
        walk(child);
      }
    }
  };
  if (doc.body) walk(doc.body);
  return out.join('');
}

/** script[type="application/ld+json"] elements, type matched case-insensitively. */
export function jsonLdScripts(doc: Document): HTMLScriptElement[] {
  return Array.from(doc.querySelectorAll('script[type]')).filter((s) =>
    (s.getAttribute('type') ?? '').trim().toLowerCase().startsWith('application/ld+json'),
  ) as HTMLScriptElement[];
}

/** @type of each top-level item of a parsed JSON-LD value, arrays and @graph flattened. */
export function jsonLdTypes(data: unknown): string[] {
  if (Array.isArray(data)) return data.flatMap(jsonLdTypes);
  if (!data || typeof data !== 'object') return [];
  const item = data as Record<string, unknown>;
  const own = item['@type'];
  const types = typeof own === 'string' ? [own] : Array.isArray(own) ? own.filter((t) => typeof t === 'string') : [];
  return [...types, ...jsonLdTypes(item['@graph'])];
}

function linkHrefs(doc: Document, rel: string, base: string): string[] {
  return Array.from(doc.querySelectorAll('link[rel][href]'))
    .filter((el) => relTokens(el).includes(rel))
    .map((el) => resolveUrl(el.getAttribute('href') ?? '', base))
    .filter((href): href is string => href !== null);
}

function isSvgTitle(el: Element): boolean {
  return el.closest('svg') !== null;
}

/**
 * Facts of `doc`. `baseUrl` resolves relative URLs (the page URL, or the
 * final URL of the raw response); a <base href> in the document wins.
 */
export function readDocFacts(doc: Document, baseUrl: string): DocFacts {
  const baseHref = doc.querySelector('base[href]')?.getAttribute('href');
  const base = (baseHref && resolveUrl(baseHref, baseUrl)) || baseUrl;
  const host = new URL(baseUrl).host;

  const anchors = Array.from(doc.querySelectorAll('a[href]'));
  const internalLinkCount = anchors.filter((a) => {
    const href = resolveUrl(a.getAttribute('href') ?? '', base);
    return href !== null && new URL(href).host === host;
  }).length;

  let types: string[] = [];
  const scripts = jsonLdScripts(doc);
  for (const script of scripts) {
    try {
      types = types.concat(jsonLdTypes(JSON.parse(script.textContent ?? '')));
    } catch {
      // Invalid JSON-LD is reported by the jsonLd blocks, not here.
    }
  }

  return {
    titles: Array.from(doc.querySelectorAll('title'))
      .filter((t) => !isSvgTitle(t))
      .map((t) => collapse(t.textContent ?? '')),
    metaDescriptions: Array.from(doc.querySelectorAll('meta[name]'))
      .filter((m) => m.getAttribute('name')!.trim().toLowerCase() === 'description')
      .map((m) => m.getAttribute('content') ?? ''),
    robotsMeta: Array.from(doc.querySelectorAll('meta[name]'))
      .map((m) => ({ name: m.getAttribute('name')!.trim().toLowerCase(), content: m.getAttribute('content') ?? '' }))
      .filter((m) => CRAWLER_META.test(m.name)),
    canonicals: linkHrefs(doc, 'canonical', base),
    lang: doc.documentElement?.getAttribute('lang') ?? null,
    h1: Array.from(doc.querySelectorAll('h1')).map((h) => collapse(h.textContent ?? '')),
    wordCount: countWords(bodyText(doc)),
    linkCount: anchors.length,
    internalLinkCount,
    jsonLdCount: scripts.length,
    jsonLdTypes: types,
    hreflangCount: hreflangElements(doc).length,
  };
}
