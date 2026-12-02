// ==============================================================
// Name:    ui/context
// Goal:    Share the report tab's state with every component below the
//          report's root, without passing it through each page.
// Exports: setReportState, getReportState
// Depends: svelte, ui/report
// ==============================================================
import { getContext, setContext } from 'svelte';
import type { ReportState } from './report.svelte';

const KEY = Symbol('report-state');

/** Makes `state` available to the children of the calling component. */
export function setReportState(state: ReportState): ReportState {
  return setContext(KEY, state);
}

/** The report state set by the report's root. Throws outside the report. */
export function getReportState(): ReportState {
  const state = getContext<ReportState | undefined>(KEY);
  if (!state) throw new Error('getReportState() called outside the report');
  return state;
}
