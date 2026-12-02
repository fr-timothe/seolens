// ==============================================================
// Name:    checks/sections/links
// Goal:    Where the links lead (broken, redirected), external links once
//          the user allows their sites, links without text, javascript:
//          links and rel values.
// Exports: linksChecks, EXTERNAL_ORIGINS_MAX
// Depends: model/snapshot, checks/result, checks/format, checks/cross-origin,
//          collect/budget, origin-pattern
// ==============================================================
import type { TestResult } from '../../model/types';
import type { LinkFact, LinkStatus, PageSnapshot } from '../../model/snapshot';
import { makeTest, showOnPage, skipAction } from '../result';
import { NETWORK_BUDGET_MS } from '../../collect/budget';
import { leftOrigin } from '../cross-origin';
import { num, plural, quoted } from '../format';
import { originPattern } from '../../origin-pattern';

const S = 'links';

/** At most 30 origins in one permission prompt: a longer list is hard to read and to trust. */
export const EXTERNAL_ORIGINS_MAX = 30;

/** No answer or an error status; a redirect to another site is not broken, only not followed. */
const isBroken = (l: LinkStatus): boolean => !leftOrigin(l) && (l.status === 0 || l.status >= 400);

/** Where a redirect ends, in short; "another site" when SEOLens did not follow it. */
function landing(l: LinkStatus, origin: string): string {
  return leftOrigin(l) ? 'another site (not followed)' : short(l.finalUrl, origin);
}

function short(url: string, origin: string): string {
  try {
    const u = new URL(url);
    return u.origin === origin ? u.pathname + u.search : url;
  } catch {
    return url;
  }
}

function selectorsFor(links: readonly LinkFact[], urls: readonly string[]): string[] {
  const wanted = new Set(urls);
  return links.filter((l) => wanted.has(l.href)).map((l) => l.selector);
}

function actionFor(s: PageSnapshot, urls: string[], caption: string): { actions?: TestResult['actions'] } {
  const action = showOnPage(selectorsFor(s.links, urls), caption);
  return action ? { actions: [action] } : {};
}

function textOf(s: PageSnapshot, url: string): string | null {
  return s.links.find((l) => l.href === url && l.text)?.text ?? null;
}

function internalTests(s: PageSnapshot): TestResult[] {
  const checked = s.linkStatus.checked;
  const out: TestResult[] = [];
  const broken = checked.filter(isBroken);
  const redirects = checked.filter((l) => !isBroken(l) && l.redirected);
  if (broken.length > 0) {
    const one = broken.length === 1 ? broken[0] : undefined;
    out.push(
      makeTest(S, 'internal-broken', 'fail', one ? 'An internal link is broken' : `${broken.length} internal links are broken`, {
        measure: one ? (one.status ? `HTTP ${one.status}` : 'No answer') : plural(broken.length, 'link'),
        says: 'Visitors and crawlers who follow these links hit a dead end.',
        found: broken.map((l) => `${short(l.url, s.origin)} → ${l.status || l.error || 'no answer'}`).join('\n'),
        mono: true,
        fix: 'Fix the target pages, or update or remove the links.',
        ...actionFor(s, broken.map((l) => l.url), 'Broken links'),
      }),
    );
  }
  if (redirects.length > 0) {
    const one = redirects.length === 1 ? redirects[0] : undefined;
    const text = one ? textOf(s, one.url) : null;
    out.push(
      makeTest(S, 'internal-redirects', 'warn', one ? 'An internal link redirects' : `${redirects.length} internal links redirect`, {
        measure: one ? 'Redirect' : plural(redirects.length, 'link'),
        says: `${one && text ? `${quoted(text)} goes` : 'These links go'} through a redirect. Each one costs a request, for visitors and crawlers.`,
        found: redirects.map((l) => `${short(l.url, s.origin)} → ${landing(l, s.origin)}`).join('\n'),
        mono: true,
        fix:
          one && !leftOrigin(one)
            ? `Link straight to ${short(one.finalUrl, s.origin)}.`
            : 'Link straight to where each link lands.',
        ...actionFor(s, redirects.map((l) => l.url), 'Links that redirect'),
      }),
    );
  }
  if (checked.length > 0 && broken.length === 0) {
    out.push(
      makeTest(S, 'internal-ok', 'pass', 'Internal links work', {
        measure: plural(checked.length, 'URL'),
        found:
          redirects.length > 0
            ? `${num(checked.length)} of ${num(checked.length)} load, ${num(redirects.length)} through a redirect`
            : `${num(checked.length)} of ${num(checked.length)} load without a redirect`,
      }),
    );
  }
  if (s.linkStatus.skipped > 0) {
    out.push(
      makeTest(S, 'internal-skipped', 'info', `${plural(s.linkStatus.skipped, 'internal URL')} not checked`, {
        found: `SEOLens checks the first 100 unique internal URLs, and starts none after ${NETWORK_BUDGET_MS / 1000} seconds`,
      }),
    );
  }
  return out;
}

