// ==============================================================
// Name:    fixtures/sample-results
// Goal:    Temporary: the tests of the mockups (design/src/sample.py,
//          TESTS) as TestResult[], so the preview shows a full report
//          while runChecks still returns nothing. Remove it once the
//          checks run on sampleSnapshot().
// Exports: sampleResults
// Depends: model/types, checks/helpers
// ==============================================================
import type { SectionId, TestAction, TestResult } from '../model/types';
import { contrastRatio, formatRatio } from '../checks/helpers';

const HOST = 'www.brewlab.example';
const URL = `${HOST}/guides/cold-brew`;
const PAGE_TITLE = 'Cold brew at home: the 12-hour method';
const TITLE = `${PAGE_TITLE} | Brewlab`;
const DESCRIPTION =
  'Learn how to make smooth cold brew coffee at home with our 12-hour method: the right grind, ' +
  'the best ratio, filtering tips and how long it keeps in the fridge.';
const LONGEST_SENTENCE =
  'Once the 12 hours are up, pour the coffee through a paper filter set in a sieve, and wait ' +
  'until it stops dripping before you press the grounds.';
const SAME = 'Same before and after JavaScript';

const r1 = (fg: string, bg: string): string => formatRatio(contrastRatio(fg, bg));
const skip: TestAction = { kind: 'skip', label: 'Skip' };
const show = (selectors: string[], caption: string): TestAction => ({
  kind: 'show-on-page',
  label: 'Show on page',
  target: { kind: 'elements', selectors, caption },
});

type Row = Omit<TestResult, 'section' | 'id'> & { name: string };

