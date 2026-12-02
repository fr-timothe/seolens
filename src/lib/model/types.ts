// ==============================================================
// Name:    model/types
// Goal:    The shape of a test result and the report's structure:
//          categories, then sections, then tests. Every screen and
//          every export reads these types.
// Exports: Status, STATUS_ORDER, SectionId, CATEGORIES, SECTION_NAMES,
//          SECTIONS, PAGE_QUALITY, TestResult, TestAction, HighlightTarget
// ==============================================================

/**
 * The result of one test.
 * - fail: a problem to fix.
 * - warn: shown as "To improve", with a tip.
 * - lock: shown as "Not checked": the test needs access to another site.
 * - info: for information, neither good nor bad.
 * - pass: nothing to do.
 */
export type Status = 'fail' | 'warn' | 'lock' | 'info' | 'pass';

/** Worst first. A section takes the first status found among its tests. */
export const STATUS_ORDER: readonly Status[] = ['fail', 'warn', 'lock', 'info', 'pass'];

export type SectionId =
  | 'indexability'
  | 'raw-rendered'
  | 'hreflang'
  | 'ai-crawlers'
  | 'title-description'
  | 'headings'
  | 'structured-data'
  | 'links'
  | 'web-vitals'
  | 'readability'
  | 'contrast';

export interface Category {
  id: 'crawling' | 'content' | 'performance' | 'page-quality';
  name: string;
  sections: readonly SectionId[];
}

/** The sidebar, in order. */
export const CATEGORIES: readonly Category[] = [
  {
    id: 'crawling',
    name: 'Crawling and indexing',
    sections: ['indexability', 'raw-rendered', 'hreflang', 'ai-crawlers'],
  },
  {
    id: 'content',
    name: 'Content',
    sections: ['title-description', 'headings', 'structured-data', 'links'],
  },
  { id: 'performance', name: 'Performance', sections: ['web-vitals'] },
  { id: 'page-quality', name: 'Page quality', sections: ['readability', 'contrast'] },
];

export const SECTION_NAMES: Readonly<Record<SectionId, string>> = {
  indexability: 'Indexability',
  'raw-rendered': 'Raw HTML vs rendered',
  hreflang: 'hreflang',
  'ai-crawlers': 'AI crawlers and llms.txt',
  'title-description': 'Title and description',
  headings: 'Headings',
  'structured-data': 'Structured data',
  links: 'Links',
  'web-vitals': 'Core Web Vitals',
  readability: 'Readability',
  contrast: 'Text contrast',
};

/** Every section, in sidebar order. */
export const SECTIONS: readonly SectionId[] = CATEGORIES.flatMap((c) => c.sections);

/** How easy the page is to read. Shown everywhere as page quality, never as a ranking factor. */
export const PAGE_QUALITY: ReadonlySet<SectionId> = new Set<SectionId>(['readability', 'contrast']);

/** What "Show on page" draws in the page's tab. */
export type HighlightTarget =
  | { kind: 'links' }
  | { kind: 'elements'; selectors: string[]; caption: string }
  | { kind: 'off' };

/** A button under a test. */
export type TestAction =
  /** Asks the browser for these origins, then runs the follow-up check. Must run in the click handler. */
  | { kind: 'request-origins'; label: string; origins: string[]; purpose: 'hreflang' | 'external-links' }
  /** Hides a "Not checked" test from the problem counts of this report. */
  | { kind: 'skip'; label: string }
  /** Opens another page of the report. */
  | { kind: 'open-page'; label: string; page: SectionId | 'serp' }
  /** Switches to the page's tab and outlines these elements. */
  | { kind: 'show-on-page'; label: string; target: HighlightTarget }
  /** Copies text to the clipboard. */
  | { kind: 'copy'; label: string; text: string };

export interface TestResult {
  /** Stable id, "<section>.<name>", e.g. "indexability.canonical". Used for skips and exports. */
  id: string;
  section: SectionId;
  status: Status;
  /** What SEOLens found, as a short sentence: "Meta description gets cut". */
  title: string;
  /** The figure behind the result: "1,012 of 920 px", "HTTP 404", "CLS 0.18". */
  measure?: string;
  /** Why it matters. Shown on problems and on tests not checked. */
  says?: string;
  /** The value found on the page. */
  found?: string;
  /** `found` is code or a URL: shown in the mono face. */
  mono?: boolean;
  /** How to fix it (fail) or a tip (warn). For lock: why it needs access. */
  fix?: string;
  actions?: TestAction[];
}
