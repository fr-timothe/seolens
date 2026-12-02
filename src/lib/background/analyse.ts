// ==============================================================
// Name:    background/analyse
// Goal:    Analyse a tab: inject the collector and the perf script,
//          merge them into a PageSnapshot and store it as `tab:<id>`.
// Exports: browserName, analyseTab
// Depends: wxt/browser, background/inject, background/errors, storage,
//          collect/perf, model/snapshot, messaging/messages
// ==============================================================
import { browser } from 'wxt/browser';
import { EMPTY_PERF } from '../collect/perf';
import type { AnalyseResponse } from '../messaging/messages';
import type { PageSnapshot, StoredReport } from '../model/snapshot';
import { loadReport, saveReport } from '../storage';
import { failure, isRestrictedUrl, toFailure } from './errors';
import { runCollector, runPerf } from './inject';

/** The browser this build runs in. */
export function browserName(): PageSnapshot['browser'] {
  return import.meta.env.FIREFOX ? 'firefox' : 'chrome';
}

/**
 * Analyses `tabId` and stores the report. Keeps `skipped` and `selection`
 * of a stored report of the same URL. Never rejects: failures are returned.
 */
export async function analyseTab(tabId: number): Promise<AnalyseResponse> {
  let url: string | undefined;
  try {
    // tab.url is only there under the activeTab grant: no `tabs` permission.
    url = (await browser.tabs.get(tabId)).url;
    if (url && isRestrictedUrl(url)) {
      return failure('restricted-page', 'The browser does not let extensions read this page.');
    }
    const [page, perf] = await Promise.all([
      runCollector(tabId),
      runPerf(tabId).catch(() => ({ ...EMPTY_PERF })),
    ]);
    const snapshot: PageSnapshot = { ...page, browser: browserName(), perf };
    const previous = await loadReport(tabId);
    const report: StoredReport = { tabId, snapshot };
    if (previous && previous.snapshot.url === snapshot.url) {
      if (previous.skipped) report.skipped = previous.skipped;
      if (previous.selection !== undefined) report.selection = previous.selection;
    }
    await saveReport(report);
    return { ok: true, report };
  } catch (err) {
    return toFailure(err, url);
  }
}
