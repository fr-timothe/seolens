// ==============================================================
// Name:    checks/robots-txt
// Goal:    Parse robots.txt and decide whether a crawler may fetch a path,
//          as RFC 9309 and Google's parser do: groups by user-agent,
//          longest match wins, Allow wins ties, * and $ wildcards.
// Exports: RobotsRule, RobotsGroup, RobotsVerdict, RobotsAccess,
//          parseRobots, robotsVerdict, robotsAccess, ruleText
// Depends: model/snapshot
// ==============================================================
import type { FetchedText } from '../model/snapshot';

export interface RobotsRule {
  /** 1-based line number in the file. */
  line: number;
  allow: boolean;
  /** The path pattern as written: "/cart/", "/*.pdf$". */
  path: string;
}

export interface RobotsGroup {
  /** User-agent tokens, lowercased. */
  agents: string[];
  rules: RobotsRule[];
}

export interface RobotsVerdict {
  allowed: boolean;
  /** The rule that decided, or null when none matched (allowed). */
  rule: RobotsRule | null;
  /** The crawler has a group of its own, follows *, or has no group at all. */
  group: 'own' | '*' | 'none';
  /** Disallow rules of the group used, for "blocks only /cart/". */
  disallows: RobotsRule[];
}

/** Splits robots.txt into groups. Lines before the first user-agent, sitemaps and unknown keys are ignored. */
export function parseRobots(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;
  text.split(/\r\n|\r|\n/).forEach((raw, i) => {
    const line = raw.replace(/#.*$/, '').trim();
    const colon = line.indexOf(':');
    if (colon < 0) return;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      // Consecutive user-agent lines share one group (RFC 9309, 2.1).
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      return;
    }
    if (key === 'allow' || key === 'disallow') {
      // An empty path matches nothing (RFC 9309, 2.2.2).
      if (current && value) current.rules.push({ line: i + 1, allow: key === 'allow', path: value });
      lastWasAgent = false;
      return;
    }
    if (key !== 'sitemap') lastWasAgent = false;
  });
  return groups;
}

function patternRegex(path: string): RegExp {
  const anchored = path.endsWith('$');
  const body = (anchored ? path.slice(0, -1) : path)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

/** Percent-encodes characters a URL path would carry encoded, so "/café" matches "/caf%C3%A9". */
function normalisePath(path: string): string {
  return path.replace(/[^\x21-\x7e]/gu, (c) => encodeURIComponent(c));
}

/**
 * Whether `userAgent` (a product token: "Googlebot") may fetch `path` (path and query).
 * Groups for the same token are merged; with none, the * groups apply.
 */
export function robotsVerdict(groups: readonly RobotsGroup[], userAgent: string, path: string): RobotsVerdict {
  const token = userAgent.toLowerCase();
  let used = groups.filter((g) => g.agents.includes(token));
  let kind: RobotsVerdict['group'] = 'own';
  if (used.length === 0) {
    used = groups.filter((g) => g.agents.includes('*'));
    kind = used.length > 0 ? '*' : 'none';
  }
  const rules = used.flatMap((g) => g.rules);
  const target = normalisePath(path || '/');
  let best: RobotsRule | null = null;
  for (const rule of rules) {
    if (!patternRegex(normalisePath(rule.path)).test(target)) continue;
    // Longest pattern wins; on a tie the least restrictive (Allow) wins (RFC 9309, 2.2.2).
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow && !best.allow)) {
      best = rule;
    }
  }
  return { allowed: best ? best.allow : true, rule: best, group: kind, disallows: rules.filter((r) => !r.allow) };
}

/** "Disallow: /cart/" */
export function ruleText(rule: RobotsRule): string {
  return `${rule.allow ? 'Allow' : 'Disallow'}: ${rule.path}`;
}

/**
 * What a crawler may do given how robots.txt was served (RFC 9309, 2.3.1):
 * - parse: 2xx text, read the rules;
 * - allow-all: 4xx, or a 2xx that is not text (no valid rules);
 * - disallow-all: 5xx, the server is unreachable for crawlers;
 * - unknown: the request failed in the browser (status 0), so SEOLens cannot tell.
 */
export type RobotsAccess = 'parse' | 'allow-all' | 'disallow-all' | 'unknown';

/** How to read a fetched robots.txt; see RobotsAccess. */
export function robotsAccess(file: FetchedText): RobotsAccess {
  if (file.ok && file.text !== null) return 'parse';
  if (file.status >= 500) return 'disallow-all';
  if (file.status >= 200 && file.status < 500) return 'allow-all';
  return 'unknown';
}
