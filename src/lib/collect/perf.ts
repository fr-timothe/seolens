// ==============================================================
// Name:    collect/perf
// Goal:    Core Web Vitals of the page from buffered performance entries:
//          TTFB, FCP, LCP, CLS (session windows) and INP (worst
//          interaction). Runs in the page's MAIN world, where the page's
//          entries are visible; uses no extension API.
// Exports: measurePerf, EMPTY_PERF
// Depends: collect/cls, collect/selector, model/snapshot
// ==============================================================
import type { PerfFacts } from '../model/snapshot';
import { type Shift, worstSessionWindow } from './cls';
import { createSelectorBuilder, type SelectorBuilder } from './selector';

/** Wait for buffered entries, ms. Well under the 1 s ceiling. */
const SETTLE_MS = 100;
/** Event timing threshold for INP entries, ms. */
const INP_THRESHOLD = 16;
const MAX_SOURCES = 5;

/** Facts when nothing could be measured. */
export const EMPTY_PERF: Readonly<PerfFacts> = {
  navigationStatus: null,
  ttfb: null,
  fcp: null,
  lcp: null,
  cls: null,
  inp: null,
  interactions: 0,
  supported: { lcp: false, cls: false, inp: false },
};

interface LcpEntry extends PerformanceEntry {
  element: Element | null;
  url: string;
}
interface LayoutShiftEntry extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
  sources: { node: Node | null }[];
}
interface EventEntry extends PerformanceEntry {
  interactionId?: number;
  target: Node | null;
}

/** Buffered entries of `type`, after a short wait; [] when the type is not supported. */
function buffered<T extends PerformanceEntry>(type: string, extra: Record<string, unknown> = {}): Promise<T[]> {
  return new Promise((resolve) => {
    const entries: T[] = [];
    let observer: PerformanceObserver;
    try {
      observer = new PerformanceObserver((list) => {
        entries.push(...(list.getEntries() as T[]));
      });
      observer.observe({ type, buffered: true, ...extra } as PerformanceObserverInit);
    } catch {
      resolve([]);
      return;
    }
    setTimeout(() => {
      entries.push(...(observer.takeRecords() as T[]));
      observer.disconnect();
      resolve(entries);
    }, SETTLE_MS);
  });
}

function selectorFor(node: Node | null | undefined, selectorOf: SelectorBuilder): string | null {
  const el = node && node.nodeType === 1 ? (node as Element) : (node?.parentElement ?? null);
  return el && el.isConnected ? selectorOf(el) : null;
}

function readCls(shifts: LayoutShiftEntry[], selectorOf: SelectorBuilder): NonNullable<PerfFacts['cls']> {
  const usable: Shift<Node | null>[] = shifts
    .filter((s) => !s.hadRecentInput)
    .sort((a, b) => a.startTime - b.startTime)
    .map((s) => ({ value: s.value, startTime: s.startTime, sources: (s.sources ?? []).map((x) => x.node) }));
  const worst = worstSessionWindow(usable);
  const sources = [...worst.shifts]
    .sort((a, b) => b.value - a.value)
    .slice(0, MAX_SOURCES)
    .map((s) => ({ selector: selectorFor(s.sources[0], selectorOf), value: s.value, time: Math.round(s.startTime) }));
  return { value: worst.value, sources };
}

function readInp(events: EventEntry[], selectorOf: SelectorBuilder): { inp: PerfFacts['inp']; count: number } {
  const ids = new Set<number>();
  let worst: EventEntry | null = null;
  for (const entry of events) {
    if (!entry.interactionId) continue;
    ids.add(entry.interactionId);
    if (!worst || entry.duration > worst.duration) worst = entry;
  }
  const inp = worst ? { value: worst.duration, selector: selectorFor(worst.target, selectorOf), type: worst.name } : null;
  return { inp, count: ids.size };
}

/** Measures the page now. Resolves after about 100 ms; never rejects. */
export async function measurePerf(): Promise<PerfFacts> {
  const types: readonly string[] =
    typeof PerformanceObserver !== 'undefined' ? (PerformanceObserver.supportedEntryTypes ?? []) : [];
  const hasInteractionId =
    typeof PerformanceEventTiming !== 'undefined' && 'interactionId' in PerformanceEventTiming.prototype;
  const supported = {
    lcp: types.includes('largest-contentful-paint'),
    cls: types.includes('layout-shift'),
    inp: types.includes('event') && hasInteractionId,
  };
  const none = Promise.resolve([]);
  const [lcpEntries, shifts, events, firstInput] = await Promise.all([
    supported.lcp ? buffered<LcpEntry>('largest-contentful-paint') : none,
    supported.cls ? buffered<LayoutShiftEntry>('layout-shift') : none,
    supported.inp ? buffered<EventEntry>('event', { durationThreshold: INP_THRESHOLD }) : none,
    supported.inp ? buffered<EventEntry>('first-input') : none,
  ]);

  const selectorOf = createSelectorBuilder(document);
  const nav = performance.getEntriesByType('navigation')[0] as
    | (PerformanceNavigationTiming & { responseStatus?: number })
    | undefined;
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  const lcp = lcpEntries[lcpEntries.length - 1];
  const { inp, count } = readInp([...events, ...firstInput], selectorOf);
  // The buffer keeps slow events only; interactionCount, where shipped, counts them all.
  const counted = (performance as Performance & { interactionCount?: number }).interactionCount ?? 0;

  return {
    navigationStatus: nav?.responseStatus || null,
    ttfb: nav && nav.responseStart > 0 ? nav.responseStart : null,
    fcp: fcp ? fcp.startTime : null,
    lcp: lcp
      ? {
          value: lcp.startTime,
          selector: selectorFor(lcp.element, selectorOf),
          tag: lcp.element ? lcp.element.localName : null,
          url: lcp.url || null,
        }
      : null,
    cls: supported.cls ? readCls(shifts, selectorOf) : null,
    inp,
    interactions: Math.max(count, counted),
    supported,
  };
}