const TESTS: Record<SectionId, Row[]> = {
  indexability: [
    { name: 'status', status: 'pass', title: 'Returns HTTP 200', found: '200 OK, no redirect' },
    { name: 'robots-meta', status: 'pass', title: 'Robots meta allows indexing', found: 'index, follow', mono: true },
    { name: 'x-robots-tag', status: 'pass', title: 'No X-Robots-Tag header', found: 'Nothing in the headers overrides the robots meta' },
    { name: 'canonical', status: 'pass', title: 'Canonical points to this page', found: `https://${URL}`, mono: true },
    { name: 'robots-txt', status: 'pass', title: 'robots.txt allows Googlebot', found: 'Only /cart/ is blocked, for every crawler' },
    { name: 'lang', status: 'pass', title: 'Language is declared', found: '<html lang="en">', mono: true },
  ],
  'raw-rendered': [
    {
      name: 'description',
      status: 'fail',
      title: 'Meta description only after JavaScript',
      measure: 'Missing in raw HTML',
      says: "Crawlers that don't run JavaScript see no description, and may write their own from the page text.",
      found: '<meta name="description" content="Learn how to make smooth cold brew…">',
      mono: true,
      fix: 'Put the meta tag in the HTML the server sends. With a framework, render the head on the server.',
    },
    {
      name: 'words',
      status: 'warn',
      title: 'Main text added by JavaScript',
      measure: '412 vs 1,284 words',
      says: 'Two thirds of the words appear only after JavaScript runs. Google renders pages, but later and not always.',
      fix: 'Render the article text on the server, or pre-render this page.',
    },
    {
      name: 'links',
      status: 'warn',
      title: 'Internal links added by JavaScript',
      measure: '12 vs 47 links',
      says: '35 links to other guides appear only after JavaScript runs, so crawlers may find those guides later.',
      fix: 'Put the related guides in the HTML the server sends.',
    },
    {
      name: 'json-ld',
      status: 'warn',
      title: 'Article JSON-LD added by JavaScript',
      measure: '1 vs 2 blocks',
      says: 'app.js adds the Article block. Google reads it after rendering; other tools may not.',
      fix: 'Print the Article block in the HTML, next to BreadcrumbList.',
    },
    { name: 'title', status: 'pass', title: 'Title is in the raw HTML', found: SAME },
    { name: 'canonical', status: 'pass', title: 'Canonical is in the raw HTML', found: SAME },
    { name: 'robots', status: 'pass', title: 'Robots meta is in the raw HTML', found: SAME },
    { name: 'h1', status: 'pass', title: 'H1 is in the raw HTML', found: SAME },
  ],
  hreflang: [
    {
      name: 'alternate-es-mx',
      status: 'fail',
      title: 'es-MX alternate returns 404',
      measure: 'HTTP 404',
      says: "Search engines ignore alternates that don't load. Visitors in Mexico may land on the English page.",
      found: `https://${HOST}/mx/guias/cold-brew`,
      mono: true,
      fix: 'Fix the Mexican page, or remove its hreflang tag from every page in the set.',
    },
    {
      name: 'alternate-de',
      status: 'lock',
      title: 'de alternate not checked',
      measure: 'Needs permission',
      says:
        'To see whether it links back, SEOLens needs to read de.brewlab.example. Your browser asks you ' +
        'first, and you can remove the access in Settings.',
      found: 'https://de.brewlab.example/anleitungen/cold-brew',
      mono: true,
      actions: [
        {
          kind: 'request-origins',
          label: 'Allow de.brewlab.example',
          origins: ['https://de.brewlab.example/*'],
          purpose: 'hreflang',
        },
        skip,
      ],
    },
    { name: 'alternate-fr', status: 'pass', title: 'fr alternate links back', found: '200, with a tag back to this page' },
    { name: 'self', status: 'pass', title: 'This page lists itself', found: 'hreflang="en"', mono: true },
    { name: 'x-default', status: 'pass', title: 'x-default is set', found: 'Points to this page' },
    { name: 'codes', status: 'pass', title: 'Language codes are valid', found: 'en, fr, de, es-MX, x-default' },
  ],
  'ai-crawlers': [
    { name: 'blocked', status: 'info', title: '3 of 6 AI crawlers are blocked', found: 'GPTBot, Google-Extended, CCBot' },
    { name: 'allowed', status: 'info', title: '3 of 6 AI crawlers are allowed', found: 'ClaudeBot by name, 2 more through *' },
    { name: 'llms-full-txt', status: 'info', title: 'No llms-full.txt', found: 'Optional' },
    { name: 'llms-txt', status: 'pass', title: 'llms.txt found', measure: '2.4 kB', found: 'A title, a summary and 14 links in 3 sections' },
  ],
  'title-description': [
    {
      name: 'description-width',
      status: 'warn',
      title: 'Meta description gets cut',
      measure: '1,012 of 920 px',
      says: 'Desktop results show about 920 px of description, so the last 14 characters will be cut.',
      found: DESCRIPTION,
      fix: 'Aim for about 150 characters. Try versions on the SERP preview page.',
      actions: [{ kind: 'open-page', label: 'Open SERP preview', page: 'serp' }],
    },
    { name: 'title-width', status: 'pass', title: 'Title fits', measure: '412 of 580 px', found: TITLE },
    { name: 'title-count', status: 'pass', title: 'One title tag', found: 'No duplicate in the head' },
  ],
  headings: [
    {
      name: 'skipped-level',
      status: 'warn',
      title: 'A heading level is skipped',
      measure: 'H2, then H4',
      says: '“Straining” is an H4 right after an H2. Screen reader users move around the page with this outline.',
      fix: 'Make “Straining” an H3.',
      actions: [show(['article h4'], 'The heading that skips a level')],
    },
    { name: 'h1', status: 'pass', title: 'One H1', found: PAGE_TITLE },
    { name: 'empty', status: 'pass', title: 'No empty headings', found: '8 headings, all with text' },
  ],
  'structured-data': [
    {
      name: 'article-date-modified',
      status: 'warn',
      title: 'Article has no dateModified',
      measure: 'Recommended',
      says: 'Google uses it to show when the guide was last updated.',
      fix: 'Add "dateModified": "2026-11-20" to the Article block.',
      actions: [{ kind: 'copy', label: 'Copy JSON-LD', text: '"dateModified": "2026-11-20"' }],
    },
    { name: 'valid', status: 'pass', title: 'JSON-LD is valid', measure: '2 blocks', found: 'Article, BreadcrumbList' },
    { name: 'article-required', status: 'pass', title: 'Article has its required fields', found: 'headline, image, datePublished, author' },
    { name: 'breadcrumb', status: 'pass', title: 'Breadcrumb matches the page', found: 'Home › Guides › Cold brew' },
  ],
  links: [
    {
      name: 'internal-redirect',
      status: 'warn',
      title: 'An internal link redirects',
      measure: 'HTTP 301',
      says: '“Grind size chart” goes through a redirect. Each one costs a request, for visitors and crawlers.',
      found: '/guides/grind-size → /guides/grind-size-chart',
      mono: true,
      fix: 'Link straight to /guides/grind-size-chart.',
      actions: [show(['article p:nth-of-type(3) a'], 'The link that redirects')],
    },
    {
      name: 'external-status',
      status: 'lock',
      title: 'External links not checked',
      measure: '17 links',
      says: 'Checking where they lead means reading 9 other sites. Your browser asks you first.',
      actions: [
        {
          kind: 'request-origins',
          label: 'Check status codes',
          origins: [
            'https://www.sca.example/*',
            'https://shop.grindco.example/*',
            'https://kettles.example/*',
            'https://forum.beans.example/*',
            'https://www.youtube.example/*',
            'https://en.wikipedia.example/*',
            'https://www.foodsafety.example/*',
            'https://instagram.example/*',
            'https://x.example/*',
          ],
          purpose: 'external-links',
        },
        skip,
      ],
    },
    { name: 'internal-status', status: 'pass', title: 'Internal links work', found: '46 of 47 return 200' },
    { name: 'rel', status: 'pass', title: 'rel values are valid', found: '9 links with nofollow, sponsored or ugc' },
    { name: 'text', status: 'pass', title: 'Every link has text', found: '64 of 64' },
    { name: 'javascript', status: 'pass', title: 'No javascript: links', found: 'All 64 use real URLs' },
  ],
  'web-vitals': [
    {
      name: 'cls',
      status: 'warn',
      title: 'The layout shifts while loading',
      measure: 'CLS 0.18',
      says: 'A newsletter banner appears 1.8 s after load and pushes the text down 96 px.',
      found: 'div.newsletter-banner',
      mono: true,
      fix: 'Reserve its space in the layout, or show it over the content.',
      actions: [show(['div.newsletter-banner'], 'The element that shifts the layout')],
    },
    {
      name: 'inp',
      status: 'warn',
      title: 'One interaction is slow',
      measure: 'INP 240 ms',
      says: 'A click on “Add to my list” took 240 ms to show a change. Most of it was a long task in app.js.',
      found: 'button.add-to-list',
      mono: true,
      fix: "Split the long task, or defer the work that doesn't change the screen.",
      actions: [show(['button.add-to-list'], 'The slowest interaction')],
    },
    { name: 'lcp', status: 'pass', title: 'Largest element shows fast', measure: 'LCP 2.1 s', found: 'img.hero, with fetchpriority="high"' },
    { name: 'ttfb', status: 'pass', title: 'Server answers fast', measure: 'TTFB 380 ms', found: 'Under 800 ms' },
    { name: 'fcp', status: 'pass', title: 'First content shows fast', measure: 'FCP 1.2 s', found: 'Under 1.8 s' },
  ],
  readability: [
    {
      name: 'long-sentences',
      status: 'warn',
      title: 'Some sentences are long',
      measure: '6 over 25 words',
      says: `Long sentences are harder to follow, on a phone even more. The longest has ${LONGEST_SENTENCE.split(' ').length} words:`,
      found: LONGEST_SENTENCE,
      fix: 'Split them in two. Four are in “The 12-hour method”.',
      actions: [show(['article p'], 'The long sentences')],
    },
    { name: 'ease', status: 'pass', title: 'Reading ease is good', measure: '64', found: 'Flesch reading ease: plain English' },
    { name: 'average', status: 'pass', title: 'Sentences are short on average', measure: '17 words', found: 'Under 20 words' },
  ],
  contrast: [
    {
      name: 'normal-text',
      status: 'fail',
      title: 'Body text contrast is too low',
      measure: '2 colour pairs',
      says: '17 elements use grey text below 4.5:1, mostly captions and the footer.',
      found: `#9AA3AD on #FFFFFF: ${r1('#9AA3AD', '#FFFFFF')}.  #7C8794 on #F4F4F4: ${r1('#7C8794', '#F4F4F4')}.`,
      mono: true,
      fix:
        `Use #646D78 for both greys: ${r1('#646D78', '#F4F4F4')} on #F4F4F4, ` +
        `${r1('#646D78', '#FFFFFF')} on white.`,
      actions: [show(['figcaption', 'footer p', 'footer small'], 'Text below 4.5:1')],
    },
    {
      name: 'large-text',
      status: 'fail',
      title: 'Large text contrast is too low',
      measure: '1 colour pair',
      says: '2 headings sit on the orange banner. Large text needs 3:1.',
      found: `#FFFFFF on #F2A33A: ${r1('#FFFFFF', '#F2A33A')}`,
      mono: true,
      fix: `Use dark text: #1A1A1A gives ${r1('#1A1A1A', '#F2A33A')}. Or darken the orange.`,
      actions: [show(['.banner h2'], 'Large text below 3:1')],
    },
    { name: 'other-pairs', status: 'pass', title: 'Other colour pairs pass', measure: '41 pairs', found: 'All other text reaches AA' },
  ],
};

/** The 51 sample tests in sidebar order, with ids "<section>.<name>". */
export function sampleResults(): TestResult[] {
  return (Object.entries(TESTS) as [SectionId, Row[]][]).flatMap(([section, rows]) =>
    rows.map(({ name, ...rest }) => ({ ...rest, id: `${section}.${name}`, section })),
  );
}
