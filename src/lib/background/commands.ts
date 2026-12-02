// ==============================================================
// Name:    background/commands
// Goal:    The two unbound shortcuts: open the full report, toggle link
//          highlighting on the tab in view.
// Exports: onCommand
// Depends: wxt/browser, background/actions
// ==============================================================
import { browser } from 'wxt/browser';
import { analyseAndOpen, toggleLinks } from './actions';

/** commands.onCommand: "open-report" and "toggle-highlight" on the tab in view. */
export async function onCommand(command: string, tab?: { id?: number }): Promise<void> {
  const tabId = tab?.id ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0]?.id;
  if (tabId === undefined) return;
  if (command === 'open-report') {
    await analyseAndOpen(tabId);
  } else if (command === 'toggle-highlight') {
    const result = await toggleLinks(tabId);
    if (!result.ok) console.warn(`SEOLens could not highlight links: ${result.code}, ${result.message}`);
  }
}
