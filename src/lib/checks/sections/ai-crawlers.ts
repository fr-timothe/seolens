// ==============================================================
// Name:    checks/sections/ai-crawlers
// Goal:    Which AI crawlers robots.txt lets read this page, and whether
//          the site has llms.txt and llms-full.txt. For information:
//          blocking AI crawlers is a choice, not a problem.
// Exports: aiCrawlerChecks
// Depends: model/snapshot, checks/helpers, checks/result, checks/format,
//          checks/llms-txt, checks/robots-txt
// ==============================================================
import type { TestResult } from '../../model/types';
import type { FetchedText, PageSnapshot } from '../../model/snapshot';
import { aiCrawlerTable } from '../helpers';
import { makeTest } from '../result';
import { bytes, joinWords, plural, quoted, shorten } from '../format';
import { outlineLlmsTxt } from '../llms-txt';
import { robotsAccess } from '../robots-txt';

const S = 'ai-crawlers';

function crawlerTests(s: PageSnapshot): TestResult[] {
  const access = robotsAccess(s.robotsTxt);
  if (access === 'unknown') {
    return [
      makeTest(S, 'robots-txt', 'info', 'AI crawlers not checked', {
        found: s.robotsTxt.error ?? 'robots.txt could not be read',
      }),
    ];
  }
  const rows = aiCrawlerTable(s);
  const blocked = rows.filter((r) => r.blocked);
  const allowed = rows.filter((r) => !r.blocked);
  const total = rows.length;
  const byName = allowed.filter((r) => !r.rule.startsWith('No group'));
  const viaStar = allowed.filter((r) => r.rule.startsWith('No group of its own')).length;
  const noRule = allowed.length - byName.length - viaStar;
  let allowedFound: string;
  if (access === 'allow-all') allowedFound = 'No robots.txt, so nothing is blocked';
  else if (allowed.length === 0) allowedFound = 'None';
  else {
    const parts: string[] = [];
    if (byName.length > 0) parts.push(`${byName.map((r) => r.bot).join(', ')} by name`);
    if (viaStar > 0) parts.push(byName.length > 0 ? `${viaStar} more through *` : `${viaStar} through *`);
    if (noRule > 0) parts.push(parts.length > 0 ? `${noRule} more with no rule` : `${noRule} with no rule`);
    allowedFound = parts.join(', ');
  }
  return [
    makeTest(
      S,
      'blocked',
      'info',
      blocked.length === 0 ? 'No AI crawler is blocked' : `${blocked.length} of ${total} AI crawlers are blocked`,
      { found: blocked.length === 0 ? `None of the ${total} known AI crawlers` : blocked.map((r) => r.bot).join(', ') },
    ),
    makeTest(
      S,
      'allowed',
      'info',
      allowed.length === total ? `All ${total} AI crawlers are allowed` : `${allowed.length} of ${total} AI crawlers are allowed`,
      { found: allowedFound },
    ),
  ];
}

function missingWhy(file: FetchedText): string {
  if (file.status === 0) return file.error ?? 'The request failed';
  if (file.status >= 200 && file.status < 300) return 'The URL answers with an HTML page, not a text file';
  return `HTTP ${file.status}. Optional: a proposal, not a standard`;
}

function llmsTxtTest(file: FetchedText): TestResult {
  if (!file.ok || file.text === null) {
    return makeTest(S, 'llms-txt', 'info', file.status === 0 ? 'llms.txt not checked' : 'No llms.txt', {
      found: missingWhy(file),
    });
  }
  const outline = outlineLlmsTxt(file.text);
  if (!outline.title) {
    return makeTest(S, 'llms-txt', 'warn', 'llms.txt has no title line', {
      measure: bytes(file.bytes),
      says: 'The llms.txt proposal starts the file with a # line naming the site; tools that read it look for that line first.',
      found: shorten(file.text.trim().split(/\r?\n/)[0] ?? '', 80),
      mono: true,
      fix: 'Start the file with "# " and the name of the site.',
    });
  }
  const parts = [quoted(outline.title)];
  parts.push(outline.summary ? `summary ${quoted(shorten(outline.summary, 80))}` : 'no summary');
  parts.push(`${plural(outline.links, 'link')} in ${plural(outline.sections, 'section')}`);
  return makeTest(S, 'llms-txt', 'pass', 'llms.txt found', {
    measure: bytes(file.bytes),
    found: joinWords(parts),
  });
}

function llmsFullTest(file: FetchedText): TestResult {
  if (!file.ok || file.text === null) {
    return makeTest(S, 'llms-full-txt', 'info', file.status === 0 ? 'llms-full.txt not checked' : 'No llms-full.txt', {
      found: file.status === 0 ? missingWhy(file) : 'Optional',
    });
  }
  return makeTest(S, 'llms-full-txt', 'info', 'llms-full.txt found', {
    measure: bytes(file.bytes),
    found: file.truncated ? 'Over 512 kB, read in part' : 'The full text of the site, for AI tools',
  });
}

/** AI crawler and llms.txt tests: information, never problems (except an unreadable llms.txt). Never throws. */
export function aiCrawlerChecks(s: PageSnapshot): TestResult[] {
  return [...crawlerTests(s), llmsTxtTest(s.llmsTxt), llmsFullTest(s.llmsFullTxt)];
}
