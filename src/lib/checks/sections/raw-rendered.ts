// ==============================================================
// Name:    checks/sections/raw-rendered
// Goal:    What a crawler that runs no JavaScript misses: head tags, the
//          H1, main text, internal links, JSON-LD and hreflang that only
//          exist after JavaScript, compared with the raw HTML.
// Exports: rawRenderedChecks
// Depends: model/snapshot, checks/result, checks/format, checks/jsonld,
//          checks/robots-directives
// ==============================================================
import type { Status, TestResult } from '../../model/types';
import type { DocFacts, PageSnapshot } from '../../model/snapshot';
import { makeTest, showOnPage } from '../result';
import { joinWords, num, plural, shorten } from '../format';
import { itemTypes, jsonLdItems } from '../jsonld';
import { blocksIndex, parseDirectives } from '../robots-directives';

const S = 'raw-rendered';
const SAME = 'Same before and after JavaScript';

/** JavaScript adding over 30% of the words is worth a tip. No official threshold: a judgment call. */
const ADDED_WORDS_SHARE = 0.3;
/** Below 50 added words (a cookie banner, a widget) the difference does not matter. */
const ADDED_WORDS_MIN = 50;

interface HeadItem {
  name: string;
  label: string;
  /** Head tags fail when they only exist after JavaScript; the H1 only warns. */
  inHead: boolean;
  read: (f: DocFacts) => string[];
  missingSays: string;
}

const clean = (v: string): string => v.replace(/\s+/g, ' ').trim();

const ITEMS: readonly HeadItem[] = [
  {
    name: 'title',
    label: 'Title',
    inHead: true,
    read: (f) => f.titles.map(clean).filter(Boolean).map((v) => `<title>${shorten(v, 60)}</title>`),
    missingSays: "Crawlers that don't run JavaScript see no title, and the result may show one they write themselves.",
  },
  {
    name: 'description',
    label: 'Meta description',
    inHead: true,
    read: (f) =>
      f.metaDescriptions.map(clean).filter(Boolean).map((v) => `<meta name="description" content="${shorten(v, 50)}">`),
    missingSays: "Crawlers that don't run JavaScript see no description, and may write their own from the page text.",
  },
  {
    name: 'canonical',
    label: 'Canonical',
    inHead: true,
    read: (f) => f.canonicals.map((v) => `<link rel="canonical" href="${v}">`),
    missingSays: "Crawlers that don't run JavaScript see no canonical, and Google may choose the main URL before it renders the page.",
  },
  {
    name: 'robots',
    label: 'Robots meta',
    inHead: true,
    read: (f) =>
      f.robotsMeta.map((m) => `<meta name="${m.name}" content="${[...parseDirectives(m.content)].join(', ')}">`),
    missingSays: "Crawlers that don't run JavaScript don't see these rules.",
  },
  {
    name: 'h1',
    label: 'H1',
    inHead: false,
    read: (f) => f.h1.map(clean).filter(Boolean).map((v) => `<h1>${shorten(v, 60)}</h1>`),
    missingSays: "Crawlers that don't run JavaScript see no main heading.",
  },
];

function rawNoindex(raw: DocFacts, rendered: DocFacts): boolean {
  const noindex = (f: DocFacts): boolean =>
    f.robotsMeta.some((m) => (m.name === 'robots' || m.name === 'googlebot') && blocksIndex(parseDirectives(m.content)));
  return noindex(raw) && !noindex(rendered);
}

