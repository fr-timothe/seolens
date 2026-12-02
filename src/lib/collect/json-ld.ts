// ==============================================================
// Name:    collect/json-ld
// Goal:    The JSON-LD blocks of the live page, parsed, and whether the
//          raw HTML has the same block. Capped in count and size, so one
//          page cannot fill storage.session.
// Exports: MAX_SOURCE, MAX_BLOCKS, MAX_DATA, TOO_LARGE, tooLargeError,
//          rawJsonLd, readJsonLd
// Depends: collect/doc-facts, model/snapshot
// ==============================================================
import type { JsonLdBlock } from '../model/snapshot';
import { jsonLdScripts } from './doc-facts';

/** Characters of a block's source kept in the snapshot (20 kB). */
export const MAX_SOURCE = 20_000;
/** Blocks kept; a page with more keeps the first ones. */
export const MAX_BLOCKS = 50;
/** Characters of a block's parsed data, serialised, kept (about 100 kB). */
export const MAX_DATA = 100_000;
/** Start of the `error` of a valid block whose data was too large to keep. */
export const TOO_LARGE = 'Too large to keep';

/** The `error` of a valid block whose serialised data has `chars` characters. */
export function tooLargeError(chars: number): string {
  return `${TOO_LARGE} (${Math.round(chars / 1000)} kB)`;
}

/** The trimmed text of each JSON-LD block of `doc`. */
export function rawJsonLd(doc: Document): Set<string> {
  return new Set(jsonLdScripts(doc).map((s) => (s.textContent ?? '').trim()));
}

/**
 * The first MAX_BLOCKS JSON-LD blocks of `doc`. `inRaw` is true when `raw`
 * holds the same trimmed text, and when the raw HTML could not be read
 * (`raw` null). Valid data over MAX_DATA is dropped: `data` null and
 * `error` from tooLargeError.
 */
export function readJsonLd(doc: Document, raw: Set<string> | null): JsonLdBlock[] {
  return jsonLdScripts(doc).slice(0, MAX_BLOCKS).map((script) => {
    const text = (script.textContent ?? '').trim();
    let data: unknown = null;
    let error: string | null = null;
    try {
      data = JSON.parse(text);
      const chars = JSON.stringify(data).length;
      if (chars > MAX_DATA) {
        data = null;
        error = tooLargeError(chars);
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    return { source: text.slice(0, MAX_SOURCE), data, error, inRaw: raw === null || raw.has(text) };
  });
}
