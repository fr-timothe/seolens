// ==============================================================
// Name:    checks/sections/indexability
// Goal:    Can search engines index this page: HTTP status, robots meta,
//          X-Robots-Tag, canonical, robots.txt for Googlebot, language.
// Exports: indexabilityChecks
// Depends: model/snapshot, checks/result, checks/format,
//          checks/robots-directives, checks/robots-txt, checks/lang-codes,
//          checks/cross-origin
// ==============================================================
import type { TestResult } from '../../model/types';
import type { PageSnapshot } from '../../model/snapshot';
import { makeTest } from '../result';
import { leftOrigin } from '../cross-origin';
import { httpStatusText, joinWords, pathOf } from '../format';
import { GOOGLE_AGENTS, blocksFollow, blocksIndex, parseDirectives, parseXRobotsTag } from '../robots-directives';
import { parseRobots, robotsAccess, robotsVerdict, ruleText } from '../robots-txt';
import { langProblem } from '../lang-codes';

const S = 'indexability';

/** The page's status: the navigation's own, else the raw fetch's; null when unknown. */
function pageStatus(s: PageSnapshot): number | null {
  if (s.perf.navigationStatus) return s.perf.navigationStatus;
  return s.raw.status > 0 ? s.raw.status : null;
}

function statusTest(s: PageSnapshot): TestResult {
  const status = pageStatus(s);
  if (status === null) {
    return makeTest(S, 'status', 'info', 'HTTP status not known', {
      found: s.raw.error ?? 'The browser did not report it, and fetching the page again failed',
    });
  }
  const redirect = leftOrigin(s.raw)
    ? ', the raw fetch redirects to another site'
    : s.raw.redirected
      ? `, the raw fetch ended at ${s.raw.finalUrl}`
      : ', no redirect';
  if (status >= 200 && status < 300) {
    return makeTest(S, 'status', 'pass', `Returns HTTP ${status}`, { found: `${httpStatusText(status)}${redirect}` });
  }
  const server = status >= 500;
  return makeTest(S, 'status', 'fail', `Returns HTTP ${status}`, {
    measure: `HTTP ${status}`,
    says: server
      ? 'Crawlers slow down when a server answers with errors, and drop pages that keep failing.'
      : 'Search engines drop pages that answer with an error status, even when the page shows content.',
    found: httpStatusText(status),
    fix: server
      ? 'Find the server error in your logs and fix it, so the page answers 200.'
      : 'Make the page answer 200. If it is gone for good, answer 410 and remove the links to it.',
  });
}

function metaTag(name: string, content: string): string {
  return `<meta name="${name}" content="${content}">`;
}

function robotsMetaTest(s: PageSnapshot): TestResult {
  const tags = s.rendered.robotsMeta.filter((m) => GOOGLE_AGENTS.has(m.name));
  const noindex = tags.filter((m) => blocksIndex(parseDirectives(m.content)));
  if (noindex.length > 0) {
    return makeTest(S, 'robots-meta', 'fail', 'Robots meta blocks indexing', {
      measure: 'noindex',
      says: 'Search engines will drop this page from their results, or never add it.',
      found: noindex.map((m) => metaTag(m.name, m.content)).join('\n'),
      mono: true,
      fix: 'Remove noindex (or none) from the robots meta if this page should appear in search results.',
    });
  }
  const nofollow = tags.filter((m) => blocksFollow(parseDirectives(m.content)));
  if (nofollow.length > 0) {
    return makeTest(S, 'robots-meta', 'warn', 'Robots meta says nofollow', {
      measure: 'nofollow',
      says: 'Search engines will not follow any link on this page, so the pages it links to may be found later.',
      found: nofollow.map((m) => metaTag(m.name, m.content)).join('\n'),
      mono: true,
      fix: 'Remove nofollow unless you mean to hide every link of this page from crawlers.',
    });
  }
  if (tags.length === 0) {
    return makeTest(S, 'robots-meta', 'pass', 'Robots meta allows indexing', {
      found: 'No robots meta, so indexing is allowed by default',
    });
  }
  return makeTest(S, 'robots-meta', 'pass', 'Robots meta allows indexing', {
    found: tags.map((m) => m.content).join('; '),
    mono: true,
  });
}