function headTest(item: HeadItem, raw: DocFacts, rendered: DocFacts): TestResult {
  const before = item.read(raw);
  const after = item.read(rendered);
  const lower = item.label.charAt(0).toLowerCase() + item.label.slice(1);
  const tagWord = item.name === 'h1' ? 'H1' : lower;
  if (item.name === 'robots' && rawNoindex(raw, rendered)) {
    // Google skips rendering when the raw HTML says noindex (Search Central, JavaScript SEO basics).
    return makeTest(S, item.name, 'fail', 'Raw HTML says noindex', {
      measure: 'noindex before JavaScript',
      says: 'Google does not render a page whose HTML says noindex, so the robots meta JavaScript writes is never seen.',
      found: `Raw: ${before.join(' ')}\nRendered: ${after.join(' ') || 'none'}`,
      mono: true,
      fix: 'Remove noindex from the HTML the server sends.',
    });
  }
  if (before.join('\n') === after.join('\n')) {
    if (after.length === 0) return makeTest(S, item.name, 'info', `No ${tagWord} before or after JavaScript`);
    return makeTest(S, item.name, 'pass', `${item.label} is in the raw HTML`, { found: SAME });
  }
  if (before.length === 0) {
    const harmlessRobots =
      item.name === 'robots' && !rendered.robotsMeta.some((m) => blocksIndex(parseDirectives(m.content)));
    const status: Status = item.inHead && !harmlessRobots ? 'fail' : 'warn';
    return makeTest(S, item.name, status, `${item.label} only after JavaScript`, {
      measure: 'Missing in raw HTML',
      says: item.missingSays,
      found: after.join('\n'),
      mono: true,
      fix: item.inHead
        ? `Put the ${tagWord} in the HTML the server sends. With a framework, render the head on the server.`
        : 'Put the H1 in the HTML the server sends.',
    });
  }
  if (after.length === 0) {
    return makeTest(S, item.name, 'warn', `${item.label} removed by JavaScript`, {
      measure: 'Missing after JavaScript',
      says: 'Crawlers that run JavaScript and those that do not see a different page.',
      found: before.join('\n'),
      mono: true,
      fix: `Keep the ${tagWord} the server sends, or send the final one from the server.`,
    });
  }
  return makeTest(S, item.name, 'warn', `${item.label} changes after JavaScript`, {
    measure: 'Different',
    says: "Crawlers that don't run JavaScript see the first version, Google may see either.",
    found: `Raw: ${before.join(' ')}\nRendered: ${after.join(' ')}`,
    mono: true,
    fix: `Send the final ${tagWord} in the HTML from the server.`,
  });
}

function wordsTest(raw: DocFacts, rendered: DocFacts): TestResult {
  const added = rendered.wordCount - raw.wordCount;
  const measure = `${num(raw.wordCount)} vs ${num(rendered.wordCount)} words`;
  if (rendered.wordCount > 0 && added >= ADDED_WORDS_MIN && added / rendered.wordCount > ADDED_WORDS_SHARE) {
    const pct = Math.round((added / rendered.wordCount) * 100);
    return makeTest(S, 'main-text', 'warn', 'Main text added by JavaScript', {
      measure,
      says: `${pct}% of the words appear only after JavaScript runs. Google renders pages, but later and not always; many other crawlers don't.`,
      fix: 'Render the main text on the server, or pre-render this page.',
    });
  }
  return makeTest(S, 'main-text', 'pass', 'Main text is in the raw HTML', { measure, found: 'JavaScript adds little text' });
}

function linksTest(s: PageSnapshot): TestResult {
  const internal = s.links.filter((l) => l.internal);
  const added = internal.filter((l) => !l.inRaw);
  const measure = `${num(internal.length - added.length)} vs ${plural(internal.length, 'link')}`;
  if (added.length === 0) {
    return makeTest(S, 'internal-links', 'pass', 'Internal links are in the raw HTML', { measure, found: SAME });
  }
  const action = showOnPage(
    added.map((l) => l.selector),
    'Links added by JavaScript',
  );
  return makeTest(S, 'internal-links', 'warn', 'Internal links added by JavaScript', {
    measure,
    says: `${plural(added.length, 'link')} to other pages ${added.length === 1 ? 'appears' : 'appear'} only after JavaScript runs, so crawlers may find those pages later.`,
    fix: 'Put these links in the HTML the server sends.',
    ...(action ? { actions: [action] } : {}),
  });
}

function blockTypes(data: unknown): string[] {
  return jsonLdItems(data).flatMap(itemTypes);
}

