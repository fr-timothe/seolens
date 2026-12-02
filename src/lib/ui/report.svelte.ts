// ==============================================================
// Name:    ui/report
// Goal:    The state of one report tab: the stored report of the page's
//          tab, its results, whether that tab still exists, and the
//          actions that reach the page or other sites.
// Exports: ReportState, RequestOrigins
// Depends: wxt/browser, storage, messaging/api, remote, ui/results,
//          ui/merge, ui/env, origin-pattern
// ==============================================================
import { browser } from 'wxt/browser';
import { analyse, highlight, measurePerf } from '../messaging/api';
import type { Failure } from '../messaging/messages';
import type { PageSnapshot, PerfFacts, StoredReport } from '../model/snapshot';
import type { HighlightTarget, TestAction, TestResult } from '../model/types';
import { checkHreflangAlternates, checkLinkStatus } from '../remote';
import { loadReport, onReportChange, saveReport } from '../storage';
import { originPattern } from '../origin-pattern';
import { isPreview } from './env';
import { alternatesToCheck, externalUrlsToCheck, mergeExternalStatus, mergeHreflang } from './merge';
import { computeResults, previewReport } from './results';

export type RequestOrigins = Extract<TestAction, { kind: 'request-origins' }>;

function failed(error: unknown): Failure {
  return { ok: false, code: 'failed', message: error instanceof Error ? error.message : String(error) };
}

export class ReportState {
  /** The analysed page's tab, from ?tab=<id>; null when missing. */
  readonly tabId: number | null;
  readonly preview: boolean = isPreview();

  report = $state.raw<StoredReport | null>(null);
  loaded = $state(false);
  /** The page's tab is closed: "Analyse again" is off, exports still work. */
  tabClosed = $state(false);
  analysing = $state(false);
  /** Id of the test whose follow-up check runs. */
  checking = $state<string | null>(null);
  /** The last failure of an action on the page, shown as a banner. */
  failure = $state.raw<Failure | null>(null);
  /** Core Web Vitals read again while the Core Web Vitals page is open; null until the first reading. */
  livePerf = $state.raw<PerfFacts | null>(null);

  results: TestResult[] = $derived(this.report ? computeResults(this.report) : []);

  constructor(search: string = location.search) {
    const tab = Number(new URLSearchParams(search).get('tab'));
    this.tabId = Number.isInteger(tab) && tab > 0 ? tab : null;
  }

  /** Loads the report and follows its changes. Returns the function that stops following. */
  start(): () => void {
    if (this.preview) {
      this.report = previewReport();
      this.loaded = true;
      return () => {};
    }
    const tabId = this.tabId;
    if (tabId === null) {
      this.loaded = true;
      return () => {};
    }
    loadReport(tabId)
      .then((report) => (this.report = report))
      .catch((error: unknown) => (this.failure = failed(error)))
      .finally(() => (this.loaded = true));
    // The background deletes the stored report when the page's tab closes; keep the copy in memory.
    const stopReport = onReportChange(tabId, (report) => {
      if (report) this.report = report;
    });
    const onRemoved = (id: number): void => {
      if (id === tabId) this.tabClosed = true;
    };
    browser.tabs.onRemoved.addListener(onRemoved);
    browser.tabs.get(tabId).catch(() => (this.tabClosed = true));
    return () => {
      stopReport();
      browser.tabs.onRemoved.removeListener(onRemoved);
    };
  }

  /** Analyses the page's tab again. Failures land in `failure`. */
  analyseAgain(): void {
    if (this.preview || this.tabId === null || this.tabClosed) return;
    this.analysing = true;
    analyse(this.tabId)
      .then((response) => {
        if (response.ok) {
          this.report = response.report;
          this.failure = null;
        } else {
          this.failure = response;
          if (response.code === 'closed') this.tabClosed = true;
        }
      })
      .catch((error: unknown) => (this.failure = failed(error)))
      .finally(() => (this.analysing = false));
  }

