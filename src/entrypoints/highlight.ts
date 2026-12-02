// ==============================================================
// Name:    entrypoints/highlight
// Goal:    Unlisted script injected on demand in the page's isolated
//          world. It installs the highlighter once on globalThis; the
//          background then calls it with a second executeScript.
// Exports: default (the unlisted script)
// Depends: wxt, wxt/browser, highlight/controller, background/inject
// ==============================================================
import { browser } from 'wxt/browser';
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { HIGHLIGHT_GLOBAL } from '../lib/background/inject';
import { createHighlighter, type HighlightApi } from '../lib/highlight/controller';
import type { BgRequest } from '../lib/messaging/messages';

export default defineUnlistedScript((): boolean => {
  const scope = globalThis as unknown as Record<string, HighlightApi | undefined>;
  if (scope[HIGHLIGHT_GLOBAL]) return true;
  scope[HIGHLIGHT_GLOBAL] = createHighlighter(document, () => {
    const request: BgRequest = { type: 'back-to-report' };
    void browser.runtime.sendMessage(request);
  });
  return true;
});
