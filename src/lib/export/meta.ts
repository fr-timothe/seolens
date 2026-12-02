// ==============================================================
// Name:    export/meta
// Goal:    What every export shares: the tool's name and version, the
//          words for each result, and the file name of a report.
// Exports: TOOL, RESULT_WORDS, exportFileName, localDate
// Depends: model/types, model/snapshot
// ==============================================================
import type { Status } from '../model/types';
import type { PageSnapshot } from '../model/snapshot';

/** Keep the version in step with package.json and the manifest. */
export const TOOL = { name: 'SEOLens', version: '0.1.0' } as const;

/** How a result reads in files: the report's own words. */
export const RESULT_WORDS: Readonly<Record<Status, string>> = {
  fail: 'Failed',
  warn: 'To improve',
  lock: 'Not checked',
  info: 'For information',
  pass: 'Passed',
};

/** "2026-12-02" for `ms`, in the browser's time zone. */
export function localDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * "seolens-<host>-<path slug>-<yyyy-mm-dd>.<ext>"; the slug is left out for the home page.
 * Falls back to "page" as the host when the snapshot URL does not parse.
 */
export function exportFileName(snapshot: PageSnapshot, ext: string): string {
  let host = 'page';
  let slug = '';
  try {
    const u = new URL(snapshot.url);
    host = u.host.replace(/[^a-z0-9.-]+/gi, '-');
    slug = decodeURIComponent(u.pathname)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/, '');
  } catch {
    // Keep the fallbacks.
  }
  return ['seolens', host, slug, localDate(snapshot.takenAt)].filter(Boolean).join('-') + `.${ext}`;
}
