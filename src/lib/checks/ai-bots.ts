// ==============================================================
// Name:    checks/ai-bots
// Goal:    The known AI crawlers and, for each, whether the page's
//          robots.txt lets it fetch this page, with the deciding rule.
// Exports: AI_CRAWLERS, computeAiCrawlerTable
// Depends: model/snapshot, checks/robots-txt, checks/format,
//          checks/helpers (types only)
// ==============================================================
import type { PageSnapshot } from '../model/snapshot';
import type { AiCrawlerRow } from './helpers';
import { pathOf } from './format';
import { parseRobots, robotsAccess, robotsVerdict, ruleText } from './robots-txt';

/** robots.txt tokens documented by each company, as of 2026. */
export const AI_CRAWLERS: readonly { bot: string; company: string }[] = [
  { bot: 'GPTBot', company: 'OpenAI' },
  { bot: 'OAI-SearchBot', company: 'OpenAI' },
  { bot: 'ChatGPT-User', company: 'OpenAI' },
  { bot: 'ClaudeBot', company: 'Anthropic' },
  { bot: 'Claude-SearchBot', company: 'Anthropic' },
  { bot: 'Claude-User', company: 'Anthropic' },
  { bot: 'Google-Extended', company: 'Google' },
  { bot: 'PerplexityBot', company: 'Perplexity' },
  { bot: 'CCBot', company: 'Common Crawl' },
  { bot: 'Applebot-Extended', company: 'Apple' },
  { bot: 'Bytespider', company: 'ByteDance' },
  { bot: 'meta-externalagent', company: 'Meta' },
];

/** One row per AI_CRAWLERS entry, in that order; see aiCrawlerTable. Never throws. */
export function computeAiCrawlerTable(snapshot: PageSnapshot): AiCrawlerRow[] {
  const access = robotsAccess(snapshot.robotsTxt);
  if (access !== 'parse') {
    const blocked = access === 'disallow-all';
    const rule =
      access === 'allow-all'
        ? 'No robots.txt'
        : access === 'disallow-all'
          ? `robots.txt returns HTTP ${snapshot.robotsTxt.status}: crawlers treat the site as blocked`
          : 'robots.txt could not be read';
    return AI_CRAWLERS.map((c) => ({ ...c, blocked, rule }));
  }
  const groups = parseRobots(snapshot.robotsTxt.text ?? '');
  const path = pathOf(snapshot.url);
  return AI_CRAWLERS.map((c) => {
    const v = robotsVerdict(groups, c.bot, path);
    const ruleWords = v.rule ? `line ${v.rule.line}: ${ruleText(v.rule)}` : null;
    let rule: string;
    if (v.group === 'own') rule = ruleWords ? capitalise(ruleWords) : 'Its group has no rule for this page';
    else if (v.group === '*') rule = `No group of its own, follows *${ruleWords ? `, ${ruleWords}` : ''}`;
    else rule = 'No group for it or for *';
    return { ...c, blocked: !v.allowed, rule };
  });
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