function xRobotsTest(s: PageSnapshot): TestResult {
  if (!s.raw.ok) {
    return makeTest(S, 'x-robots-tag', 'info', 'X-Robots-Tag not checked', {
      found: s.raw.error ?? 'Fetching the page again failed, so its headers are unknown',
    });
  }
  const header = s.raw.xRobotsTag;
  if (!header) {
    return makeTest(S, 'x-robots-tag', 'pass', 'No X-Robots-Tag header', {
      found: 'Nothing in the headers overrides the robots meta',
    });
  }
  const google = parseXRobotsTag(header).filter((e) => GOOGLE_AGENTS.has(e.agent));
  if (google.some((e) => blocksIndex(e.directives))) {
    return makeTest(S, 'x-robots-tag', 'fail', 'X-Robots-Tag blocks indexing', {
      measure: 'noindex',
      says: 'The server tells search engines not to index this page, whatever the HTML says.',
      found: `X-Robots-Tag: ${header}`,
      mono: true,
      fix: 'Remove noindex from the X-Robots-Tag header in the server or CDN configuration.',
    });
  }
  if (google.some((e) => blocksFollow(e.directives))) {
    return makeTest(S, 'x-robots-tag', 'warn', 'X-Robots-Tag says nofollow', {
      measure: 'nofollow',
      says: 'The server tells search engines not to follow the links on this page.',
      found: `X-Robots-Tag: ${header}`,
      mono: true,
      fix: 'Remove nofollow from the X-Robots-Tag header unless you mean it.',
    });
  }
  return makeTest(S, 'x-robots-tag', 'pass', 'X-Robots-Tag allows indexing', {
    found: `X-Robots-Tag: ${header}`,
    mono: true,
  });
}

function withoutHash(url: string): string | null {
  try {
    const u = new URL(url);
    u.hash = '';
    return u.href;
  } catch {
    return null;
  }
}

function canonicalTest(s: PageSnapshot): TestResult {
  const list = s.rendered.canonicals;
  const unique = [...new Set(list)];
  if (list.length === 0) {
    return makeTest(S, 'canonical', 'warn', 'No canonical tag', {
      measure: 'Missing',
      says: 'Without one, search engines pick the main URL themselves. That matters when the page opens under several URLs, with parameters or tracking codes.',
      fix: `Add <link rel="canonical" href="${withoutHash(s.url) ?? s.url}"> to the head.`,
    });
  }
  if (unique.length > 1) {
    return makeTest(S, 'canonical', 'fail', 'Several canonical tags disagree', {
      measure: `${unique.length} URLs`,
      says: 'When canonical tags disagree, Google ignores all of them and picks the main URL itself.',
      found: unique.join('\n'),
      mono: true,
      fix: 'Keep one canonical tag in the head.',
    });
  }
  const canonical = unique[0] ?? '';
  const page = withoutHash(s.url);
  const target = withoutHash(canonical);
  if (list.length > 1) {
    return makeTest(S, 'canonical', 'warn', 'Canonical tag is repeated', {
      measure: `${list.length} tags`,
      says: 'They agree, but a second tag is often a sign of two plugins or templates fighting over the head.',
      found: canonical,
      mono: true,
      fix: 'Keep one canonical tag in the head.',
    });
  }
  if (page && target === page) {
    return makeTest(S, 'canonical', 'pass', 'Canonical points to this page', { found: canonical, mono: true });
  }
  if (page && target) {
    const p = new URL(page);
    const t = new URL(target);
    if (p.search && t.origin === p.origin && t.pathname === p.pathname && !t.search) {
      return makeTest(S, 'canonical', 'pass', 'Canonical points to this page without its parameters', {
        found: canonical,
        mono: true,
      });
    }
  }
  return makeTest(S, 'canonical', 'warn', 'Canonical points to another URL', {
    measure: 'Another URL',
    says: 'Search engines will likely index that URL instead of this one. That is right for a duplicate, wrong for a page that should rank on its own.',
    found: canonical,
    mono: true,
    fix: 'If this page should be indexed on its own, point the canonical to its own URL.',
  });
}

