// ==============================================================
// Name:    entrypoints/background
// Goal:    The background (Chrome service worker, Firefox event page).
//          Stateless: registers the listeners that route calls, inject
//          the collectors, store snapshots and open report tabs.
// Exports: default (the background definition)
// Depends: wxt, wxt/browser, background/*
// ==============================================================
import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { createMenus, onMenuClicked } from '../lib/background/menus';
import { handleRequest, isBgRequest } from '../lib/background/router';
import { onTabRemoved, onTabUpdated } from '../lib/background/tab-events';
import { onCommand } from '../lib/background/commands';
import { applyToolbarAction, onActionClicked, onSettingsChanged } from '../lib/background/toolbar';

export default defineBackground((): void => {
  // Listeners are registered synchronously at start, so a woken worker or event page gets its event.
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!isBgRequest(message)) return false;
    void handleRequest(message, sender.tab?.id).then(sendResponse);
    return true; // Answer asynchronously; Chrome 116 has no promise return here.
  });

  browser.runtime.onInstalled.addListener(() => {
    void createMenus();
  });
  browser.contextMenus.onClicked.addListener((info, tab) => {
    void onMenuClicked(info, tab);
  });
  browser.commands.onCommand.addListener((command, tab) => {
    void onCommand(command, tab);
  });
  browser.action.onClicked.addListener((tab) => {
    void onActionClicked(tab);
  });

  browser.tabs.onUpdated.addListener((tabId, change) => {
    void onTabUpdated(tabId, change);
  });
  browser.tabs.onRemoved.addListener((tabId) => {
    void onTabRemoved(tabId);
  });

  browser.storage.onChanged.addListener(onSettingsChanged);
  void applyToolbarAction();
});
