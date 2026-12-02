// ==============================================================
// Name:    checks/test-snapshot
// Goal:    Small hand-built snapshots and a fake text measure for unit
//          tests: a clean page with nothing to report, to change field
//          by field. Test code only; the extension never imports it.
// Exports: blankSnapshot, fakeCtx, ids, byId
// Depends: model/types, model/snapshot, checks/context
// ==============================================================
import type { TestResult } from '../model/types';
import type { DocFacts, FetchedText, PageSnapshot } from '../model/snapshot';
import type { CheckContext } from './context';

const URL_ = 'https://site.example/page';
const ORIGIN = 'https://site.example';

function docFacts(): DocFacts {
  return {
    titles: ['A clear page title about one topic | Site'],
    metaDescriptions: ['A description long enough to say what the page offers and why someone should open it today.'],
    robotsMeta: [],
    canonicals: [URL_],
    lang: 'en',
    h1: ['One topic'],
    wordCount: 500,
    linkCount: 1,
    internalLinkCount: 1,
    jsonLdCount: 0,
    jsonLdTypes: [],
    hreflangCount: 0,
  };
}

function missing(path: string): FetchedText {
  const url = `${ORIGIN}${path}`;
  return { url, status: 404, ok: false, finalUrl: url, redirected: false, contentType: 'text/html', text: null, truncated: false, bytes: 0 };
}

/** A text file served with 200. */
export function textFile(path: string, text: string): FetchedText {
  const url = `${ORIGIN}${path}`;
  return { url, status: 200, ok: true, finalUrl: url, redirected: false, contentType: 'text/plain', text, truncated: false, bytes: text.length };
}

/** A page with nothing to report, at https://site.example/page. */
export function blankSnapshot(): PageSnapshot {
  return {
    version: 1,
    url: URL_,
    origin: ORIGIN,
    title: 'A clear page title about one topic | Site',
    takenAt: Date.UTC(2026, 11, 2, 12, 0),
    browser: 'chrome',
    rendered: docFacts(),
    raw: { ok: true, status: 200, redirected: false, finalUrl: URL_, contentType: 'text/html', xRobotsTag: null, facts: docFacts() },
    robotsTxt: missing('/robots.txt'),
    llmsTxt: missing('/llms.txt'),
    llmsFullTxt: missing('/llms-full.txt'),
    headings: [{ level: 1, text: 'One topic', selector: 'h1' }],
    links: [
      { href: `${ORIGIN}/other`, text: 'Other', textSource: 'text', rel: [], internal: true, protocol: 'https:', selector: 'a', inRaw: true },
    ],
    linkStatus: { checked: [{ url: `${ORIGIN}/other`, status: 200, redirected: false, finalUrl: `${ORIGIN}/other` }], skipped: 0 },
    hreflang: [],
    jsonLd: [],
    text: { lang: 'en', text: '', source: 'main', truncated: false },
    contrast: { pairs: [{ fg: '#000000', bg: '#ffffff', large: false, count: 10, sample: 'Text', selectors: ['p'] }], checked: 10, skipped: 0 },
    perf: {
      navigationStatus: 200,
      ttfb: 100,
      fcp: 500,
      lcp: { value: 1000, selector: 'h1', tag: 'H1', url: null },
      cls: { value: 0, sources: [] },
      inp: { value: 50, selector: 'button', type: 'click' },
      interactions: 1,
      supported: { lcp: true, cls: true, inp: true },
    },
  };
}

/** Width = characters x font size x 0.45: Arial's average, close enough for tests. */
export const fakeCtx: CheckContext = {
  measureText: (text: string, font: string): number => text.length * parseFloat(font) * 0.45,
};

/** "id:status" of each result, for compact assertions. */
export function ids(results: readonly TestResult[]): string[] {
  return results.map((r) => `${r.id}:${r.status}`);
}

/** The result with this id; throws when it is missing, so the test fails clearly. */
export function byId(results: readonly TestResult[], id: string): TestResult {
  const found = results.find((r) => r.id === id);
  if (!found) throw new Error(`No result ${id} in ${results.map((r) => r.id).join(', ')}`);
  return found;
}
