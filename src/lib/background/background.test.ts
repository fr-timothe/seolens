// ==============================================================
// Name:    background/background.test
// Goal:    Unit tests of the background's pure parts: restricted pages,
//          the error mapping, report URLs, link highlighting colours,
//          report eviction and failure badges.
// Depends: bun:test, background/*, highlight/colors
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { linkKind } from '../highlight/colors';
import { FAIL_BADGE, failureBadge } from './badge';
import { isRestrictedUrl, toFailure } from './errors';
import { isQuotaError, pickEvictions, type StoredEntry } from './evict';
import { linkPage } from './menus';
import { reportUrl } from './report-tab';

describe('isRestrictedUrl', () => {
  test.each([
    'chrome://extensions/',
    'edge://settings',
    'about:blank',
    'view-source:https://example.com/',
    'chrome-extension://abc/page.html',
    'https://chromewebstore.google.com/detail/x',
    'https://chrome.google.com/webstore/detail/x',
    'https://addons.mozilla.org/en-US/firefox/',
  ])('%s is restricted', (url) => {
    expect(isRestrictedUrl(url)).toBe(true);
  });

  test.each(['https://example.com/', 'http://localhost:3000/', 'https://chrome.google.com/search'])(
    '%s is allowed',
    (url) => {
      expect(isRestrictedUrl(url)).toBe(false);
    },
  );
});

describe('toFailure', () => {
  test('a closed tab', () => {
    expect(toFailure(new Error('No tab with id: 42.')).code).toBe('closed');
  });

  test('pages the browser forbids', () => {
    expect(toFailure(new Error('Cannot access a chrome:// URL')).code).toBe('restricted-page');
    expect(toFailure(new Error('The extensions gallery cannot be scripted.')).code).toBe('restricted-page');
    // Firefox says "missing host permission" on its own pages too: the URL decides.
    expect(toFailure(new Error('Missing host permission for the tab'), 'about:addons').code).toBe('restricted-page');
    expect(toFailure(new Error('Error'), 'https://example.com/file.PDF').code).toBe('restricted-page');
  });

  test('a missing activeTab grant', () => {
    expect(toFailure(new Error('Cannot access contents of the page. Extension manifest must request permission to access the respective host.')).code).toBe('no-access');
    expect(toFailure(new Error('Missing host permission for the tab'), 'https://example.com/').code).toBe('no-access');
  });

  test('anything else', () => {
    const result = toFailure('boom');
    expect(result).toEqual({ ok: false, code: 'failed', message: 'boom' });
  });
});

describe('report routes', () => {
  test('reportUrl', () => {
    expect(reportUrl('chrome-extension://id/report.html', 7)).toBe('chrome-extension://id/report.html?tab=7');
    expect(reportUrl('chrome-extension://id/report.html', 7, 'audit')).toBe('chrome-extension://id/report.html?tab=7#/audit');
  });

  test('linkPage encodes the link', () => {
    expect(linkPage('https://a.example/x?y=1#z')).toBe('section/links?link=https%3A%2F%2Fa.example%2Fx%3Fy%3D1%23z');
  });
});

describe('linkKind', () => {
  test('sponsored and ugc win over nofollow', () => {
    expect(linkKind(['nofollow', 'sponsored'])).toBe('sponsored');
    expect(linkKind(['ugc', 'nofollow'])).toBe('ugc');
    expect(linkKind(['nofollow'])).toBe('nofollow');
    expect(linkKind(['noopener'])).toBe('plain');
  });
});

describe('pickEvictions', () => {
  const entry = (tabId: number, stale: boolean, takenAt: number, size = 100): StoredEntry => ({ tabId, stale, takenAt, size });

  test('nothing when there is room', () => {
    expect(pickEvictions([entry(1, true, 1)], 0)).toEqual([]);
  });

  test('stale reports first, then the oldest, until enough is freed', () => {
    const entries = [entry(1, false, 10), entry(2, true, 30), entry(3, false, 5), entry(4, true, 20)];
    expect(pickEvictions(entries, 150)).toEqual([4, 2]);
    expect(pickEvictions(entries, 250)).toEqual([4, 2, 3]);
  });

  test('every report when they do not free enough together', () => {
    expect(pickEvictions([entry(1, false, 1), entry(2, false, 2)], 1000)).toEqual([1, 2]);
  });

  test('quota errors', () => {
    expect(isQuotaError(new Error('Session storage quota bytes exceeded. Values were not stored.'))).toBe(true);
    expect(isQuotaError(new Error('No tab with id: 3'))).toBe(false);
  });
});

describe('failureBadge', () => {
  test('a closed tab shows nothing', () => {
    expect(failureBadge({ ok: false, code: 'closed', message: 'No tab with id: 3.' })).toBeNull();
  });

  test('each other code says why in plain words', () => {
    expect(failureBadge({ ok: false, code: 'restricted-page', message: 'x' })).toEqual({
      text: FAIL_BADGE,
      title: "SEOLens can't read this page: browsers don't let extensions read their own pages.",
    });
    expect(failureBadge({ ok: false, code: 'no-access', message: 'x' })).toEqual({
      text: FAIL_BADGE,
      title: 'SEOLens needs a click on its icon on this page first.',
    });
    expect(failureBadge({ ok: false, code: 'failed', message: 'boom' })).toEqual({
      text: '!',
      title: 'SEOLens could not analyse this page: boom',
    });
  });
});
