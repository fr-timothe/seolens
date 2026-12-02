// ==============================================================
// Name:    background/errors
// Goal:    Tell pages the browser forbids from other failures, and turn
//          a thrown error into the Failure the popup and report show.
// Exports: failure, isRestrictedUrl, toFailure
// Depends: messaging/messages
// ==============================================================
import type { Failure, FailureCode } from '../messaging/messages';

const RESTRICTED_SCHEMES = new Set([
  'about:', 'chrome:', 'chrome-extension:', 'chrome-error:', 'chrome-search:', 'chrome-untrusted:',
  'devtools:', 'edge:', 'brave:', 'opera:', 'vivaldi:', 'moz-extension:', 'resource:', 'view-source:',
]);

/** Hosts where Chrome or Firefox block extensions. */
const RESTRICTED_HOSTS = new Set([
  'chromewebstore.google.com',
  'microsoftedge.microsoft.com',
  'addons.mozilla.org',
  'accounts-static.cdn.mozilla.net',
  'accounts.firefox.com',
  'addons.cdn.mozilla.net',
  'api.accounts.firefox.com',
  'content.cdn.mozilla.net',
  'discovery.addons.mozilla.org',
  'install.mozilla.org',
  'oauth.accounts.firefox.com',
  'profile.accounts.firefox.com',
  'support.mozilla.org',
  'sync.services.mozilla.com',
]);

/** A failure with its code and message. */
export function failure(code: FailureCode, message: string): Failure {
  return { ok: false, code, message };
}

/** True when the browser forbids extensions on `url`: browser pages, extension stores. */
export function isRestrictedUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (RESTRICTED_SCHEMES.has(parsed.protocol)) return true;
  if (RESTRICTED_HOSTS.has(parsed.hostname)) return true;
  return parsed.hostname === 'chrome.google.com' && parsed.pathname.startsWith('/webstore');
}

function isPdfUrl(url: string): boolean {
  try {
    return new URL(url).pathname.toLowerCase().endsWith('.pdf');
  } catch {
    return false;
  }
}

/**
 * Maps an error thrown by tabs or scripting to a Failure. `url` is the tab's
 * URL when the activeTab grant exposed it: it decides restricted pages
 * (a PDF viewer gives a generic error in both browsers).
 */
export function toFailure(err: unknown, url?: string): Failure {
  const message = err instanceof Error ? err.message : String(err);
  if (/no tab with id|invalid tab id|tab .*closed/i.test(message)) return failure('closed', message);
  if (url && (isRestrictedUrl(url) || isPdfUrl(url))) return failure('restricted-page', message);
  if (/cannot access a (chrome|chrome-extension|edge|about)|extensions gallery cannot be scripted|cannot be scripted|chrome-error:/i.test(message)) {
    return failure('restricted-page', message);
  }
  if (/cannot access contents of|missing host permission|must request permission/i.test(message)) {
    return failure('no-access', message);
  }
  return failure('failed', message);
}
