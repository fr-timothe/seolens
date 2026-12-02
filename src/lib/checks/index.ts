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
 * status first, then the section's own order. Ids are unique (the UI keys lists by
 * id). Never throws: a section that throws on unexpected page data gives one info
 * test with the error instead of breaking the whole report.
 */
export function runChecks(snapshot: PageSnapshot, ctx: CheckContext): TestResult[] {
  const rank = (r: TestResult): number => STATUS_ORDER.indexOf(r.status);
  const results = SECTIONS.flatMap((section) =>
    runSection(section, snapshot, ctx)
      .map((r, i) => ({ r, i }))
      .sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i)
      .map(({ r }) => r),
  );
  return uniqueIds(results);
}

function runSection(section: SectionId, snapshot: PageSnapshot, ctx: CheckContext): TestResult[] {
  try {
    return BY_SECTION[section](snapshot, ctx);
  } catch (error) {
    return [
      {
        id: `${section}.error`,
        section,
        status: 'info',
        title: 'This section could not be checked',
        says: 'SEOLens met page data it did not expect. The other sections are not affected.',
        found: error instanceof Error ? error.message : String(error),
      },
    ];
  }
}

/** Suffixes repeated ids with -2, -3… so keyed lists never see a duplicate. */
function uniqueIds(results: TestResult[]): TestResult[] {
  const seen = new Map<string, number>();
  return results.map((r) => {
    const n = (seen.get(r.id) ?? 0) + 1;
    seen.set(r.id, n);
    return n === 1 ? r : { ...r, id: `${r.id}-${n}` };
  });
}
