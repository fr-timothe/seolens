// ==============================================================
// Name:    background/inject
// Goal:    Run SEOLens's unlisted scripts in a page's tab with
//          scripting.executeScript: the collector, the MAIN-world perf
//          script and the in-page highlight layer.
// Exports: HIGHLIGHT_GLOBAL, runCollector, runPerf, runHighlight,
//          removeHighlight
// Depends: wxt/browser, collect/collect-page, model/*
// ==============================================================
import { browser } from 'wxt/browser';
import type { CollectedPage } from '../collect/collect-page';
import type { PerfFacts } from '../model/snapshot';
import type { HighlightTarget } from '../model/types';

/** The function highlight.js puts on the isolated world's globalThis. */
export const HIGHLIGHT_GLOBAL = '__seolensHighlight';

async function runFile<T>(tabId: number, file: '/collector.js' | '/perf.js', world: 'ISOLATED' | 'MAIN'): Promise<T> {
  const [first] = await browser.scripting.executeScript({ target: { tabId }, files: [file], world });
  const result = first?.result as T | null | undefined;
  if (result === undefined || result === null) throw new Error(`${file} returned no result`);
  return result;
}

/** The page as the collector reads it. Rejects with the browser's error when the tab cannot be scripted. */
export function runCollector(tabId: number): Promise<CollectedPage> {
  return runFile<CollectedPage>(tabId, '/collector.js', 'ISOLATED');
}

/** Core Web Vitals read in the page's MAIN world. Rejects like runCollector. */
export function runPerf(tabId: number): Promise<PerfFacts> {
  return runFile<PerfFacts>(tabId, '/perf.js', 'MAIN');
}

/**
 * Injects the highlight layer and shows `target` (or removes it). With
 * `toggle`, links already shown are removed instead. Resolves with whether
 * marks are shown; rejects like runCollector.
 */
export async function runHighlight(tabId: number, target: HighlightTarget, toggle = false): Promise<boolean> {
  await browser.scripting.executeScript({ target: { tabId }, files: ['/highlight.js'] });
  const [first] = await browser.scripting.executeScript({
    target: { tabId },
    // Serialised into the page: it may only use its arguments.
    func: (name: string, shown: HighlightTarget, flip: boolean): boolean => {
      const api = (globalThis as unknown as Record<string, (t: HighlightTarget, f: boolean) => boolean>)[name];
      return api ? api(shown, flip) : false;
    },
    args: [HIGHLIGHT_GLOBAL, target, toggle],
  });
  return first?.result === true;
}

/**
 * Removes the highlight layer from the page of `tabId` when it is there,
 * without injecting it. Resolves with whether a layer was found; rejects
 * like runCollector (the activeTab grant may be gone).
 */
export async function removeHighlight(tabId: number): Promise<boolean> {
  const [first] = await browser.scripting.executeScript({
    target: { tabId },
    // Serialised into the page: it may only use its arguments.
    func: (name: string, off: HighlightTarget): boolean => {
      const api = (globalThis as unknown as Record<string, ((t: HighlightTarget, f: boolean) => boolean) | undefined>)[name];
      if (!api) return false;
      api(off, false);
      return true;
    },
    args: [HIGHLIGHT_GLOBAL, { kind: 'off' }],
  });
  return first?.result === true;
}
