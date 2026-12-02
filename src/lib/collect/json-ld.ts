// ==============================================================
// Name:    collect/json-ld
// Goal:    The JSON-LD blocks of the live page, parsed, and whether the
//          raw HTML has the same block.
// Exports: MAX_SOURCE, rawJsonLd, readJsonLd
// Depends: collect/doc-facts, model/snapshot
// ==============================================================
import type { JsonLdBlock } from '../model/snapshot';
import { jsonLdScripts } from './doc-facts';

/** Characters of a block's source kept in the snapshot (20 kB). */
export const MAX_SOURCE = 20_000;

/** The trimmed text of each JSON-LD block of `doc`. */
export function rawJsonLd(doc: Document): Set<string> {
  return new Set(jsonLdScripts(doc).map((s) => (s.textContent ?? '').trim()));
}

/**
 * The JSON-LD blocks of `doc`. `inRaw` is true when `raw` holds the same
 * trimmed text, and when the raw HTML could not be read (`raw` null).
 */
export function readJsonLd(doc: Document, raw: Set<string> | null): JsonLdBlock[] {
  return jsonLdScripts(doc).map((script) => {
    const text = (script.textContent ?? '').trim();
    let data: unknown = null;
    let error: string | null = null;
    try {
      data = JSON.parse(text);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    return { source: text.slice(0, MAX_SOURCE), data, error, inRaw: raw === null || raw.has(text) };
  });
}