function robotsTxtTest(s: PageSnapshot): TestResult {
  const file = s.robotsTxt;
  const access = robotsAccess(file);
  if (access === 'unknown') {
    return makeTest(S, 'robots-txt', 'info', 'robots.txt not checked', {
      found: file.error ?? 'The request failed in the browser',
    });
  }
  if (access === 'disallow-all') {
    return makeTest(S, 'robots-txt', 'fail', `robots.txt returns HTTP ${file.status}`, {
      measure: `HTTP ${file.status}`,
      says: 'While robots.txt answers with a server error, Google stops crawling the whole site.',
      found: file.url,
      mono: true,
      fix: 'Make /robots.txt answer 200 with your rules, or 404 if you have none.',
    });
  }
  if (access === 'allow-all') {
    return makeTest(S, 'robots-txt', 'pass', 'robots.txt allows Googlebot', {
      found: file.status >= 400 ? `No robots.txt (HTTP ${file.status}), so every page may be crawled` : 'robots.txt is not a text file, so it has no rules',
    });
  }
  const path = pathOf(s.url);
  const v = robotsVerdict(parseRobots(file.text ?? ''), 'Googlebot', path);
  if (!v.allowed && v.rule) {
    return makeTest(S, 'robots-txt', 'fail', 'robots.txt blocks Googlebot', {
      measure: `Line ${v.rule.line}`,
      says: 'Google cannot crawl this page. It may still list the URL, without a description, when other pages link to it.',
      found: `Line ${v.rule.line}: ${ruleText(v.rule)}`,
      mono: true,
      fix: `Remove or narrow that rule, or add "Allow: ${path}" to the group Googlebot follows.`,
    });
  }
  let found: string;
  if (v.rule) found = `Line ${v.rule.line}: ${ruleText(v.rule)}`;
  else if (v.disallows.length === 0) found = 'Nothing is blocked for Googlebot';
  else {
    const paths = joinWords([...new Set(v.disallows.map((r) => r.path))].slice(0, 3));
    found = v.group === '*' ? `Googlebot follows *, which blocks only ${paths}` : `Its group blocks only ${paths}`;
  }
  return makeTest(S, 'robots-txt', 'pass', 'robots.txt allows Googlebot', { found });
}

function langTest(s: PageSnapshot): TestResult {
  const lang = s.rendered.lang?.trim() ?? '';
  if (!lang) {
    return makeTest(S, 'lang', 'warn', 'No language declared', {
      measure: 'Missing',
      says: 'Browsers, screen readers and translation tools read it. Search engines detect the language from the text, so this is mostly about visitors.',
      fix: 'Add the page language to the html tag, for example <html lang="en">.',
    });
  }
  const problem = langProblem(lang);
  if (problem) {
    return makeTest(S, 'lang', 'warn', 'Language code is not valid', {
      measure: lang,
      says: 'Screen readers may read the page with the wrong voice.',
      found: `<html lang="${lang}">`,
      mono: true,
      fix: `Use a valid code: ${problem}.`,
    });
  }
  return makeTest(S, 'lang', 'pass', 'Language is declared', { found: `<html lang="${lang}">`, mono: true });
}

/** Indexability tests, in display order. Never throws. */
export function indexabilityChecks(s: PageSnapshot): TestResult[] {
  return [statusTest(s), robotsMetaTest(s), xRobotsTest(s), canonicalTest(s), robotsTxtTest(s), langTest(s)];
}
