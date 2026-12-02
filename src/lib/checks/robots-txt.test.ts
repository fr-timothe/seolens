// ==============================================================
// Name:    checks/robots-txt.test
// Goal:    robots.txt groups, longest match, Allow on ties, wildcards,
//          and how the HTTP status of robots.txt is read.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { parseRobots, robotsAccess, robotsVerdict } from './robots-txt';
import { textFile } from './test-snapshot';

const allowed = (text: string, ua: string, path: string): boolean => robotsVerdict(parseRobots(text), ua, path).allowed;

describe('parseRobots', () => {
  test('consecutive user-agent lines share a group, comments and sitemaps are ignored', () => {
    const groups = parseRobots('# hi\nSitemap: /s.xml\nUser-agent: A\nuser-agent: b # two\nDisallow: /x\n\nUser-agent: c\nAllow: /');
    expect(groups.map((g) => g.agents)).toEqual([['a', 'b'], ['c']]);
    expect(groups[0]?.rules).toEqual([{ line: 5, allow: false, path: '/x' }]);
  });

  test('rules before any user-agent and empty paths are dropped', () => {
    expect(parseRobots('Disallow: /\nUser-agent: *\nDisallow:')).toEqual([{ agents: ['*'], rules: [] }]);
  });
});

describe('robotsVerdict', () => {
  test('the longest match wins', () => {
    const txt = 'User-agent: *\nDisallow: /a\nAllow: /a/b';
    expect(allowed(txt, 'Googlebot', '/a/b/c')).toBe(true);
    expect(allowed(txt, 'Googlebot', '/a/x')).toBe(false);
    expect(allowed(txt, 'Googlebot', '/b')).toBe(true);
  });

  test('Allow wins a tie', () => {
    expect(allowed('User-agent: *\nDisallow: /p\nAllow: /p', 'x', '/p')).toBe(true);
  });

  test('* matches any sequence and $ anchors the end', () => {
    const txt = 'User-agent: *\nDisallow: /*.pdf$\nDisallow: /private*/data';
    expect(allowed(txt, 'x', '/doc/file.pdf')).toBe(false);
    expect(allowed(txt, 'x', '/doc/file.pdf?v=1')).toBe(true);
    expect(allowed(txt, 'x', '/private-zone/data/1')).toBe(false);
  });

  test('a group of its own replaces *, matched without case', () => {
    const txt = 'User-agent: *\nDisallow: /\n\nUser-agent: googlebot\nAllow: /';
    const v = robotsVerdict(parseRobots(txt), 'Googlebot', '/page');
    expect(v.allowed).toBe(true);
    expect(v.group).toBe('own');
    expect(allowed(txt, 'Bingbot', '/page')).toBe(false);
  });

  test('groups for the same agent are merged', () => {
    const txt = 'User-agent: a\nDisallow: /x\n\nUser-agent: b\nDisallow: /\n\nUser-agent: a\nDisallow: /y';
    expect(allowed(txt, 'a', '/y/1')).toBe(false);
    expect(allowed(txt, 'a', '/x/1')).toBe(false);
    expect(allowed(txt, 'a', '/z')).toBe(true);
  });

  test('no group for the agent nor * allows everything', () => {
    const v = robotsVerdict(parseRobots('User-agent: other\nDisallow: /'), 'Googlebot', '/');
    expect(v).toMatchObject({ allowed: true, group: 'none', rule: null });
  });

  test('non-ASCII rule paths match the encoded URL path', () => {
    expect(allowed('User-agent: *\nDisallow: /café', 'x', '/caf%C3%A9/menu')).toBe(false);
  });
});

describe('robotsAccess', () => {
  const file = textFile('/robots.txt', 'User-agent: *');
  test('reads each status as RFC 9309 says', () => {
    expect(robotsAccess(file)).toBe('parse');
    expect(robotsAccess({ ...file, ok: false, text: null, status: 404 })).toBe('allow-all');
    expect(robotsAccess({ ...file, ok: false, text: null, status: 503 })).toBe('disallow-all');
    expect(robotsAccess({ ...file, ok: false, text: null, status: 0 })).toBe('unknown');
  });
});
