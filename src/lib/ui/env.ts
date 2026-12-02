// ==============================================================
// Name:    ui/env
// Goal:    Tell a real extension page from a preview: the built pages
//          opened from a plain web server, or with ?preview=sample.
// Exports: isPreview, previewTheme
// Depends: wxt/browser
// ==============================================================
import { browser } from 'wxt/browser';

/** True with ?preview=sample in the URL, or when the extension APIs are absent. */
export function isPreview(): boolean {
  const params = new URLSearchParams(location.search);
  return params.get('preview') === 'sample' || typeof browser?.runtime?.id !== 'string';
}

/** The theme forced by ?theme=light|dark in a preview, or null. */
export function previewTheme(): 'light' | 'dark' | null {
  const theme = new URLSearchParams(location.search).get('theme');
  return theme === 'light' || theme === 'dark' ? theme : null;
}
