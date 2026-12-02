// ==============================================================
// Name:    background/menus
// Goal:    The three right-click items: inspect the page, inspect a
//          link, check the readability of the selection. Each analyses
//          the page first, then opens the report on the right page.
// Exports: MENU_IDS, OVERVIEW_PAGE, createMenus, onMenuClicked, linkPage
// Depends: wxt/browser, background/actions, storage
// ==============================================================
import { browser } from 'wxt/browser';
import { saveReport } from '../storage';
import { analyseAndOpen } from './actions';

export const MENU_IDS = {
  page: 'seolens-inspect-page',
  link: 'seolens-inspect-link',
  selection: 'seolens-readability',
} as const;

/** Report route of the Overview. */
export const OVERVIEW_PAGE = 'overview';

/** Report route of the Links section with `url` selected. */
export function linkPage(url: string): string {
  return `section/links?link=${encodeURIComponent(url)}`;
}

/** Creates the menu items. Call from runtime.onInstalled; resolves when they exist. */
export async function createMenus(): Promise<void> {
  await browser.contextMenus.removeAll();
  browser.contextMenus.create({ id: MENU_IDS.page, title: 'Inspect this page with SEOLens', contexts: ['page'] });
  browser.contextMenus.create({ id: MENU_IDS.link, title: 'Inspect this link', contexts: ['link'] });
  browser.contextMenus.create({
    id: MENU_IDS.selection,
    title: 'Check readability of the selection',
    contexts: ['selection'],
  });
}

interface MenuClick {
  menuItemId: string | number;
  linkUrl?: string;
  selectionText?: string;
}

/** contextMenus.onClicked: analyse the tab, then open the report on the item's page. */
export async function onMenuClicked(info: MenuClick, tab?: { id?: number }): Promise<void> {
  const tabId = tab?.id;
  if (tabId === undefined || tabId < 0) return;
  switch (info.menuItemId) {
    case MENU_IDS.page:
      await analyseAndOpen(tabId, OVERVIEW_PAGE);
      return;
    case MENU_IDS.link:
      await analyseAndOpen(tabId, info.linkUrl ? linkPage(info.linkUrl) : 'section/links');
      return;
    case MENU_IDS.selection:
      await analyseAndOpen(tabId, 'section/readability', (report) =>
        saveReport({ ...report, selection: info.selectionText ?? '' }),
      );
      return;
  }
}
