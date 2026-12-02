// ==============================================================
// Name:    messaging/api
// Goal:    Typed calls from extension pages (popup, report) to the
//          background. The background does the work, so it finishes even
//          when the popup closes early.
// Exports: analyse, openReport, highlight, measurePerf
// Depends: wxt/browser, messaging/messages
// ==============================================================
import { browser } from 'wxt/browser';
import type { HighlightTarget } from '../model/types';
import type { ActionResponse, AnalyseResponse, BgRequest, PerfResponse } from './messages';

function send<T>(request: BgRequest): Promise<T> {
  return browser.runtime.sendMessage(request) as Promise<T>;
}

/** Analyses the tab. Resolves with the stored report, or a failure with its reason. */
export function analyse(tabId: number): Promise<AnalyseResponse> {
  return send<AnalyseResponse>({ type: 'analyse', tabId });
}

/** Opens or focuses the report tab of `tabId`, on `page` (a route such as "audit"). */
export function openReport(tabId: number, page?: string): Promise<ActionResponse> {
  return send<ActionResponse>({ type: 'open-report', tabId, page });
}

/** Draws marks on the page's tab, or removes them. */
export function highlight(tabId: number, target: HighlightTarget): Promise<ActionResponse> {
  return send<ActionResponse>({ type: 'highlight', tabId, target });
}

/** Reads the Core Web Vitals of the page again. */
export function measurePerf(tabId: number): Promise<PerfResponse> {
  return send<PerfResponse>({ type: 'measure-perf', tabId });
}
