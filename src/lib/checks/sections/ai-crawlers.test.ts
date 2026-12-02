// ==============================================================
// Name:    checks/sections/ai-crawlers.test
// Goal:    The AI crawler table and its info tests, llms.txt found or
//          missing, llms-full.txt as information.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { aiCrawlerChecks } from './ai-crawlers';
import { aiCrawlerTable } from '../helpers';
import { blankSnapshot, byId, textFile } from '../test-snapshot';

describe('aiCrawlerTable', () => {
  test('gives the deciding rule, or the * fallback', () => {
    const s = blankSnapshot();
    s.robotsTxt = textFile('/robots.txt', 'User-agent: *\nDisallow: /pa\n\nUser-agent: GPTBot\nAllow: /');
    const rows = aiCrawlerTable(s);
    expect(rows).toHaveLength(12);
    expect(rows.find((r) => r.bot === 'GPTBot')).toMatchObject({ company: 'OpenAI', blocked: false, rule: 'Line 5: Allow: /' });
    expect(rows.find((r) => r.bot === 'ClaudeBot')).toMatchObject({
      blocked: true,
      rule: 'No group of its own, follows *, line 2: Disallow: /pa',
    });
  });

  test('a missing robots.txt allows every crawler', () => {
    expect(aiCrawlerTable(blankSnapshot()).every((r) => !r.blocked && r.rule === 'No robots.txt')).toBe(true);
  });
});

describe('aiCrawlerChecks', () => {
  test('crawlers are information, never problems', () => {
    const s = blankSnapshot();
    s.robotsTxt = textFile('/robots.txt', 'User-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nAllow: /');
    const r = aiCrawlerChecks(s);
    expect(byId(r, 'ai-crawlers.blocked')).toMatchObject({ status: 'info', title: '1 of 12 AI crawlers are blocked', found: 'GPTBot' });
    expect(byId(r, 'ai-crawlers.allowed').found).toBe('ClaudeBot by name, 10 more with no rule');
  });

  test('llms.txt found passes with its outline; missing files are information', () => {
    const s = blankSnapshot();
    expect(byId(aiCrawlerChecks(s), 'ai-crawlers.llms-txt').status).toBe('info');
    expect(byId(aiCrawlerChecks(s), 'ai-crawlers.llms-full-txt').title).toBe('No llms-full.txt');
    s.llmsTxt = textFile('/llms.txt', '# Site\n\n> What it is.\n\n## Docs\n\n- [A](https://site.example/a)\n- [B](https://site.example/b): more');
    expect(byId(aiCrawlerChecks(s), 'ai-crawlers.llms-txt')).toMatchObject({
      status: 'pass',
      found: '“Site”, summary “What it is.” and 2 links in 1 section',
    });
  });

  test('an llms.txt without a title line warns', () => {
    const s = blankSnapshot();
    s.llmsTxt = textFile('/llms.txt', 'Just some text');
    expect(byId(aiCrawlerChecks(s), 'ai-crawlers.llms-txt').status).toBe('warn');
  });
});
