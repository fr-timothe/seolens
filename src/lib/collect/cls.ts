// ==============================================================
// Name:    collect/cls
// Goal:    Cumulative Layout Shift with session windows, as web-vitals
//          computes it: shifts less than 1 s apart, in a window of at most
//          5 s; CLS is the largest window.
// Exports: Shift, ClsWindow, worstSessionWindow
// ==============================================================

/** One layout-shift entry without recent input. */
export interface Shift<S = unknown> {
  value: number;
  startTime: number;
  /** Attribution: whatever the caller attaches (nodes, selectors). */
  sources: S[];
}

export interface ClsWindow<S = unknown> {
  value: number;
  shifts: Shift<S>[];
}

/** Gap that starts a new session window, ms. */
const GAP_MS = 1000;
/** Longest session window, ms. */
const WINDOW_MS = 5000;

/** The session window with the largest total, from shifts in time order. Value 0 when none. */
export function worstSessionWindow<S>(shifts: readonly Shift<S>[]): ClsWindow<S> {
  let worst: ClsWindow<S> = { value: 0, shifts: [] };
  let current: ClsWindow<S> = { value: 0, shifts: [] };
  for (const shift of shifts) {
    const first = current.shifts[0];
    const last = current.shifts[current.shifts.length - 1];
    const fits =
      first !== undefined &&
      last !== undefined &&
      shift.startTime - last.startTime < GAP_MS &&
      shift.startTime - first.startTime < WINDOW_MS;
    current = fits
      ? { value: current.value + shift.value, shifts: [...current.shifts, shift] }
      : { value: shift.value, shifts: [shift] };
    if (current.value > worst.value) worst = current;
  }
  return worst;
}
