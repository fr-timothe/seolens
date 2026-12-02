// ==============================================================
// Name:    fixtures/sample-snapshot
// Goal:    The fictional page of the mockups (design/src/sample.py) as a
//          snapshot: for unit tests and for previewing the report outside
//          the extension. Uses the reserved .example domain.
// Exports: SAMPLE_URL, sampleSnapshot
// Depends: model/snapshot
// ==============================================================
import type { DocFacts, LinkFact, LinkStatus, PageSnapshot } from '../model/snapshot';

const HOST = 'www.brewlab.example';
const ORIGIN = `https://${HOST}`;
export const SAMPLE_URL = `${ORIGIN}/guides/cold-brew`;

const PAGE_TITLE = 'Cold brew at home: the 12-hour method';
const TITLE = `${PAGE_TITLE} | Brewlab`;
const DESCRIPTION =
  'Learn how to make smooth cold brew coffee at home with our 12-hour method: the right grind, ' +
  'the best ratio, filtering tips and how long it keeps in the fridge.';
const LONGEST_SENTENCE =
  'Once the 12 hours are up, pour the coffee through a paper filter set in a sieve, and wait ' +
  'until it stops dripping before you press the grounds.';

const ROBOTS_TXT = [
  'User-agent: *',
  'Disallow: /cart/',
  '',
  'User-agent: GPTBot',
  'Disallow: /',
  '',
  'User-agent: ClaudeBot',
  'Allow: /',
  '',
  'User-agent: Google-Extended',
  'Disallow: /',
  '',
  'User-agent: CCBot',
  'Disallow: /',
  '',
].join('\n');

const LLMS_TXT = [
  '# Brewlab',
  '',
  '> Coffee guides for brewing at home: methods, ratios, grinders and kettles.',
  '',
  '## Guides',
  '',
  '- [Cold brew at home](https://www.brewlab.example/guides/cold-brew): the 12-hour method',
  '- [Grind size chart](https://www.brewlab.example/guides/grind-size-chart): from Turkish to cold brew',
  '- [Pour-over basics](https://www.brewlab.example/guides/pour-over): V60 and Chemex',
  '',
].join('\n');

const ARTICLE_JSON = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: PAGE_TITLE,
  image: `${ORIGIN}/img/cold-brew-hero.jpg`,
  datePublished: '2026-03-14',
  author: { '@type': 'Person', name: 'Inès Garnier' },
};

const BREADCRUMB_JSON = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
    { '@type': 'ListItem', position: 2, name: 'Guides', item: `${ORIGIN}/guides/` },
    { '@type': 'ListItem', position: 3, name: 'Cold brew', item: SAMPLE_URL },
  ],
};

const GUIDES = [
  'pour-over', 'french-press', 'aeropress', 'moka-pot', 'espresso-at-home', 'chemex', 'v60',
  'siphon', 'turkish-coffee', 'iced-coffee', 'water-temperature', 'coffee-ratio', 'burr-grinders',
  'storing-beans', 'decaf', 'milk-frothing', 'latte-art', 'cupping', 'roast-levels', 'single-origin',
  'blends', 'kettles', 'scales', 'filters', 'descaling', 'travel-brewing', 'cold-brew-concentrate',
  'nitro-cold-brew', 'cold-brew-ratio', 'coffee-tonic', 'affogato', 'vietnamese-coffee', 'dalgona',
  'irish-coffee', 'mocha', 'cortado', 'flat-white', 'cappuccino', 'americano', 'lungo', 'ristretto',
  'bloom', 'tds', 'extraction',
];

const EXTERNAL = [
  ['https://www.sca.example/standards', 'SCA brewing standards', []],
  ['https://www.sca.example/water', 'Water quality guide', []],
  ['https://shop.grindco.example/burr-pro', 'Burr Pro grinder', ['sponsored']],
  ['https://shop.grindco.example/burr-mini', 'Burr Mini grinder', ['sponsored']],
  ['https://kettles.example/gooseneck', 'Gooseneck kettle', ['sponsored']],
  ['https://forum.beans.example/t/cold-brew-ratio', 'Forum thread on ratios', ['ugc']],
  ['https://forum.beans.example/t/filter-paper', 'Forum thread on filters', ['ugc']],
  ['https://www.youtube.example/watch?v=cb12', 'Video: cold brew in 3 minutes', ['nofollow']],
  ['https://www.youtube.example/watch?v=grind', 'Video: grind sizes', ['nofollow']],
  ['https://en.wikipedia.example/wiki/Cold_brew_coffee', 'Cold brew coffee on Wikipedia', []],
  ['https://en.wikipedia.example/wiki/Coffee_extraction', 'Coffee extraction', []],
  ['https://www.foodsafety.example/fridge', 'How long food keeps in the fridge', []],
  ['https://instagram.example/brewlab', 'Instagram', []],
  ['https://x.example/brewlab', 'X', []],
  ['https://www.pinterest.example/brewlab', 'Pinterest', []],
  ['https://www.sca.example/cupping', 'Cupping protocol', []],
  ['https://shop.grindco.example/filters', 'Paper filters', []],
] as const;

