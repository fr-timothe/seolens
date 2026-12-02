// ==============================================================
// Name:    settings
// Goal:    The user's settings, in storage.sync.
// Exports: Settings, DEFAULT_SETTINGS, loadSettings, saveSettings
// Depends: wxt/browser
// ==============================================================
import { browser } from 'wxt/browser';

export interface Settings {
  /** What the toolbar icon and Alt+Shift+S open. */
  toolbarAction: 'quick-view' | 'full-report';
  /** Where the report tab opens. */
  reportPosition: 'next-to-page' | 'end';
  theme: 'system' | 'light' | 'dark';
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  toolbarAction: 'quick-view',
  reportPosition: 'next-to-page',
  theme: 'system',
};

const KEY = 'settings';

export async function loadSettings(): Promise<Settings> {
  const found = await browser.storage.sync.get(KEY);
  return { ...DEFAULT_SETTINGS, ...((found[KEY] as Partial<Settings> | undefined) ?? {}) };
}

/** Merges `patch` into the saved settings and returns the result. */
export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await loadSettings()), ...patch };
  await browser.storage.sync.set({ [KEY]: next });
  return next;
}
