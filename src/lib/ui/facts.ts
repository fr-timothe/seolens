// ==============================================================
// Name:    ui/facts
// Goal:    The "This page" lines of the Overview, read straight from the
//          snapshot: HTTP status, indexable, canonical, language, words,
//          links and structured data types. Facts, not verdicts: the
//          tests judge them.
// Exports: PageFact, pageFacts, canonicalTarget, isNoindex
// Depends: model/snapshot, ui/format
// ==============================================================
import type { PageSnapshot } from '../model/snapshot';
import { formatNumber } from './format';

export interface PageFact {
  label: string;
  value: string;
}

/** True when a robots directive (meta or X-Robots-Tag) contains noindex or none. */
export function isNoindex(directives: readonly string[]): boolean {
  return directives.some((d) => /(^|[\s,:])(noindex|none)(\s|,|$)/i.test(d));
}

/** Where the canonical points: "Points to itself", "Another URL", "Several tags" or "Missing". */
export function canonicalTarget(snapshot: PageSnapshot): string {
  const [first, ...rest] = snapshot.rendered.canonicals;
  if (first === undefined) return 'Missing';
  if (rest.some((c) => c !== first)) return 'Several tags';
  const strip = (url: string): string => url.replace(/#.*$/, '');
  return strip(first) === strip(snapshot.url) ? 'Points to itself' : 'Another URL';
}

/** The facts shown under "This page", in order. */
export function pageFacts(snapshot: PageSnapshot): PageFact[] {
  const { rendered, raw } = snapshot;
  const status = raw.status || snapshot.perf.navigationStatus || 0;
  const directives = rendered.robotsMeta
    .filter((m) => m.name === 'robots' || m.name === 'googlebot')
    .map((m) => m.content);
  if (raw.xRobotsTag) directives.push(raw.xRobotsTag);
  const okStatus = status === 0 || (status >= 200 && status < 300);
  const types = [...new Set(rendered.jsonLdTypes)];

  return [
    { label: 'HTTP status', value: status ? String(status) : 'Unknown' },
    { label: 'Indexable', value: okStatus && !isNoindex(directives) ? 'Yes' : 'No' },
    { label: 'Canonical', value: canonicalTarget(snapshot) },
    { label: 'Language', value: rendered.lang ?? 'Not set' },
    { label: 'Words', value: formatNumber(rendered.wordCount) },
    { label: 'Links', value: formatNumber(rendered.linkCount) },
    { label: 'Structured data', value: types.length ? types.join(', ') : 'None' },
  ];
}
