// ==============================================================
// Name:    checks/index
// Goal:    Run every test on a snapshot, in sidebar order.
// Exports: runChecks
// Depends: model/types, model/snapshot, checks/context, checks/sections/*
// ==============================================================
import { SECTIONS, STATUS_ORDER } from '../model/types';
import type { SectionId, TestResult } from '../model/types';
import type { PageSnapshot } from '../model/snapshot';
import type { CheckContext } from './context';
import { indexabilityChecks } from './sections/indexability';
import { rawRenderedChecks } from './sections/raw-rendered';
import { hreflangChecks } from './sections/hreflang';
import { aiCrawlerChecks } from './sections/ai-crawlers';
import { titleDescriptionChecks } from './sections/title-description';
import { headingsChecks } from './sections/headings';
import { structuredDataChecks } from './sections/structured-data';
import { linksChecks } from './sections/links';
import { webVitalsChecks } from './sections/web-vitals';
import { readabilityChecks } from './sections/readability';
import { contrastChecks } from './sections/contrast';

const BY_SECTION: Readonly<Record<SectionId, (s: PageSnapshot, ctx: CheckContext) => TestResult[]>> = {
  indexability: indexabilityChecks,
  'raw-rendered': rawRenderedChecks,
  hreflang: hreflangChecks,
  'ai-crawlers': aiCrawlerChecks,
  'title-description': titleDescriptionChecks,
  headings: headingsChecks,
  'structured-data': structuredDataChecks,
  links: linksChecks,
  'web-vitals': webVitalsChecks,
  readability: readabilityChecks,
  contrast: contrastChecks,
};

/**
 * Runs every test on `snapshot`. Pure: no browser API, no network.
 * Returns the results grouped by section in sidebar order; inside a section, worst
 * status first, then the section's own order. Never throws on a well-formed snapshot.
 */
export function runChecks(snapshot: PageSnapshot, ctx: CheckContext): TestResult[] {
  const rank = (r: TestResult): number => STATUS_ORDER.indexOf(r.status);
  return SECTIONS.flatMap((section) =>
    BY_SECTION[section](snapshot, ctx)
      .map((r, i) => ({ r, i }))
      .sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i)
      .map(({ r }) => r),
  );
}
