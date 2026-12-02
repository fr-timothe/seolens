// ==============================================================
// Name:    background/badge
// Goal:    Show a failed call (toolbar in full-report mode, shortcut,
//          context menu) on the toolbar icon of its tab: a "!" badge and
//          a tooltip that says why, cleared by the next success or load.
// Exports: FAIL_COLOR, FAIL_BADGE, failureBadge, showFailure, clearFailure
// Depends: wxt/browser, messaging/messages
// ==============================================================
import { browser } from 'wxt/browser';
import type { Failure } from '../messaging/messages';

/** The theme's fail colour. */
export const FAIL_COLOR = '#B8322A';
export const FAIL_BADGE = '!';
/** Characters of a browser error kept in the tooltip. */
const MAX_MESSAGE = 300;

/** Badge text and tooltip for `failure`; null when there is no tab to mark (it closed). */
export function failureBadge(failure: Failure): { text: string; title: string } | null {
  switch (failure.code) {
    case 'closed':
      return null;
    case 'restricted-page':
      return {
        text: FAIL_BADGE,
        title: "SEOLens can't read this page: browsers don't let extensions read their own pages.",
      };
    case 'no-access':
      return { text: FAIL_BADGE, title: 'SEOLens needs a click on its icon on this page first.' };
    case 'failed':
      return {
        text: FAIL_BADGE,
        title: `SEOLens could not analyse this page: ${failure.message.slice(0, MAX_MESSAGE)}`,
      };
  }
}

function defaultTitle(): string {
  return browser.runtime.getManifest().action?.default_title ?? 'SEOLens';
}

/** Marks the toolbar icon of `tabId` with `failure`. Never rejects: a closed tab is ignored. */
export async function showFailure(tabId: number, failure: Failure): Promise<void> {
  const badge = failureBadge(failure);
  if (!badge) return;
  try {
    await Promise.all([
      browser.action.setBadgeText({ tabId, text: badge.text }),
      browser.action.setBadgeBackgroundColor({ tabId, color: FAIL_COLOR }),
      browser.action.setTitle({ tabId, title: badge.title }),
    ]);
  } catch {
    // The tab closed meanwhile: nothing to mark.
  }
}

/**
 * Removes a failure mark from `tabId`, if one is shown. Chrome resets
 * tab-specific values on navigation; Firefox documents it for the badge
 * only, hence the check of the title. Never rejects.
 */
export async function clearFailure(tabId: number): Promise<void> {
  try {
    const fallback = defaultTitle();
    if ((await browser.action.getTitle({ tabId })) === fallback) return;
    await Promise.all([
      browser.action.setBadgeText({ tabId, text: '' }),
      browser.action.setTitle({ tabId, title: fallback }),
    ]);
  } catch {
    // The tab closed meanwhile.
  }
}
