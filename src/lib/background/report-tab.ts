// ==============================================================
// Name:    background/report-tab
// Goal:    One report tab per analysed tab: open it next to its page (or
//          at the end), or focus the one already open on the asked page.
// Exports: reportUrl, openReportTab, forgetReportTab
// Depends: wxt/browser, settings, storage
// ==============================================================
import { browser } from 'wxt/browser';
import { loadSettings } from '../settings';
import { reportTabKey } from '../storage';

/** The report page URL for `tabId`, on `page` (a route such as "audit"). */
export function reportUrl(base: string, tabId: number, page?: string): string {
  return `${base}?tab=${tabId}${page ? `#/${page}` : ''}`;
}

async function storedReportTab(tabId: number): Promise<number | null> {
  const key = reportTabKey(tabId);
  const found = await browser.storage.session.get(key);
  const id = found[key];
  return typeof id === 'number' ? id : null;
}

async function focusTab(tabId: number, windowId: number, url?: string): Promise<void> {
  await browser.tabs.update(tabId, url ? { active: true, url } : { active: true });
  await browser.windows.update(windowId, { focused: true });
}

/**
 * Focuses the report of `tabId`, moved to `page` when given, or opens it.
 * Rejects when the page's tab is gone and no report is open.
 */
export async function openReportTab(tabId: number, page?: string): Promise<void> {
  const url = reportUrl(browser.runtime.getURL('/report.html'), tabId, page);
  const existing = await storedReportTab(tabId);
  if (existing !== null) {
    try {
      const tab = await browser.tabs.get(existing);
      await focusTab(existing, tab.windowId, page ? url : undefined);
      return;
    } catch {
      // The report tab was closed without its key being dropped: open a new one.
    }
  }
  const pageTab = await browser.tabs.get(tabId);
  const { reportPosition } = await loadSettings();
  const created = await browser.tabs.create({
    url,
    windowId: pageTab.windowId,
    openerTabId: tabId,
    ...(reportPosition === 'next-to-page' ? { index: pageTab.index + 1 } : {}),
  });
  if (created.id !== undefined) {
    await browser.storage.session.set({ [reportTabKey(tabId)]: created.id });
  }
  await browser.windows.update(pageTab.windowId, { focused: true });
}

/**
 * Drops every `report:<id>` key that points at the closed tab
 * `reportTabId`. Resolves with the ids of the page tabs it reported on.
 */
export async function forgetReportTab(reportTabId: number): Promise<number[]> {
  const all = await browser.storage.session.get(null);
  const keys = Object.keys(all).filter((key) => key.startsWith('report:') && all[key] === reportTabId);
  if (keys.length) await browser.storage.session.remove(keys);
  return keys.map((key) => Number(key.slice('report:'.length)));
}
