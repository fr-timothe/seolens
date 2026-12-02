// ==============================================================
// Name:    model/snapshot
// Goal:    The plain data the collector reads from a page. The tests are
//          pure functions over a PageSnapshot, so they run the same in the
//          quick view, the report and the unit tests. Keep it small:
//          derived facts and short excerpts, never whole documents.
// Exports: PageSnapshot, DocFacts, RawPage, FetchedText, HeadingFact,
//          LinkFact, LinkStatus, HreflangFact, HreflangCheck, JsonLdBlock,
//          TextFacts, ContrastPair, ContrastFacts, PerfFacts, StoredReport
// ==============================================================

/** Facts read from one HTML document. Read twice: from the live DOM and from the raw HTML. */
export interface DocFacts {
  /** Text of each <title>, in document order. */
  titles: string[];
  /** content of each meta[name=description]. */
  metaDescriptions: string[];
  /** meta[name=robots] and crawler-specific ones (googlebot, bingbot), names lowercased. */
  robotsMeta: { name: string; content: string }[];
  /** Absolute href of each link[rel=canonical]. */
  canonicals: string[];
  /** <html lang>, or null. */
  lang: string | null;
  /** Text of each h1. */
  h1: string[];
  /** Words in the body text, without script, style, template and noscript. */
  wordCount: number;
  /** a[href] elements. */
  linkCount: number;
  /** a[href] elements on the same host as the page. */
  internalLinkCount: number;
  /** script[type="application/ld+json"] blocks. */
  jsonLdCount: number;
  /** @type of each top-level item, @graph flattened, e.g. ["Article", "BreadcrumbList"]. */
  jsonLdTypes: string[];
  /** link[rel=alternate][hreflang] elements. */
  hreflangCount: number;
}

/** The current URL fetched again, as a crawler that runs no JavaScript gets it. */
export interface RawPage {
  /** The request completed (any status). */
  ok: boolean;
  /** Final HTTP status, 0 when the request failed. */
  status: number;
  redirected: boolean;
  finalUrl: string;
  contentType: string | null;
  /** The X-Robots-Tag header, or null. */
  xRobotsTag: string | null;
  /** Facts from the raw HTML; null when it is not HTML or the request failed. */
  facts: DocFacts | null;
  /** Network or parse error. */
  error?: string;
}

/** A text file from the page's origin: robots.txt, llms.txt, llms-full.txt. */
export interface FetchedText {
  url: string;
  /** HTTP status, 0 when the request failed. */
  status: number;
  /** 2xx and served as text (not an HTML error page). */
  ok: boolean;
  finalUrl: string;
  redirected: boolean;
  contentType: string | null;
  /** The body, up to 512 kB; null when not ok. */
  text: string | null;
  truncated: boolean;
  /** Size of the body in bytes, 0 when not ok. */
  bytes: number;
  error?: string;
}

export interface HeadingFact {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** Visible text, whitespace collapsed, up to 300 characters. */
  text: string;
  /** A CSS selector that finds this element again. */
  selector: string;
}

export interface LinkFact {
  /** Absolute URL (the href resolved against the page). For javascript: links, the raw href. */
  href: string;
  /** Accessible text: text content, else img alt, else aria-label, else title. Up to 200 characters. */
  text: string;
  textSource: 'text' | 'alt' | 'aria-label' | 'title' | 'none';
  /** rel tokens, lowercased. */
  rel: string[];
  /** Same host as the page. */
  internal: boolean;
  /** "https:", "http:", "javascript:", "mailto:", "tel:"... */
  protocol: string;
  selector: string;
  /** An a[href] with the same resolved href exists in the raw HTML. */
  inRaw: boolean;
}

/** Where a link leads. */
export interface LinkStatus {
  url: string;
  /** Final HTTP status, 0 when the request failed. */
  status: number;
  redirected: boolean;
  finalUrl: string;
  error?: string;
}

export interface HreflangCheck {
  /** HTTP status of the alternate, 0 when the request failed. */
  status: number;
  finalUrl: string;
  /** The alternate has an hreflang tag pointing back to this page; null when it could not be read. */
  linksBack: boolean | null;
  error?: string;
}

