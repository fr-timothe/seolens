// ==============================================================
// Name:    background/router
// Goal:    Answer the BgRequest messages of the popup, the report and the
//          in-page banner with their response types.
// Exports: BgResponse, handleRequest, isBgRequest
// Depends: background/*, messaging/messages
// ==============================================================
import type { ActionResponse, AnalyseResponse, BgRequest, PerfResponse } from '../messaging/messages';
import { showOnPage } from './actions';
import { analyseTab } from './analyse';
import { failure, toFailure } from './errors';
import { runPerf } from './inject';
import { openReportTab } from './report-tab';

export type BgResponse = AnalyseResponse | ActionResponse | PerfResponse;

const TYPES = new Set<BgRequest['type']>(['analyse', 'open-report', 'highlight', 'measure-perf', 'back-to-report']);

/** True when `value` looks like a BgRequest (its type is known). */
export function isBgRequest(value: unknown): value is BgRequest {
  return typeof value === 'object' && value !== null && TYPES.has((value as { type: BgRequest['type'] }).type);
}

async function openReport(tabId: number, page?: string): Promise<ActionResponse> {
  try {
    await openReportTab(tabId, page);
    return { ok: true };
  } catch (err) {
    return toFailure(err);
  }
}

/** Runs `request`. Never rejects: failures are answered. `senderTabId` is the tab of a content script. */
export async function handleRequest(request: BgRequest, senderTabId?: number): Promise<BgResponse> {
  switch (request.type) {
    case 'analyse':
      return analyseTab(request.tabId);
    case 'open-report':
      return openReport(request.tabId, request.page);
    case 'highlight':
      return showOnPage(request.tabId, request.target);
    case 'measure-perf':
      try {
        return { ok: true, perf: await runPerf(request.tabId) };
      } catch (err) {
        return toFailure(err);
      }
    case 'back-to-report':
      return senderTabId === undefined
        ? failure('failed', 'back-to-report comes from a page tab only.')
        : openReport(senderTabId);
  }
}
