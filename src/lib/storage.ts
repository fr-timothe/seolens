// ==============================================================
// Name:    storage
// Goal:    Per-tab reports in storage.session: `tab:<id>` holds the
//          StoredReport, `report:<id>` the id of the report tab showing it.
//          Cleared when the browser restarts.
// Exports: tabKey, reportTabKey, loadReport, saveReport, deleteReport,
//          onReportChange
// Depends: wxt/browser, model/snapshot
// ==============================================================
import { browser } from 'wxt/browser';
import type { StoredReport } from './model/snapshot';

export const tabKey = (tabId: number): string => `tab:${tabId}`;
export const reportTabKey = (tabId: number): string => `report:${tabId}`;

/** The stored report of a page's tab, or null. */
export async function loadReport(tabId: number): Promise<StoredReport | null> {
  const key = tabKey(tabId);
  const found = await browser.storage.session.get(key);
  return (found[key] as StoredReport | undefined) ?? null;
}

export async function saveReport(report: StoredReport): Promise<void> {
  await browser.storage.session.set({ [tabKey(report.tabId)]: report });
}

export async function deleteReport(tabId: number): Promise<void> {
  await browser.storage.session.remove([tabKey(tabId), reportTabKey(tabId)]);
}

/** Calls `listener` when the report of `tabId` changes. Returns the function that stops listening. */
export function onReportChange(
  tabId: number,
  listener: (report: StoredReport | null) => void,
): () => void {
  const key = tabKey(tabId);
  const handler = (changes: Record<string, { newValue?: unknown }>, area: string): void => {
    if (area === 'session' && key in changes) {
      listener((changes[key]?.newValue as StoredReport | undefined) ?? null);
    }
  };
  browser.storage.onChanged.addListener(handler);
  return () => browser.storage.onChanged.removeListener(handler);
}
