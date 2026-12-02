// ==============================================================
// Name:    background/tab-events
// Goal:    Keep storage.session in step with the tabs: mark a report
//          stale when its page navigates, delete it when the page closes,
//          drop the report tab's key and the page's in-page layer when the
//          report closes. A page that loads loses its failure badge.
// Exports: onTabUpdated, onTabRemoved
// Depends: storage, background/report-tab, background/badge,
//          background/inject
// ==============================================================
import { deleteReport, loadReport, saveReport } from '../storage';
import { clearFailure } from './badge';
import { removeHighlight } from './inject';
import { forgetReportTab } from './report-tab';

/** tabs.onUpdated: a page that starts loading makes its report stale and loses its failure badge. */
export async function onTabUpdated(tabId: number, change: { status?: string }): Promise<void> {
  if (change.status !== 'loading') return;
  await clearFailure(tabId);
  const report = await loadReport(tabId);
  if (report && !report.stale) await saveReport({ ...report, stale: true });
}

/**
 * tabs.onRemoved: forget the closed tab, as a page and as a report. A
 * closed report also removes the in-page layer from its page, when the
 * activeTab grant still allows it.
 */
export async function onTabRemoved(tabId: number): Promise<void> {
  const [, pageTabs] = await Promise.all([deleteReport(tabId), forgetReportTab(tabId)]);
  await Promise.all(pageTabs.map((pageTabId) => removeHighlight(pageTabId).catch(() => false)));
}
