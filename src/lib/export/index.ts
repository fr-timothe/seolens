// ==============================================================
// Name:    export/index
// Goal:    Turn a report into files: tests as CSV, links as CSV, the whole
//          report as JSON or Markdown. Pure: the UI downloads the strings.
// Exports: ExportFile, testsCsv, linksCsv, reportJson, reportMarkdown
// Depends: model/types, model/snapshot
// ==============================================================
import type { TestResult } from '../model/types';
import type { PageSnapshot } from '../model/snapshot';

export interface ExportFile {
  /** "seolens-www.example-guides-cold-brew-2026-12-02.csv" */
  name: string;
  mime: string;
  content: string;
}

/** One row per test: section, result, test, measure, found, how to fix or tip. */
export function testsCsv(snapshot: PageSnapshot, results: readonly TestResult[]): ExportFile {
  void results;
  return { name: 'seolens.csv', mime: 'text/csv', content: snapshot.url }; // Stub.
}

/** One row per link: text, URL, rel, internal or external, in raw HTML, status. */
export function linksCsv(snapshot: PageSnapshot): ExportFile {
  return { name: 'seolens-links.csv', mime: 'text/csv', content: snapshot.url }; // Stub.
}

/** The snapshot and every result. */
export function reportJson(snapshot: PageSnapshot, results: readonly TestResult[]): ExportFile {
  return { name: 'seolens.json', mime: 'application/json', content: JSON.stringify({ snapshot, results }) };
}

/** A readable report: summary, then problems with their fixes, then every section. */
export function reportMarkdown(snapshot: PageSnapshot, results: readonly TestResult[]): ExportFile {
  void results;
  return { name: 'seolens.md', mime: 'text/markdown', content: `# ${snapshot.title}` }; // Stub.
}