function selectorFor(i: number): string {
  return `main a:nth-of-type(${i + 1})`;
}

function buildLinks(): LinkFact[] {
  const links: LinkFact[] = [
    { href: `${ORIGIN}/`, text: 'Brewlab', textSource: 'alt', rel: [], internal: true, protocol: 'https:', selector: 'header a.logo', inRaw: true },
    { href: `${ORIGIN}/guides/`, text: 'Guides', textSource: 'text', rel: [], internal: true, protocol: 'https:', selector: 'nav a:nth-of-type(1)', inRaw: true },
    { href: `${ORIGIN}/guides/grind-size`, text: 'Grind size chart', textSource: 'text', rel: [], internal: true, protocol: 'https:', selector: 'article p:nth-of-type(3) a', inRaw: true },
  ];
  GUIDES.forEach((slug, i) => {
    links.push({
      href: `${ORIGIN}/guides/${slug}`,
      text: slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()),
      textSource: 'text',
      rel: [],
      internal: true,
      protocol: 'https:',
      selector: selectorFor(i),
      // 9 guides are in the server HTML; the related-guides block is added by JavaScript.
      inRaw: i < 9,
    });
  });
  EXTERNAL.forEach(([href, text, rel], i) => {
    links.push({
      href,
      text,
      textSource: 'text',
      rel: [...rel],
      internal: false,
      protocol: 'https:',
      selector: `article a.ext:nth-of-type(${i + 1})`,
      inRaw: true,
    });
  });
  return links;
}

const LINKS = buildLinks();

function buildLinkStatus(): LinkStatus[] {
  return LINKS.filter((l) => l.internal).map((l) =>
    l.href.endsWith('/guides/grind-size')
      ? { url: l.href, status: 200, redirected: true, finalUrl: `${ORIGIN}/guides/grind-size-chart` }
      : { url: l.href, status: 200, redirected: false, finalUrl: l.href },
  );
}

const RENDERED: DocFacts = {
  titles: [TITLE],
  metaDescriptions: [DESCRIPTION],
  robotsMeta: [{ name: 'robots', content: 'index, follow' }],
  canonicals: [SAMPLE_URL],
  lang: 'en',
  h1: [PAGE_TITLE],
  wordCount: 1284,
  linkCount: LINKS.length,
  internalLinkCount: LINKS.filter((l) => l.internal).length,
  jsonLdCount: 2,
  jsonLdTypes: ['BreadcrumbList', 'Article'],
  hreflangCount: 5,
};

const RAW: DocFacts = {
  ...RENDERED,
  metaDescriptions: [],
  wordCount: 412,
  linkCount: LINKS.filter((l) => l.inRaw).length,
  internalLinkCount: LINKS.filter((l) => l.inRaw && l.internal).length,
  jsonLdCount: 1,
  jsonLdTypes: ['BreadcrumbList'],
};

const TEXT = [
  PAGE_TITLE,
  'Cold brew is coffee steeped in cold water for many hours instead of brewed with hot water.',
  'It tastes smooth and sweet, with less bitterness, and it keeps for days in the fridge.',
  'What you need',
  'You need coarse ground coffee, cold filtered water, a large jar and a paper filter.',
  'Use one part coffee for eight parts water if you want to drink it as it is.',
  'The 12-hour method',
  'Grind the beans coarsely, about the size of raw sugar, so the water can flow between the grounds without pulling out the bitter compounds that a finer grind would release during such a long steep.',
  'Stir the grounds into the water, cover the jar and leave it on the counter or in the fridge for twelve hours, making sure that every bit of coffee is wet before you put the lid on and walk away.',
  'Filtering',
  'Straining',
  LONGEST_SENTENCE,
  'Do not squeeze the filter.',
  'How long it keeps',
  'Cold brew keeps for up to two weeks in a closed bottle in the fridge, although most people find that the taste starts to fade after the first week, especially when the bottle is opened every day.',
  'Dilute it with water or milk before you drink it.',
].join('\n');

