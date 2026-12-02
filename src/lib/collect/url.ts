// ==============================================================
// Name:    collect/url
// Goal:    URL helpers shared by the collector and the report's remote
//          checks: resolve an href, drop the fragment, compare loosely.
// Exports: resolveUrl, stripFragment, sameUrlLoosely, isHttpUrl
// ==============================================================

/** The absolute URL of `href` against `base`, or null when it does not parse. */
export function resolveUrl(href: string, base: string): string | null {
  try {
    return new URL(href.trim(), base).href;
  } catch {
    return null;
  }
}

/** `url` without its #fragment. Returns the input unchanged when it does not parse. */
export function stripFragment(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return parsed.href;
  } catch {
    return url;
  }
}

/** True for http: and https: URLs. */
export function isHttpUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://');
}

/**
 * True when `a` and `b` name the same page: the fragment and a trailing
 * slash on the path are ignored. False when either does not parse.
 */
export function sameUrlLoosely(a: string, b: string): boolean {
  const norm = (value: string): string | null => {
    try {
      const url = new URL(value);
      url.hash = '';
      if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
        url.pathname = url.pathname.slice(0, -1);
      }
      return url.href;
    } catch {
      return null;
    }
  };
  const left = norm(a);
  return left !== null && left === norm(b);
}