function jsonLdTest(s: PageSnapshot): TestResult | null {
  if (s.jsonLd.length === 0) return null;
  const added = s.jsonLd.filter((b) => !b.inRaw);
  const measure = `${num(s.jsonLd.length - added.length)} vs ${plural(s.jsonLd.length, 'block')}`;
  if (added.length === 0) return makeTest(S, 'json-ld', 'pass', 'JSON-LD is in the raw HTML', { measure, found: SAME });
  const types = [...new Set(added.flatMap((b) => blockTypes(b.data)))];
  const named = types.length > 0 ? `${joinWords(types)} ` : '';
  const one = added.length === 1;
  return makeTest(S, 'json-ld', 'warn', `${named}JSON-LD added by JavaScript`, {
    measure,
    says: `The ${named}${one ? 'block appears' : 'blocks appear'} only after JavaScript runs. Google reads ${one ? 'it' : 'them'} after rendering; other tools may not.`,
    fix: `Print the ${named}${one ? 'block' : 'blocks'} in the HTML the server sends.`,
  });
}

function hreflangTest(raw: DocFacts, rendered: DocFacts): TestResult | null {
  if (rendered.hreflangCount === 0 && raw.hreflangCount === 0) return null;
  const measure = `${num(raw.hreflangCount)} vs ${plural(rendered.hreflangCount, 'tag')}`;
  if (rendered.hreflangCount <= raw.hreflangCount) {
    return makeTest(S, 'hreflang', 'pass', 'hreflang tags are in the raw HTML', { measure, found: SAME });
  }
  return makeTest(S, 'hreflang', 'warn', 'hreflang tags added by JavaScript', {
    measure,
    says: "Crawlers that don't run JavaScript miss the other language versions of this page.",
    fix: 'Put the hreflang tags in the HTML the server sends, or list them in the sitemap.',
  });
}

function unavailable(s: PageSnapshot): TestResult {
  let why: string;
  if (s.raw.error) why = s.raw.error;
  else if (!s.raw.ok) why = 'The request failed';
  else if (s.raw.status >= 400) why = `The page answered HTTP ${s.raw.status} without JavaScript`;
  else why = `The answer is not HTML (${s.raw.contentType ?? 'no content type'})`;
  return makeTest(S, 'unavailable', 'info', 'Raw HTML not compared', {
    says: 'SEOLens fetches the page again, as a crawler that runs no JavaScript would, and that fetch gave no HTML to compare.',
    found: why,
  });
}

/** URL without its fragment and trailing slash, to compare two addresses of one page. */
function samePage(a: string, b: string): boolean {
  const norm = (u: string): string => u.split('#')[0]!.replace(/\/$/, '');
  return norm(a) === norm(b);
}

/** The fetch without cookies ended on another page (often a login or consent page). */
function landedElsewhere(s: PageSnapshot): boolean {
  return s.raw.redirected && !samePage(s.raw.finalUrl, s.url);
}

function elsewhere(s: PageSnapshot): TestResult {
  return makeTest(S, 'unavailable', 'info', 'Raw HTML not compared', {
    says: 'SEOLens fetches the page again without cookies, as a crawler would. That fetch was sent to another page, perhaps a login or consent page, so comparing it would mislead.',
    found: `Redirected to ${s.raw.finalUrl}`,
    mono: true,
  });
}

/** Raw HTML vs rendered tests; one info test when the raw HTML is missing. Never throws. */
export function rawRenderedChecks(s: PageSnapshot): TestResult[] {
  const raw = s.raw.facts;
  if (!raw) return [unavailable(s)];
  if (landedElsewhere(s)) return [elsewhere(s)];
  const out: (TestResult | null)[] = [
    ...ITEMS.map((item) => headTest(item, raw, s.rendered)),
    wordsTest(raw, s.rendered),
    linksTest(s),
    jsonLdTest(s),
    hreflangTest(raw, s.rendered),
  ];
  return out.filter((t): t is TestResult => t !== null);
}