  /** "Allow on this site": asks for the page's origin, then analyses again. Call it straight from a click. */
  allowOnSite(): void {
    if (this.preview || !this.report) return;
    // Firefox only shows the prompt when the request is made before any await in the click handler.
    const asked = browser.permissions.request({ origins: [originPattern(this.report.snapshot.url)] });
    asked.then((granted) => granted && this.analyseAgain()).catch((e: unknown) => (this.failure = failed(e)));
  }

  /** Switches to the page's tab and its window. */
  goToPage(): void {
    if (this.preview || this.tabId === null) return;
    browser.tabs
      .update(this.tabId, { active: true })
      .then((tab) => (tab?.windowId !== undefined ? browser.windows.update(tab.windowId, { focused: true }) : undefined))
      .catch(() => (this.tabClosed = true));
  }

  /** Draws `target` on the page, in its tab. */
  showOnPage(target: HighlightTarget): void {
    if (this.preview || this.tabId === null) return;
    highlight(this.tabId, target)
      .then((response) => {
        if (!response.ok) this.failure = response;
      })
      .catch((error: unknown) => (this.failure = failed(error)));
  }

  /**
   * Reads the page's Core Web Vitals every `everyMs` into `livePerf`, while the page's tab is open.
   * Returns the function that stops. Failed readings are ignored: the stored values stay.
   */
  pollPerf(everyMs = 2000): () => void {
    const tabId = this.tabId;
    if (this.preview || tabId === null) return () => {};
    const read = (): void => {
      // After a navigation the tab shows another page: its numbers do not belong in this report.
      if (this.tabClosed || this.report?.stale) {
        this.livePerf = null;
        return;
      }
      measurePerf(tabId)
        .then((response) => {
          if (response.ok && !this.report?.stale) this.livePerf = response.perf;
        })
        .catch(() => {});
    };
    read();
    const timer = setInterval(read, everyMs);
    return () => clearInterval(timer);
  }

  /** Hides a "Not checked" test from this report's counts, and saves that. */
  skip(testId: string): void {
    if (!this.report) return;
    const report = { ...this.report, skipped: [...new Set([...(this.report.skipped ?? []), testId])] };
    this.report = report;
    // Once the page's tab is closed its stored report is gone: saving would bring it back for nothing.
    if (!this.preview && !this.tabClosed) saveReport(report).catch((error: unknown) => (this.failure = failed(error)));
  }

  /**
   * Asks the browser for the action's origins, then runs the follow-up check and saves the result.
   * Call it straight from a click: the request must come before any await.
   */
  requestOrigins(testId: string, action: RequestOrigins): void {
    if (this.preview) return;
    const asked = browser.permissions.request({ origins: [...action.origins] });
    asked
      .then(async (granted) => {
        if (!granted || !this.report) return;
        this.checking = testId;
        const merge = await this.followUp(this.report.snapshot, action);
        // Merge into the latest report: it may have changed during the requests.
        if (!this.report) return;
        const report = { ...this.report, snapshot: merge(this.report.snapshot) };
        this.report = report;
        if (!this.tabClosed) await saveReport(report);
      })
      .catch((error: unknown) => (this.failure = failed(error)))
      .finally(() => (this.checking = null));
  }

  /** Runs the check on the other sites; resolves with the function that folds it into a snapshot. */
  private async followUp(
    snapshot: PageSnapshot,
    action: RequestOrigins,
  ): Promise<(into: PageSnapshot) => PageSnapshot> {
    if (action.purpose === 'hreflang') {
      const checked = await checkHreflangAlternates(alternatesToCheck(snapshot, action.origins), snapshot.url);
      return (into) => mergeHreflang(into, checked);
    }
    const statuses = await checkLinkStatus(externalUrlsToCheck(snapshot, action.origins));
    return (into) => mergeExternalStatus(into, statuses);
  }
}
