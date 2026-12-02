// ==============================================================
// Name:    collect/collect-page
// Goal:    Everything the collector returns for the current page: the
//          live DOM, the raw HTML, the origin's text files and the status
//          of internal links and same-origin hreflang alternates. Runs in
//          the page (isolated world); uses no extension API. Requests stay
//          on the page's origin and none starts after the network budget.
// Exports: CollectedPage, MAX_LINK_CHECKS, collectPage
// Depends: collect/*, model/snapshot
// ==============================================================
import type { PageSnapshot } from '../model/snapshot';
import { deadlineFrom } from './budget';
import { readContrast } from './contrast';
import { readDocFacts } from './doc-facts';
import { fetchRawPage } from './fetch-page';
import { fetchTextFile } from './fetch-text';
import { readHeadings } from './headings';
import { readHreflang, sameOriginToCheck } from './hreflang';
import { readJsonLd, rawJsonLd } from './json-ld';
import { internalTargets, rawHrefs, readLinks } from './links';
import { readMainText } from './main-text';
import { createSelectorBuilder } from './selector';
import { checkSameOriginAlternates, checkSameOriginLinks } from './status';
import { isVisible } from './visible';

/** A snapshot without what the background adds: the browser and the MAIN-world perf facts. */
export type CollectedPage = Omit<PageSnapshot, 'perf' | 'browser'>;

/** Internal URLs whose status is checked. */
export const MAX_LINK_CHECKS = 100;

/** Reads the page in `doc` (the live document). Never rejects for a failed request. */
export async function collectPage(doc: Document = document): Promise<CollectedPage> {
  const url = doc.location.href;
  const origin = doc.location.origin;
  const takenAt = Date.now();
  const deadline = deadlineFrom(takenAt);

  // Requests first, so they run while the DOM is read.
  const rawPromise = fetchRawPage(url, deadline);
  const files = Promise.all(
    ['/robots.txt', '/llms.txt', '/llms-full.txt'].map((path) => fetchTextFile(origin + path, deadline)),
  );

  const selectorOf = createSelectorBuilder(doc);
  const rendered = readDocFacts(doc, url);
  const headings = readHeadings(doc, selectorOf);
  const hreflang = readHreflang(doc, url);
  const text = readMainText(doc, isVisible);
  const contrast = readContrast(doc, isVisible, selectorOf);

  const { raw, doc: rawDoc } = await rawPromise;
  const base = raw.finalUrl || url;
  const links = readLinks(doc, url, rawDoc ? rawHrefs(rawDoc, base) : null, selectorOf);
  const jsonLd = readJsonLd(doc, rawDoc ? rawJsonLd(rawDoc) : null);

  const targets = internalTargets(links, origin, MAX_LINK_CHECKS);
  const toCheck = sameOriginToCheck(hreflang);
  const [status, alternates, [robotsTxt, llmsTxt, llmsFullTxt]] = await Promise.all([
    checkSameOriginLinks(targets.urls, deadline),
    checkSameOriginAlternates(toCheck.map((i) => hreflang[i]!), url, deadline),
    files,
  ]);
  toCheck.forEach((index, n) => {
    hreflang[index] = alternates[n]!;
  });

  return {
    version: 1,
    url,
    origin,
    title: doc.title,
    takenAt,
    rendered,
    raw,
    robotsTxt: robotsTxt!,
    llmsTxt: llmsTxt!,
    llmsFullTxt: llmsFullTxt!,
    headings,
    links,
    linkStatus: { checked: status.checked, skipped: targets.skipped + status.unchecked },
    hreflang,
    jsonLd,
    text,
    contrast,
  };
}
