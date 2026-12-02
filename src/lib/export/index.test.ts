// ==============================================================
// Name:    export/index.test
// Goal:    CSV quoting and the formula guard, file names, the JSON
//          envelope and the Markdown report, on the sample page.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { linksCsv, reportJson, reportMarkdown, testsCsv } from './index';
import { csvCell, csvTable } from './csv';
import { runChecks } from '../checks/index';
import { fakeCtx } from '../checks/test-snapshot';
import { sampleSnapshot } from '../fixtures/sample-snapshot';

const snapshot = sampleSnapshot();
const results = runChecks(snapshot, fakeCtx);

describe('csv', () => {
  test('cells are quoted when needed and formulas are neutralised', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a, "b"')).toBe('"a, ""b"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-1')).toBe("'-1");
    expect(csvCell(null)).toBe('');
    expect(csvCell(3)).toBe('3');
  });

  test('rows end with CRLF', () => {
    expect(csvTable(['A', 'B'], [['1', '2']])).toBe('A,B\r\n1,2\r\n');
  });
});

describe('exports of the sample page', () => {
  test('tests CSV has the header, one row per test and result words', () => {
    const file = testsCsv(snapshot, results);
    expect(file.name).toBe('seolens-www.brewlab.example-guides-cold-brew-2026-12-02.csv');
    expect(file.mime).toBe('text/csv');
    const lines = file.content.trimEnd().split('\r\n');
    expect(lines[0]).toBe('Section,Result,Test,Measure,Found,How to fix or tip');
    expect(file.content).toContain('Failed');
    expect(file.content).toContain('To improve');
    expect(file.content).toContain('Not checked');
  });

  test('links CSV lists every link with its status', () => {
    const file = linksCsv(snapshot);
    expect(file.name).toBe('seolens-www.brewlab.example-guides-cold-brew-2026-12-02-links.csv');
    expect(file.content.split('\r\n')[0]).toBe('Text,URL,Rel,Type,In raw HTML,Status');
    expect(file.content).toContain('redirected to https://www.brewlab.example/guides/grind-size-chart');
  });

  test('JSON holds the tool, the snapshot and the results', () => {
    const body = JSON.parse(reportJson(snapshot, results).content) as {
      tool: { name: string; version: string };
      snapshot: { url: string };
      results: unknown[];
    };
    expect(body.tool).toEqual({ name: 'SEOLens', version: '0.1.0' });
    expect(body.snapshot.url).toBe(snapshot.url);
    expect(body.results.length).toBe(results.length);
  });

  test('Markdown has the counts, the problems and the page-quality note', () => {
    const md = reportMarkdown(snapshot, results).content;
    expect(md).toStartWith('# SEOLens report: ');
    expect(md).toContain('- Results: 4 failed, 11 to improve, 2 not checked, 4 for information, 33 passed');
    expect(md).toContain('## Problems');
    expect(md).toContain('Page quality: how easy the page is to read, not how it ranks.');
  });

  test('a mono value with backtick runs keeps its code span whole', () => {
    const odd = results.map((r, i) => (i === 0 ? { ...r, found: 'a ` b `` c', mono: true } : r));
    expect(reportMarkdown(snapshot, odd).content).toContain('``` a ` b `` c ```');
  });
});
