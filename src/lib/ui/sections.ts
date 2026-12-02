// ==============================================================
// Name:    ui/sections
// Goal:    What each section page says under its title, and how wide its
//          evidence column is when it has one.
// Exports: SECTION_LEDE, SIDE_WIDTH
// Depends: model/types
// ==============================================================
import type { SectionId } from '../model/types';

export const SECTION_LEDE: Readonly<Record<SectionId, string>> = {
  indexability: 'Whether search engines may crawl this page and add it to their index.',
  'raw-rendered':
    'Crawlers may read the HTML before JavaScript runs. These tests compare it with the page after JavaScript.',
  hreflang: 'The language versions of this page, and whether each one loads and links back.',
  'ai-crawlers':
    'Who may crawl this site for AI, according to robots.txt. Blocking them or not is your choice, so these tests only inform.',
  'title-description': 'The title and description a search result may show, and whether they fit its width.',
  headings: 'The outline of the page, from H1 down. Search engines and screen readers use it to find their way.',
  'structured-data': "The JSON-LD blocks of this page, checked against Google's rich result rules.",
  links: 'Every link on the page: where it leads, whether it works, and how it is marked.',
  'web-vitals':
    "Measured on this visit, on your device and connection. Your visitors' numbers will differ. INP updates while you use the page in its own tab.",
  readability:
    "How easy the text is to read. Google doesn't use readability to rank pages; it is here because a page people can read is a better page.",
  contrast:
    "Whether text stands out enough from its background. Google doesn't use contrast to rank pages; people with low vision, or a phone in the sun, need it.",
};

/** Width in px of the evidence column beside the tests. Sections not listed have none. */
export const SIDE_WIDTH: Readonly<Partial<Record<SectionId, number>>> = {
  indexability: 420,
  'ai-crawlers': 380,
  'title-description': 420,
  headings: 420,
  'structured-data': 480,
  links: 420,
  'web-vitals': 400,
  readability: 420,
  contrast: 440,
};