/** A complete snapshot of the sample page, as the collector would return it. */
export function sampleSnapshot(): PageSnapshot {
  return {
    version: 1,
    url: SAMPLE_URL,
    origin: ORIGIN,
    title: TITLE,
    takenAt: Date.UTC(2026, 11, 2, 9, 41),
    browser: 'chrome',
    rendered: RENDERED,
    raw: {
      ok: true,
      status: 200,
      redirected: false,
      finalUrl: SAMPLE_URL,
      contentType: 'text/html; charset=utf-8',
      xRobotsTag: null,
      facts: RAW,
    },
    robotsTxt: {
      url: `${ORIGIN}/robots.txt`,
      status: 200,
      ok: true,
      finalUrl: `${ORIGIN}/robots.txt`,
      redirected: false,
      contentType: 'text/plain',
      text: ROBOTS_TXT,
      truncated: false,
      bytes: ROBOTS_TXT.length,
    },
    llmsTxt: {
      url: `${ORIGIN}/llms.txt`,
      status: 200,
      ok: true,
      finalUrl: `${ORIGIN}/llms.txt`,
      redirected: false,
      contentType: 'text/plain',
      text: LLMS_TXT,
      truncated: false,
      bytes: LLMS_TXT.length,
    },
    llmsFullTxt: {
      url: `${ORIGIN}/llms-full.txt`,
      status: 404,
      ok: false,
      finalUrl: `${ORIGIN}/llms-full.txt`,
      redirected: false,
      contentType: 'text/html',
      text: null,
      truncated: false,
      bytes: 0,
    },
    headings: [
      { level: 1, text: PAGE_TITLE, selector: 'article h1' },
      { level: 2, text: 'What you need', selector: 'article h2:nth-of-type(1)' },
      { level: 2, text: 'The 12-hour method', selector: 'article h2:nth-of-type(2)' },
      { level: 3, text: 'Grind', selector: 'article h3:nth-of-type(1)' },
      { level: 3, text: 'Steep', selector: 'article h3:nth-of-type(2)' },
      { level: 2, text: 'Filtering', selector: 'article h2:nth-of-type(3)' },
      { level: 4, text: 'Straining', selector: 'article h4' },
      { level: 2, text: 'How long it keeps', selector: 'article h2:nth-of-type(4)' },
    ],
    links: LINKS,
    linkStatus: { checked: buildLinkStatus(), skipped: 0 },
    hreflang: [
      { lang: 'en', href: SAMPLE_URL, sameOrigin: true, check: { status: 200, finalUrl: SAMPLE_URL, linksBack: true } },
      {
        lang: 'fr',
        href: `${ORIGIN}/fr/guides/cold-brew`,
        sameOrigin: true,
        check: { status: 200, finalUrl: `${ORIGIN}/fr/guides/cold-brew`, linksBack: true },
      },
      { lang: 'de', href: 'https://de.brewlab.example/anleitungen/cold-brew', sameOrigin: false },
      {
        lang: 'es-MX',
        href: `${ORIGIN}/mx/guias/cold-brew`,
        sameOrigin: true,
        check: { status: 404, finalUrl: `${ORIGIN}/mx/guias/cold-brew`, linksBack: null },
      },
      { lang: 'x-default', href: SAMPLE_URL, sameOrigin: true, check: { status: 200, finalUrl: SAMPLE_URL, linksBack: true } },
    ],
    jsonLd: [
      { source: JSON.stringify(BREADCRUMB_JSON, null, 2), data: BREADCRUMB_JSON, error: null, inRaw: true },
      { source: JSON.stringify(ARTICLE_JSON, null, 2), data: ARTICLE_JSON, error: null, inRaw: false },
    ],
    text: { lang: 'en', text: TEXT, source: 'article', truncated: false },
    contrast: {
      pairs: [
        { fg: '#1a1a1a', bg: '#ffffff', large: false, count: 96, sample: 'Cold brew is coffee steeped in cold water', selectors: ['article p'] },
        { fg: '#1a1a1a', bg: '#ffffff', large: true, count: 8, sample: PAGE_TITLE, selectors: ['article h1'] },
        { fg: '#9aa3ad', bg: '#ffffff', large: false, count: 11, sample: 'Photo: Inès Garnier', selectors: ['figcaption', 'footer p'] },
        { fg: '#7c8794', bg: '#f4f4f4', large: false, count: 6, sample: '© 2026 Brewlab', selectors: ['footer small'] },
        { fg: '#ffffff', bg: '#f2a33a', large: true, count: 2, sample: 'Get the weekly brew', selectors: ['.banner h2'] },
        { fg: '#0b5cad', bg: '#ffffff', large: false, count: 47, sample: 'Grind size chart', selectors: ['article a'] },
      ],
      checked: 170,
      skipped: 3,
    },
    perf: {
      navigationStatus: 200,
      ttfb: 380,
      fcp: 1200,
      lcp: { value: 2100, selector: 'img.hero', tag: 'IMG', url: `${ORIGIN}/img/cold-brew-hero.jpg` },
      cls: { value: 0.18, sources: [{ selector: 'div.newsletter-banner', value: 0.16, time: 1800 }] },
      inp: { value: 240, selector: 'button.add-to-list', type: 'click' },
      interactions: 3,
      supported: { lcp: true, cls: true, inp: true },
    },
  };
}
