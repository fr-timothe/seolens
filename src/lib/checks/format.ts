// ==============================================================
// Name:    checks/format
// Goal:    The small text formats every test writes the same way:
//          numbers, durations, sizes, plurals, quotes, HTTP reasons.
// Exports: num, plural, ms, bytes, quoted, shorten, joinWords,
//          httpStatusText, pathOf
// ==============================================================

/** "1,284": English digit grouping. */
export function num(n: number): string {
  return n.toLocaleString('en-US');
}

/** "1 link", "35 links"; `many` for irregular plurals. */
export function plural(n: number, one: string, many: string = `${one}s`): string {
  return `${num(n)} ${n === 1 ? one : many}`;
}

/** "380 ms" under a second, "2.1 s" above. */
export function ms(value: number): string {
  return value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(1)} s`;
}

/** "370 B", "2.4 kB", "1.2 MB" (powers of 1000). */
export function bytes(n: number): string {
  if (n < 1000) return `${n} B`;
  if (n < 1_000_000) return `${(n / 1000).toFixed(1)} kB`;
  return `${(n / 1_000_000).toFixed(1)} MB`;
}

/** Text in curly quotes: “Straining”. */
export function quoted(text: string): string {
  return `“${text}”`;
}

/** `text` cut at `max` characters with an ellipsis. */
export function shorten(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** "a", "a and b", "a, b and c". */
export function joinWords(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const REASONS: Readonly<Record<number, string>> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  301: 'Moved Permanently',
  302: 'Found',
  304: 'Not Modified',
  307: 'Temporary Redirect',
  308: 'Permanent Redirect',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  410: 'Gone',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

/** "200 OK", "404 Not Found", or the bare code when the reason is not listed. */
export function httpStatusText(code: number): string {
  const reason = REASONS[code];
  return reason ? `${code} ${reason}` : String(code);
}

/** The path and query of `url` ("/guides/cold-brew?x=1"); the input itself when it is not a URL. */
export function pathOf(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}