function externalTests(s: PageSnapshot): TestResult[] {
  const external = s.links.filter((l) => !l.internal && (l.protocol === 'https:' || l.protocol === 'http:'));
  if (external.length === 0) return [];
  const urls = [...new Set(external.map((l) => l.href))];
  if (!s.externalStatus) {
    const origins = [...new Set(urls.map((u) => new URL(u).origin))];
    const asked = origins.slice(0, EXTERNAL_ORIGINS_MAX);
    const more = origins.length > asked.length ? ` SEOLens asks for the first ${EXTERNAL_ORIGINS_MAX}.` : '';
    return [
      makeTest(S, 'external', 'lock', 'External links not checked', {
        measure: plural(external.length, 'link'),
        says: `Checking where they lead means reading ${plural(origins.length, 'other site')}. Your browser asks you first.${more}`,
        actions: [
          { kind: 'request-origins', label: 'Check status codes', origins: [...new Set(asked.map(originPattern))], purpose: 'external-links' },
          skipAction(),
        ],
      }),
    ];
  }
  const broken = s.externalStatus.filter(isBroken);
  if (broken.length === 0) {
    return [
      makeTest(S, 'external', 'pass', 'External links work', {
        measure: plural(s.externalStatus.length, 'URL'),
        found: `${num(s.externalStatus.length)} of ${num(s.externalStatus.length)} load`,
      }),
    ];
  }
  return [
    makeTest(S, 'external', 'warn', broken.length === 1 ? 'An external link is broken' : `${broken.length} external links are broken`, {
      measure: `${num(broken.length)} of ${num(s.externalStatus.length)}`,
      says: 'Links to pages that are gone send visitors to a dead end and make the page look unmaintained.',
      found: broken.map((l) => `${l.url} → ${l.status || l.error || 'no answer'}`).join('\n'),
      mono: true,
      fix: 'Update these links to the new address, or remove them.',
      ...actionFor(s, broken.map((l) => l.url), 'Broken external links'),
    }),
  ];
}

function textTest(s: PageSnapshot): TestResult {
  const empty = s.links.filter((l) => l.textSource === 'none' || l.text.trim() === '');
  if (empty.length === 0) {
    return makeTest(S, 'text', 'pass', 'Every link has text', { found: `${num(s.links.length)} of ${num(s.links.length)}` });
  }
  const action = showOnPage(empty.map((l) => l.selector), 'Links without text');
  return makeTest(S, 'text', 'warn', empty.length === 1 ? 'A link has no text' : `${empty.length} links have no text`, {
    measure: `${num(empty.length)} of ${num(s.links.length)}`,
    says: 'Screen readers read out the URL instead, and search engines learn nothing about the target page.',
    found: empty.map((l) => short(l.href, s.origin)).join('\n'),
    mono: true,
    fix: 'Add text, an alt on the image inside, or an aria-label.',
    ...(action ? { actions: [action] } : {}),
  });
}

function javascriptTest(s: PageSnapshot): TestResult {
  const js = s.links.filter((l) => l.protocol === 'javascript:');
  if (js.length === 0) {
    return makeTest(S, 'javascript', 'pass', 'No javascript: links', { found: `All ${num(s.links.length)} use real URLs` });
  }
  const action = showOnPage(js.map((l) => l.selector), 'javascript: links');
  return makeTest(S, 'javascript', 'warn', js.length === 1 ? 'A link uses javascript:' : `${js.length} links use javascript:`, {
    measure: plural(js.length, 'link'),
    says: "Crawlers don't run javascript: URLs, so they cannot follow these links.",
    found: js.map((l) => l.href).join('\n'),
    mono: true,
    fix: 'Use a real URL in href, or a <button> for actions that stay on the page.',
    ...(action ? { actions: [action] } : {}),
  });
}

function relTest(s: PageSnapshot): TestResult {
  const tokens = ['nofollow', 'sponsored', 'ugc'] as const;
  const count = (t: string): number => s.links.filter((l) => l.rel.includes(t)).length;
  const internalNofollow = s.links.filter((l) => l.internal && l.rel.includes('nofollow'));
  if (internalNofollow.length > 0) {
    const action = showOnPage(internalNofollow.map((l) => l.selector), 'Internal links with nofollow');
    return makeTest(S, 'rel', 'warn', 'Internal links have nofollow', {
      measure: plural(internalNofollow.length, 'link'),
      says: 'nofollow on links to your own pages stops crawlers from following them, and does not keep those pages out of the index.',
      found: internalNofollow.map((l) => short(l.href, s.origin)).join('\n'),
      mono: true,
      fix: 'Remove nofollow from links to your own pages. To keep a page out of search, use noindex on that page.',
      ...(action ? { actions: [action] } : {}),
    });
  }
  const parts = tokens.map((t) => ({ t, n: count(t) })).filter((x) => x.n > 0);
  const marked = s.links.filter((l) => tokens.some((t) => l.rel.includes(t))).length;
  return makeTest(S, 'rel', 'pass', 'rel values are valid', {
    found:
      parts.length === 0
        ? 'No link with nofollow, sponsored or ugc'
        : `${plural(marked, 'link')} marked: ${parts.map((x) => `${x.n} ${x.t}`).join(', ')}`,
    actions: [{ kind: 'show-on-page', label: 'Highlight links', target: { kind: 'links' } }],
  });
}

/** Link tests. Never throws. */
export function linksChecks(s: PageSnapshot): TestResult[] {
  if (s.links.length === 0) return [makeTest(S, 'none', 'info', 'No links on this page')];
  return [...internalTests(s), ...externalTests(s), textTest(s), javascriptTest(s), relTest(s)];
}