export interface HreflangFact {
  /** The hreflang value as written: "en", "es-MX", "x-default". */
  lang: string;
  /** Absolute URL. */
  href: string;
  /** Same origin as the page: the collector checks it. Other origins need permission. */
  sameOrigin: boolean;
  /** Missing until checked. */
  check?: HreflangCheck;
}

export interface JsonLdBlock {
  /** The script's text, trimmed, up to 20 kB. */
  source: string;
  /** Parsed JSON, or null when invalid. */
  data: unknown;
  /** JSON.parse error, or null. */
  error: string | null;
  /** The same block (same trimmed text) is in the raw HTML. */
  inRaw: boolean;
}

/** The page's main text, for readability. */
export interface TextFacts {
  /** <html lang>, lowercased, or null. */
  lang: string | null;
  /** Visible text of the main content. Blocks (p, li, headings...) are separated by "\n". */
  text: string;
  /** Where the text came from. */
  source: 'article' | 'main' | 'body';
  /** Cut at 200,000 characters. */
  truncated: boolean;
}

/** Text elements that share one colour pair. */
export interface ContrastPair {
  /** Text colour as "#rrggbb", its alpha blended over the background. */
  fg: string;
  /** Effective background as "#rrggbb". */
  bg: string;
  /** WCAG large text: at least 24 px, or at least 18.66 px and bold (700+). */
  large: boolean;
  /** Elements with this pair. */
  count: number;
  /** Text of the first element, up to 80 characters. */
  sample: string;
  /** Up to 20 selectors. */
  selectors: string[];
}

export interface ContrastFacts {
  pairs: ContrastPair[];
  /** Visible text elements measured. */
  checked: number;
  /** Text elements over an image or a gradient: not measurable. */
  skipped: number;
}

export interface PerfFacts {
  /** responseStatus of the navigation entry (Chrome 109+), or null. */
  navigationStatus: number | null;
  /** Time to first byte, ms. */
  ttfb: number | null;
  /** First contentful paint, ms. */
  fcp: number | null;
  lcp: { value: number; selector: string | null; tag: string | null; url: string | null } | null;
  /** null when the browser has no Layout Instability API (Firefox). */
  cls: { value: number; sources: { selector: string | null; value: number; time: number }[] } | null;
  /** Worst interaction so far (event timing, interactionId). null when no interaction yet. */
  inp: { value: number; selector: string | null; type: string } | null;
  /** Interactions observed so far. */
  interactions: number;
  supported: { lcp: boolean; cls: boolean; inp: boolean };
}

export interface PageSnapshot {
  version: 1;
  /** location.href when collected. */
  url: string;
  origin: string;
  /** document.title. */
  title: string;
  /** Date.now() when collected. */
  takenAt: number;
  browser: 'chrome' | 'firefox';
  /** Facts from the live DOM, after JavaScript. */
  rendered: DocFacts;
  raw: RawPage;
  robotsTxt: FetchedText;
  llmsTxt: FetchedText;
  llmsFullTxt: FetchedText;
  headings: HeadingFact[];
  links: LinkFact[];
  /** Internal links checked by the collector: unique http(s) URLs, at most 100. */
  linkStatus: { checked: LinkStatus[]; skipped: number };
  /** External links, checked after the user allowed their origins. Missing until then. */
  externalStatus?: LinkStatus[];
  hreflang: HreflangFact[];
  jsonLd: JsonLdBlock[];
  text: TextFacts;
  contrast: ContrastFacts;
  perf: PerfFacts;
}

/** What storage.session holds for an analysed tab, key `tab:<id>`. */
export interface StoredReport {
  tabId: number;
  snapshot: PageSnapshot;
  /** Text sent by "Check readability of the selection". */
  selection?: string;
  /** Set when the page navigated after the analysis. */
  stale?: boolean;
  /** Ids of "Not checked" tests the user skipped. */
  skipped?: string[];
}
