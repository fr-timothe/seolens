// ==============================================================
// Name:    export/index
// Goal:    Turn a report into files: tests as CSV, links as CSV, the whole
//          report as JSON or Markdown. Pure: the UI downloads the strings.
// Exports: ExportFile, testsCsv, linksCsv, reportJson, reportMarkdown
// Depends: model/types, model/snapshot, export/csv, export/meta,
//          export/markdown
// ==============================================================
import { SECTION_NAMES } from '../model/types';
import type { TestResult } from '../model/types';
import type { LinkStatus, PageSnapshot } from '../model/snapshot';
import { csvTable } from './csv';
import { RESULT_WORDS, TOOL, exportFileName } from './meta';
import { markdownReport } from './markdown';

export interface ExportFile {
  /** "seolens-www.example-guides-cold-brew-2026-12-02.csv" */
  name: string;
  mime: string;
  content: string;
}

/** One row per test: section, result, test, measure, found, how to fix or tip. Never throws. */
export function testsCsv(snapshot: PageSnapshot, results: readonly TestResult[]): ExportFile {
  const rows = results.map((r) => [
    SECTION_NAMES[r.section],
    RESULT_WORDS[r.status],
    r.title,
    r.measure,
    r.found,
    r.fix,
  ]);
  return {
    name: exportFileName(snapshot, 'csv'),
    mime: 'text/csv',
    content: csvTable(['Section', 'Result', 'Test', 'Measure', 'Found', 'How to fix or tip'], rows),
  };
}

function statusWords(status: LinkStatus | undefined): string {
  if (!status) return 'Not checked';
  if (status.status === 0) return status.error ? `No answer (${status.error})` : 'No answer';
  return status.redirected ? `${status.status}, redirected to ${status.finalUrl}` : String(status.status);
}

/** One row per link: text, URL, rel, internal or external, in raw HTML, status. Never throws. */
export function linksCsv(snapshot: PageSnapshot): ExportFile {
  const known = new Map<string, LinkStatus>();
  for (const s of [...snapshot.linkStatus.checked, ...(snapshot.externalStatus ?? [])]) known.set(s.url, s);
  const rows = snapshot.links.map((l) => {
    const web = l.protocol === 'https:' || l.protocol === 'http:';
    return [
      l.text,
      l.href,
      l.rel.join(' '),
      l.internal ? 'Internal' : 'External',
      l.inRaw ? 'Yes' : 'No',
      web ? statusWords(known.get(l.href)) : '',
    ];
  });
  return {
    name: exportFileName(snapshot, 'csv').replace(/\.csv$/, '-links.csv'),
    mime: 'text/csv',
    content: csvTable(['Text', 'URL', 'Rel', 'Type', 'In raw HTML', 'Status'], rows),
  };
}

/** The snapshot and every result, with the tool and the export time. Never throws. */
export function reportJson(snapshot: PageSnapshot, results: readonly TestResult[]): ExportFile {
  const body = { tool: TOOL, generatedAt: new Date().toISOString(), snapshot, results };
  return { name: exportFileName(snapshot, 'json'), mime: 'application/json', content: JSON.stringify(body, null, 2) };
}

/** A readable report: summary, then problems with their fixes, then every section. Never throws. */
export function reportMarkdown(snapshot: PageSnapshot, results: readonly TestResult[]): ExportFile {
  return { name: exportFileName(snapshot, 'md'), mime: 'text/markdown', content: markdownReport(snapshot, results) };
}
