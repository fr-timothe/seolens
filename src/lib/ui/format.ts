// ==============================================================
// Name:    ui/format
// Goal:    Short, plain formats for the interface: counts, sizes, times,
//          URLs without their scheme.
// Exports: formatNumber, plural, formatBytes, formatAnalysed, displayUrl,
//          hostOf
// ==============================================================

const NUMBER = new Intl.NumberFormat('en-US');

/** "1,284". */
export function formatNumber(n: number): string {
  return NUMBER.format(n);
}

/** "1 test", "4 tests". */
export function plural(n: number, word: string, many = `${word}s`): string {
  return `${formatNumber(n)} ${n === 1 ? word : many}`;
}

/** "812 B", "2.4 kB", "1.9 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(1)} kB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** "Analysed at 14:32" the same day, else "Analysed on 2 Dec at 14:32", in the user's locale. */
export function formatAnalysed(takenAt: number, now: number = Date.now()): string {
  const date = new Date(takenAt);
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (new Date(now).toDateString() === date.toDateString()) return `Analysed at ${time}`;
  const day = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `Analysed on ${day} at ${time}`;
}

/** The URL without its scheme and root slash: "www.example.com/guides/a". Returns the input when it is not a web URL. */
export function displayUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return url;
    const path = u.pathname === '/' ? '' : u.pathname;
    return `${u.host}${path}${u.search}${u.hash}`;
  } catch {
    return url;
  }
}

/** The host of a URL, or the input when it is not a URL. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host || url;
  } catch {
    return url;
  }
}
