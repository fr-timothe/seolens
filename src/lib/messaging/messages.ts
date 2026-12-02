// ==============================================================
// Name:    messaging/messages
// Goal:    The messages the popup, the report and the in-page banner send
//          to the background, and what the background answers.
// Exports: BgRequest, AnalyseResponse, ActionResponse, PerfResponse,
//          FailureCode
// ==============================================================
import type { HighlightTarget } from '../model/types';
import type { PerfFacts, StoredReport } from '../model/snapshot';

export type BgRequest =
  /** Injects the collector in the tab, stores the snapshot as `tab:<id>` and returns it. */
  | { type: 'analyse'; tabId: number }
  /** Opens the report tab of this page, or focuses it. `page` is a report route: "audit", "section/links". */
  | { type: 'open-report'; tabId: number; page?: string }
  /** Draws marks on the page, or removes them (`kind: "off"`). Switches to the page's tab unless `kind: "off"`. */
  | { type: 'highlight'; tabId: number; target: HighlightTarget }
  /** Reads LCP, CLS and INP again, for the live Core Web Vitals page. */
  | { type: 'measure-perf'; tabId: number }
  /** From the in-page banner: focus the report of the sender's tab. */
  | { type: 'back-to-report' };

/**
 * - no-access: the activeTab grant is gone (the page navigated, or SEOLens was not called on it).
 * - restricted-page: the browser forbids extensions there (chrome://, the web store, PDF viewer...).
 * - closed: the page's tab is closed.
 * - failed: anything else; `message` says what.
 */
export type FailureCode = 'no-access' | 'restricted-page' | 'closed' | 'failed';

export type Failure = { ok: false; code: FailureCode; message: string };

export type AnalyseResponse = { ok: true; report: StoredReport } | Failure;
export type ActionResponse = { ok: true } | Failure;
export type PerfResponse = { ok: true; perf: PerfFacts } | Failure;
