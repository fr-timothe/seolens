// ==============================================================
// Name:    background/toolbar
// Goal:    The toolbar icon setting: the quick view popup, or no popup
//          and a click that analyses the page and opens the full report.
// Exports: applyToolbarAction, onSettingsChanged, onActionClicked
// Depends: wxt/browser, settings, background/actions
// ==============================================================
import { browser } from 'wxt/browser';
import { DEFAULT_SETTINGS, loadSettings, type Settings } from '../settings';
import { analyseAndOpen } from './actions';

/** Sets the action's popup for `mode`: '' (none) for the full report. */
export async function applyToolbarAction(mode?: Settings['toolbarAction']): Promise<void> {
  const current = mode ?? (await loadSettings()).toolbarAction;
  const popup = current === 'full-report' ? '' : (browser.runtime.getManifest().action?.default_popup ?? 'popup.html');
  await browser.action.setPopup({ popup });
}

/** storage.onChanged: re-applies the toolbar setting when it changes in sync storage. */
export function onSettingsChanged(changes: Record<string, { newValue?: unknown }>, area: string): void {
  if (area !== 'sync' || !('settings' in changes)) return;
  const next = changes.settings?.newValue as Partial<Settings> | undefined;
  void applyToolbarAction(next?.toolbarAction ?? DEFAULT_SETTINGS.toolbarAction);
}

/** action.onClicked: fires only without a popup, so the setting is "full report". */
export async function onActionClicked(tab: { id?: number }): Promise<void> {
  if (tab.id !== undefined) await analyseAndOpen(tab.id);
}
