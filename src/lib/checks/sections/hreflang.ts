// ==============================================================
// Name:    checks/sections/hreflang
// Goal:    Language alternates: the page lists itself, x-default, valid
//          codes, duplicates, and each alternate loads and links back.
//          Alternates on other origins wait for the user's permission.
// Exports: hreflangChecks
// Depends: model/snapshot, checks/result, checks/format, checks/lang-codes, origin-pattern
// ==============================================================
import type { TestResult } from '../../model/types';
import type { HreflangFact, PageSnapshot } from '../../model/snapshot';
import { makeTest, skipAction } from '../result';
import { joinWords, plural } from '../format';
import { hreflangProblem } from '../lang-codes';
import { originPattern } from '../../origin-pattern';

const S = 'hreflang';

function normal(url: string): string {
  try {
    const u = new URL(url);
    u.hash = '';
    return u.href;
  } catch {
    return url;
  }
}

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function selfTest(s: PageSnapshot, self: HreflangFact[]): TestResult {
  if (self.length > 0) {
    return makeTest(S, 'self', 'pass', 'This page lists itself', {
      found: self.map((h) => `hreflang="${h.lang}"`).join(', '),
      mono: true,
    });
  }
  const lang = s.rendered.lang ?? 'en';
  return makeTest(S, 'self', 'warn', 'This page does not list itself', {
    measure: 'Missing',
    says: 'Each page of a set should list every version, itself included, so search engines see the same set from every page.',
    fix: `Add <link rel="alternate" hreflang="${lang}" href="${normal(s.url)}"> to the head.`,
  });
}

function xDefaultTest(s: PageSnapshot): TestResult {
  const entry = s.hreflang.find((h) => h.lang.toLowerCase() === 'x-default');
  if (entry) {
    const self = normal(entry.href) === normal(s.url);
    return makeTest(S, 'x-default', 'pass', 'x-default is set', {
      found: self ? 'Points to this page' : entry.href,
      mono: !self,
    });
  }
  return makeTest(S, 'x-default', 'warn', 'No x-default', {
    measure: 'Missing',
    says: 'x-default tells search engines which version to show when no language matches the searcher.',
    fix: 'Add an hreflang="x-default" tag pointing to your main version or your language picker.',
  });
}

function codesTest(s: PageSnapshot): TestResult {
  const problems = s.hreflang.map((h) => hreflangProblem(h.lang)).filter((p): p is string => p !== null);
  if (problems.length === 0) {
    return makeTest(S, 'codes', 'pass', 'Language codes are valid', { found: s.hreflang.map((h) => h.lang).join(', ') });
  }
  return makeTest(S, 'codes', 'fail', problems.length === 1 ? 'An hreflang code is not valid' : `${problems.length} hreflang codes are not valid`, {
    measure: plural(problems.length, 'code'),
    says: 'Search engines ignore tags with a code they cannot read.',
    found: problems.join('\n'),
    fix: 'Use an ISO 639-1 language, then an optional ISO 3166-1 region: en, en-GB, es-MX, zh-Hant.',
  });
}

function duplicatesTest(s: PageSnapshot): TestResult | null {
  const byLang = new Map<string, Set<string>>();
  for (const h of s.hreflang) {
    const key = h.lang.toLowerCase();
    byLang.set(key, (byLang.get(key) ?? new Set()).add(normal(h.href)));
  }
  const counts = new Map<string, number>();
  for (const h of s.hreflang) counts.set(h.lang.toLowerCase(), (counts.get(h.lang.toLowerCase()) ?? 0) + 1);
  const conflicting = [...byLang].filter(([, urls]) => urls.size > 1);
  if (conflicting.length > 0) {
    return makeTest(S, 'duplicates', 'fail', 'One language points to several URLs', {
      measure: plural(conflicting.length, 'language'),
      says: 'When one language has two URLs, search engines cannot tell which to show and may ignore both.',
      found: conflicting.map(([lang, urls]) => `${lang}: ${[...urls].join(', ')}`).join('\n'),
      mono: true,
      fix: 'Keep one URL per language code.',
    });
  }
  const repeated = [...counts].filter(([, n]) => n > 1).map(([lang]) => lang);
  if (repeated.length > 0) {
    return makeTest(S, 'duplicates', 'warn', 'A language is listed twice', {
      measure: joinWords(repeated),
      says: 'The tags agree, but repeats make the set harder to maintain.',
      fix: 'Keep one tag per language.',
    });
  }
  return makeTest(S, 'duplicates', 'pass', 'One URL per language', { found: 'No language is listed twice' });
}

/** "alternate.es-mx", with a suffix when two URLs share a language. */
function alternateName(langs: string[], used: Set<string>): string {
  const base = `alternate.${langs[0]?.toLowerCase() ?? 'unknown'}`;
  let name = base;
  for (let i = 2; used.has(name); i += 1) name = `${base}-${i}`;
  used.add(name);
  return name;
}

