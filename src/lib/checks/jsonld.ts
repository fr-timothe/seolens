// ==============================================================
// Name:    checks/jsonld
// Goal:    Walk parsed JSON-LD: the top-level items of a block (arrays
//          and @graph flattened) and the @type names of an item.
// Exports: JsonObject, isObject, jsonLdItems, itemTypes, isTooLarge
// Depends: collect/json-ld, model/snapshot
// ==============================================================
import { TOO_LARGE } from '../collect/json-ld';
import type { JsonLdBlock } from '../model/snapshot';

export type JsonObject = Record<string, unknown>;

/** A plain JSON object (not an array, not null). */
export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Top-level items of a parsed block: the object itself, each array entry, each @graph entry. */
export function jsonLdItems(data: unknown): JsonObject[] {
  const roots = Array.isArray(data) ? data : [data];
  return roots.filter(isObject).flatMap((item) => {
    const graph = item['@graph'];
    return Array.isArray(graph) ? graph.filter(isObject) : [item];
  });
}

/** The @type names of an item, schema.org prefixes removed: ["Article"]. */
export function itemTypes(item: JsonObject): string[] {
  const raw = item['@type'];
  const list = Array.isArray(raw) ? raw : [raw];
  return list
    .filter((t): t is string => typeof t === 'string')
    .map((t) => t.replace(/^(?:https?:\/\/)?schema\.org\//, ''));
}

/** True when the collector parsed `block` but dropped its data as too large to keep: valid, not checked. */
export function isTooLarge(block: JsonLdBlock): boolean {
  return block.data === null && (block.error?.startsWith(TOO_LARGE) ?? false);
}
