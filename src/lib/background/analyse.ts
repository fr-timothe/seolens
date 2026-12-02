// ==============================================================
// Name:    background/analyse
// Goal:    Analyse a tab: inject the collector and the perf script,
//          merge them into a PageSnapshot and store it as `tab:<id>`.
// Exports: browserName, analyseTab
// Depends: wxt/browser, background/inject, background/errors,
//          background/evict, background/badge, storage, collect/perf, model/snapshot,
//          messaging/messages
// ==============================================================
import { browser } from 'wxt/browser';
import { EMPTY_PERF } from '../collect/perf';
import type { AnalyseResponse } from '../messaging/messages';
import type { PageSnapshot, StoredReport } from '../model/snapshot';
import { loadReport, saveReport } from '../storage';
import { clearFailure } from './badge';
import { failure, isRestrictedUrl, toFailure } from './errors';
import { freeSpaceFor, isQuotaError } from './evict';
import { runCollector, runPerf } from './inject';

/** The browser this build runs in. */
export function browserName(): PageSnapshot['browser'] {
  return import.meta.env.FIREFOX ? 'firefox' : 'chrome';
}

/** Saves `report`; on a quota error, frees room from other tabs' reports and tries once more. */
async function saveWithRoom(report: StoredReport): Promise<void> {
  try {
    await saveReport(report);
  } catch (err) {
    if (!isQuotaError(err)) throw err;
    await freeSpaceFor(report);
    await saveReport(report);
  }
}

/**
 * Analyses `tabId` and stores the report. Keeps `skipped` of a stored
 * report of the same URL; drops `selection`, which only the readability
 * menu sets, after its own analysis. A success clears the tab's failure
 * badge. Never rejects: failures are returned.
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
    if (previous?.skipped && previous.snapshot.url === snapshot.url) report.skipped = previous.skipped;
    await saveWithRoom(report);
    await clearFailure(tabId);
    return { ok: true, report };
  } catch (err) {
    return toFailure(err, url);
  }
}
