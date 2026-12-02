// ==============================================================
// Name:    origin-pattern
// Goal:    The match pattern SEOLens asks permissions.request for, one
//          per site. Pure, shared by the tests (their actions) and the
//          report (merging results after the user allowed a site).
// Exports: originPattern
// ==============================================================

/**
 * "https://de.example/*" for any URL or origin on that site. The port is left
 * out: Firefox rejects match patterns with a port, and a pattern without one
 * covers every port in both browsers. Throws on a string that is not a URL.
 */
export function originPattern(url: string): string {
  const { protocol, hostname } = new URL(url);
  return `${protocol}//${hostname}/*`;
}