/** Judge one checked alternate (several hreflang values may share it). */
function alternateTest(s: PageSnapshot, name: string, langs: string[], alt: HreflangFact): TestResult {
  const label = langs.join(', ');
  const check = alt.check;
  if (!check) {
    return makeTest(S, name, 'info', `${label} alternate not checked`, { found: alt.href, mono: true });
  }
  const thisLang = s.hreflang.find((h) => normal(h.href) === normal(s.url) && h.lang !== 'x-default')?.lang ?? s.rendered.lang ?? 'en';
  if (check.status === 0) {
    return makeTest(S, name, 'warn', `${label} alternate could not be loaded`, {
      measure: 'No answer',
      says: 'The request failed, so SEOLens cannot tell whether this version works.',
      found: `${alt.href}${check.error ? `\n${check.error}` : ''}`,
      mono: true,
      fix: 'Open the URL to check it loads, then analyse again.',
    });
  }
  if (check.status < 200 || check.status >= 300) {
    return makeTest(S, name, 'fail', `${label} alternate returns ${check.status}`, {
      measure: `HTTP ${check.status}`,
      says: `Search engines ignore alternates that don't load, so people searching in ${label} may land on another version.`,
      found: alt.href,
      mono: true,
      fix: 'Fix that page, or remove its hreflang tag from every page of the set.',
    });
  }
  if (normal(check.finalUrl) !== normal(alt.href)) {
    return makeTest(S, name, 'warn', `${label} alternate redirects`, {
      measure: 'Redirect',
      says: 'hreflang should point to the final URL; a redirect makes search engines guess.',
      found: `${alt.href} → ${check.finalUrl}`,
      mono: true,
      fix: `Point the tag to ${check.finalUrl}.`,
    });
  }
  if (check.linksBack === false) {
    return makeTest(S, name, 'fail', `${label} alternate does not link back`, {
      measure: 'No return tag',
      says: 'hreflang works in pairs: when the other page does not confirm, search engines ignore the tag.',
      found: alt.href,
      mono: true,
      fix: `Add <link rel="alternate" hreflang="${thisLang}" href="${normal(s.url)}"> to that page.`,
    });
  }
  if (check.linksBack === null) {
    return makeTest(S, name, 'info', `${label} alternate loads, return tag not read`, {
      found: check.error ?? alt.href,
      mono: !check.error,
    });
  }
  return makeTest(S, name, 'pass', `${label} alternate links back`, {
    found: `${check.status}, with a tag back to this page`,
  });
}

function lockTest(alts: { langs: string[]; alt: HreflangFact }[]): TestResult {
  const hosts = [...new Set(alts.map((a) => hostOf(a.alt.href)))];
  const origins = [...new Set(alts.map((a) => originOf(a.alt.href)).filter((o): o is string => o !== null))];
  const one = alts.length === 1;
  const first = alts[0];
  const hostWords = hosts.length === 1 ? (hosts[0] ?? '') : plural(hosts.length, 'other site');
  return makeTest(S, 'other-origins', 'lock', one && first ? `${first.langs.join(', ')} alternate not checked` : `${alts.length} alternates not checked`, {
    measure: 'Needs permission',
    says: `To see whether ${one ? 'it loads and links' : 'they load and link'} back, SEOLens needs to read ${hostWords}. Your browser asks you first, and you can remove the access in Settings.`,
    found: alts.map((a) => a.alt.href).join('\n'),
    mono: true,
    actions: [
      {
        kind: 'request-origins',
        label: hosts.length === 1 ? `Allow ${hosts[0] ?? ''}` : `Allow ${hosts.length} sites`,
        origins: [...new Set(origins.map(originPattern))],
        purpose: 'hreflang',
      },
      skipAction(),
    ],
  });
}

/** hreflang tests; one info test when the page has none. Never throws. */
export function hreflangChecks(s: PageSnapshot): TestResult[] {
  if (s.hreflang.length === 0) {
    return [makeTest(S, 'none', 'info', 'No hreflang tags', { found: 'Fine for a site in one language' })];
  }
  const page = normal(s.url);
  const self = s.hreflang.filter((h) => normal(h.href) === page && h.lang.toLowerCase() !== 'x-default');
  // Group alternates by URL so en-GB and x-default on the same page give one test.
  const byUrl = new Map<string, { langs: string[]; alt: HreflangFact }>();
  for (const h of s.hreflang) {
    const url = normal(h.href);
    if (url === page) continue;
    const entry = byUrl.get(url);
    if (entry) entry.langs.push(h.lang);
    else byUrl.set(url, { langs: [h.lang], alt: h });
  }
  const alternates = [...byUrl.values()];
  const waiting = alternates.filter((a) => !a.alt.sameOrigin && !a.alt.check);
  const judged = alternates.filter((a) => a.alt.sameOrigin || a.alt.check);
  const used = new Set<string>();
  const out: (TestResult | null)[] = [
    ...judged.map((a) => alternateTest(s, alternateName(a.langs, used), a.langs, a.alt)),
    waiting.length > 0 ? lockTest(waiting) : null,
    selfTest(s, self),
    xDefaultTest(s),
    codesTest(s),
    duplicatesTest(s),
  ];
  return out.filter((t): t is TestResult => t !== null);
}
