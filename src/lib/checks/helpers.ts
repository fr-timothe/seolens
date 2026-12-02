// ==============================================================
// Name:    checks/helpers
// Goal:    Helpers the report's evidence panels share with the tests, so a
//          panel and its tests always agree. Signatures are a contract
//          between the tests and the UI; bodies may change.
// Exports: AiCrawlerRow, aiCrawlerTable, ReadabilityStats, readabilityStats,
//          contrastRatio, formatRatio, contrastThreshold, Rating, MetricId,
//          CWV_THRESHOLDS, rate
// Depends: model/snapshot, checks/ai-bots, checks/readability-text
// ==============================================================
import type { PageSnapshot } from '../model/snapshot';
import { computeAiCrawlerTable } from './ai-bots';
import { computeReadability } from './readability-text';

// --- AI crawlers --------------------------------------------------------------------------------

export interface AiCrawlerRow {
  /** User-agent token: "GPTBot". */
  bot: string;
  /** Who runs it: "OpenAI". */
  company: string;
  /** robots.txt disallows the analysed page for this bot. */
  blocked: boolean;
  /** Why, in words: "Line 5: Disallow: /", "No group of its own, follows *", "No robots.txt". */
  rule: string;
}

/** One row per known AI crawler, from the snapshot's robots.txt and the page's path. */
export function aiCrawlerTable(snapshot: PageSnapshot): AiCrawlerRow[] {
  return computeAiCrawlerTable(snapshot);
}

// --- Readability --------------------------------------------------------------------------------

export interface ReadabilityStats {
  words: number;
  sentences: number;
  avgSentenceWords: number;
  /** Sentences over 25 words, longest first. */
  longSentences: string[];
  /** Reading ease, or null when the language has no formula here. */
  score: number | null;
  /** The formula used: Flesch reading ease (English), Kandel and Moles (French). */
  scale: 'flesch' | 'kandel-moles' | null;
}

/** Statistics of `text` (blocks separated by "\n"), with the formula for `lang` ("en", "fr-FR"...). */
export function readabilityStats(text: string, lang: string | null): ReadabilityStats {
  return computeReadability(text, lang);
}

// --- Contrast (WCAG 2.2) ------------------------------------------------------------------------

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two "#rrggbb" colours, from 1 to 21. */
export function contrastRatio(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** "4.4:1": rounded down, so 4.47 never shows as 4.5. */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`;
}

/** The AA minimum: 3 for large text, 4.5 otherwise. */
export function contrastThreshold(large: boolean): number {
  return large ? 3 : 4.5;
}

// --- Core Web Vitals ----------------------------------------------------------------------------

export type Rating = 'good' | 'needs-improvement' | 'poor';
export type MetricId = 'lcp' | 'cls' | 'inp' | 'fcp' | 'ttfb';

/** web.dev thresholds: good up to the first value, poor above the second. ms, CLS unitless. */
export const CWV_THRESHOLDS: Readonly<Record<MetricId, readonly [number, number]>> = {
  lcp: [2500, 4000],
  cls: [0.1, 0.25],
  inp: [200, 500],
  fcp: [1800, 3000],
  ttfb: [800, 1800],
};

/** The web.dev rating of `value` for `metric`: good, needs improvement or poor. */
export function rate(metric: MetricId, value: number): Rating {
  const [good, poor] = CWV_THRESHOLDS[metric];
  return value <= good ? 'good' : value <= poor ? 'needs-improvement' : 'poor';
}
