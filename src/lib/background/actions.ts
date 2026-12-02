// ==============================================================
// Name:    background/actions
// Goal:    The user's calls on a page, as the router, the menus, the
//          commands and the toolbar run them: analyse then open the
//          report, show marks on the page and switch to it. A failed
//          call shows on the toolbar icon of its tab.
// Exports: analyseAndOpen, showOnPage, toggleLinks
// Depends: wxt/browser, background/analyse, background/inject, background/badge,
//          background/report-tab, background/errors, messaging/messages
// ==============================================================
import { browser } from 'wxt/browser';
import type { ActionResponse, AnalyseResponse } from '../messaging/messages';
import type { HighlightTarget } from '../model/types';
import { analyseTab } from './analyse';
import { showFailure } from './badge';
import { toFailure } from './errors';
import { runHighlight } from './inject';
import { openReportTab } from './report-tab';

/**
 * Analyses `tabId`, lets `before` adjust the stored report, then opens the
 * report on `page`. Resolves with the analysis; the report opens only on
 * success. A failure, of either step, is shown on the tab's toolbar icon.
 */
export async function analyseAndOpen(
  tabId: number,
  page?: string,
  before?: (report: Extract<AnalyseResponse, { ok: true }>['report']) => Promise<void>,
): Promise<AnalyseResponse> {
  const result = await analyseTab(tabId);
  if (!result.ok) {
    console.warn(`SEOLens could not analyse tab ${tabId}: ${result.code}, ${result.message}`);
    await showFailure(tabId, result);
    return result;
  }
  try {
    if (before) await before(result.report);
    await openReportTab(tabId, page);
  } catch (err) {
    console.warn('SEOLens could not open the report', err);
    await showFailure(tabId, toFailure(err));
  }
  return result;
}

/** Draws `target` on the page of `tabId` and switches to that tab, unless the target is off. */
export async function showOnPage(tabId: number, target: HighlightTarget): Promise<ActionResponse> {
  let url: string | undefined;
  try {
    const tab = await browser.tabs.get(tabId);
    url = tab.url;
    await runHighlight(tabId, target);
    if (target.kind !== 'off') {
      await browser.tabs.update(tabId, { active: true });
      await browser.windows.update(tab.windowId, { focused: true });
    }
    return { ok: true };
  } catch (err) {
    return toFailure(err, url);
  }
}

/**
 * Shows link highlighting on the page of `tabId`, or removes it when
 * shown. A failure is shown on the tab's toolbar icon and resolved.
 */
export async function toggleLinks(tabId: number): Promise<ActionResponse> {
  try {
    await runHighlight(tabId, { kind: 'links' }, true);
    return { ok: true };
  } catch (err) {
    const result = toFailure(err);
    await showFailure(tabId, result);
    return result;
  }
}
