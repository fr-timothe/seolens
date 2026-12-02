// ==============================================================
// Name:    collect/text
// Goal:    Small text helpers for the collector: collapse whitespace,
//          cut to a length, count words.
// Exports: collapse, clip, countWords
// ==============================================================

/** `text` with runs of whitespace turned into one space, trimmed. */
export function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** `text` collapsed and cut to at most `max` characters. */
export function clip(text: string, max: number): string {
  const flat = collapse(text);
  return flat.length > max ? flat.slice(0, max) : flat;
}

/** Number of words in `text`: runs of letters or digits, apostrophes and hyphens inside. */
export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length ?? 0;
}
