// ==============================================================
// Name:    ui/theme
// Goal:    Apply the theme setting (system, light, dark) to the page and
//          follow it when Settings changes it.
// Exports: applyTheme, followTheme
// Depends: wxt/browser, settings, ui/env
// ==============================================================
import { browser } from 'wxt/browser';
import { loadSettings, type Settings } from '../settings';
import { isPreview, previewTheme } from './env';

/** Sets <html data-theme>; "system" removes it so prefers-color-scheme decides. */
export function applyTheme(theme: Settings['theme']): void {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}

/**
 * Applies the saved theme, then follows changes made in Settings.
 * In a preview, applies ?theme= instead. Returns the function that stops following.
 */
export function followTheme(): () => void {
  if (isPreview()) {
    applyTheme(previewTheme() ?? 'system');
    return () => {};
  }
  void loadSettings().then((s) => applyTheme(s.theme));
  const handler = (changes: Record<string, { newValue?: unknown }>, area: string): void => {
    const next = changes.settings?.newValue as Partial<Settings> | undefined;
    if (area === 'sync' && next?.theme) applyTheme(next.theme);
  };
  browser.storage.onChanged.addListener(handler);
  return () => browser.storage.onChanged.removeListener(handler);
}
