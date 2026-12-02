// ==============================================================
// Name:    checks/robots-directives
// Goal:    Read robots meta content and the X-Robots-Tag header into
//          directives per crawler, as Google documents them.
// Exports: Directives, parseDirectives, parseXRobotsTag, blocksIndex,
//          blocksFollow, GOOGLE_AGENTS
// ==============================================================

/** Lowercased directive names: "noindex", "nofollow", "max-snippet". */
export type Directives = Set<string>;

/** Names that apply to Google: the generic ones and Googlebot's own. */
export const GOOGLE_AGENTS: ReadonlySet<string> = new Set(['robots', 'googlebot']);

/** Directives that take a value after a colon, so "max-snippet: 20" is not a user agent. */
const VALUED = new Set(['max-snippet', 'max-image-preview', 'max-video-preview', 'unavailable_after']);

/** "noindex, Follow" -> {"noindex", "follow"}. */
export function parseDirectives(content: string): Directives {
  return new Set(
    content
      .split(',')
      .map((d) => d.trim().toLowerCase().split(':')[0]?.trim() ?? '')
      .filter((d) => d.length > 0),
  );
}

/**
 * X-Robots-Tag value(s) as {agent, directives}. A "name: directive" part starts a crawler's
 * own list; directives before any name apply to every crawler (agent "robots").
 * https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
 */
export function parseXRobotsTag(header: string): { agent: string; directives: Directives }[] {
  const out: { agent: string; directives: Directives }[] = [];
  let current: { agent: string; directives: Directives } | null = null;
  for (const part of header.split(',')) {
    const text = part.trim();
    if (!text) continue;
    const m = /^([^:\s]+)\s*:\s*(.+)$/.exec(text);
    if (m && m[1] && m[2] && !VALUED.has(m[1].toLowerCase())) {
      current = { agent: m[1].toLowerCase(), directives: parseDirectives(m[2]) };
      out.push(current);
      continue;
    }
    if (!current) {
      current = { agent: 'robots', directives: new Set() };
      out.push(current);
    }
    for (const d of parseDirectives(text)) current.directives.add(d);
  }
  return out;
}

/** noindex, or none (noindex and nofollow). */
export function blocksIndex(d: Directives): boolean {
  return d.has('noindex') || d.has('none');
}

/** nofollow, or none. */
export function blocksFollow(d: Directives): boolean {
  return d.has('nofollow') || d.has('none');
}
