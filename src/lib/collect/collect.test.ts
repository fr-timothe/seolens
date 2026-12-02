// ==============================================================
// Name:    collect/collect.test
// Goal:    Unit tests of the collector's pure parts on linkedom
//          documents: selectors, DocFacts, links, JSON-LD, hreflang,
//          main text, URLs and colours.
// Depends: bun:test, linkedom, collect/*
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { parseHTML } from 'linkedom';
import { blendOver, parseCssColor, toHex, WHITE } from './color';
import { canvasBackground, isLargeText } from './contrast';
import { readDocFacts } from './doc-facts';
import { linksBackTo, readHreflang, sameOriginToCheck } from './hreflang';
import { readJsonLd, rawJsonLd } from './json-ld';
import { internalTargets, rawHrefs, readLinks } from './links';
import { readMainText } from './main-text';
import { createSelectorBuilder } from './selector';
import { countWords } from './text';
import { sameUrlLoosely, stripFragment } from './url';

const PAGE = 'https://www.example.com/guides/cold-brew';

function doc(html: string): Document {
  return parseHTML(html).document as unknown as Document;
}

describe('selectors', () => {
  const page = doc(`<html><body>
    <div id="top"><p>a</p><p>b</p></div>
    <div><section><p>c</p><p>d</p></section></div>
    <span id="dup"></span><span id="dup"></span>
  </body></html>`);
  const selectorOf = createSelectorBuilder(page);

  test('uses a unique id', () => {
    expect(selectorOf(page.querySelector('#top')!)).toBe('#top');
  });

  test('every selector finds its element alone', () => {
    for (const el of Array.from(page.querySelectorAll('p, span, section'))) {
      const selector = selectorOf(el);
      const found = page.querySelectorAll(selector);
      expect(found.length).toBe(1);
      expect(found[0]).toBe(el);
    }
  });

  test('a duplicated id is not used', () => {
    expect(selectorOf(page.querySelectorAll('span')[1]!)).not.toContain('#dup');
  });

  test('a generated id is not used', () => {
    const generated = doc('<html><body><div id="uid_1ekcyrqq2a5"><p>a</p></div><div id=":r3:"></div></body></html>');
    const build = createSelectorBuilder(generated);
    expect(build(generated.querySelector('p')!)).toBe('p');
    expect(build(generated.querySelectorAll('div')[1]!)).toBe('body > div:nth-of-type(2)');
  });
});

describe('readDocFacts', () => {
  const page = doc(`<html lang="en"><head>
    <title>Cold brew</title><base href="https://www.example.com/">
    <meta name="description" content="How to">
    <meta name="ROBOTS" content="noindex"><meta name="googlebot" content="nosnippet"><meta name="viewport" content="x">
    <link rel="canonical" href="/guides/cold-brew">
    <link rel="alternate" hreflang="es" href="https://es.example.com/guia">
    <script type="application/ld+json">{"@graph":[{"@type":"Article"},{"@type":["BreadcrumbList","Thing"]}]}</script>
  </head><body>
    <svg><title>icon</title></svg>
    <h1>  Cold   brew </h1>
    <p>Two words <a href="/a">here</a> <a href="https://other.example/">out</a></p>
    <script>var hidden = 'not counted';</script>
  </body></html>`);
  const facts = readDocFacts(page, PAGE);

  test('reads head facts', () => {
    expect(facts.titles).toEqual(['Cold brew']);
    expect(facts.metaDescriptions).toEqual(['How to']);
    expect(facts.robotsMeta).toEqual([
      { name: 'robots', content: 'noindex' },
      { name: 'googlebot', content: 'nosnippet' },
    ]);
    expect(facts.canonicals).toEqual(['https://www.example.com/guides/cold-brew']);
    expect(facts.lang).toBe('en');
    expect(facts.hreflangCount).toBe(1);
  });

  test('reads body facts', () => {
    expect(facts.h1).toEqual(['Cold brew']);
    expect(facts.linkCount).toBe(2);
    expect(facts.internalLinkCount).toBe(1);
    expect(facts.jsonLdCount).toBe(1);
    expect(facts.jsonLdTypes).toEqual(['Article', 'BreadcrumbList', 'Thing']);
    // "icon", "Cold brew", "Two words here out": the script is not counted.
    expect(facts.wordCount).toBe(7);
  });
});

describe('links', () => {
  const live = doc(`<html><body>
    <a href="/a#top">A</a>
    <a href="/b" rel="NoFollow ugc"><img alt="Logo"></a>
    <a href="javascript:void(0)" aria-label="Menu"></a>
    <a href="mailto:x@example.com" title="Mail"></a>
    <a href="https://other.example/">Out</a>
    <a href="/a">A again</a>
  </body></html>`);
  const raw = rawHrefs(doc('<html><body><a href="/a#top">A</a></body></html>'), PAGE);
  const links = readLinks(live, PAGE, raw, createSelectorBuilder(live));

  test('reads text, rel and protocol', () => {
    expect(links.map((l) => l.textSource)).toEqual(['text', 'alt', 'aria-label', 'title', 'text', 'text']);
    expect(links[1]!.rel).toEqual(['nofollow', 'ugc']);
    expect(links[2]!.href).toBe('javascript:void(0)');
    expect(links[2]!.protocol).toBe('javascript:');
    expect(links.map((l) => l.internal)).toEqual([true, true, false, false, false, true]);
  });

  test('inRaw compares resolved hrefs, and is true when the raw HTML is missing', () => {
    expect(links.map((l) => l.inRaw)).toEqual([true, false, false, false, false, false]);
    expect(readLinks(live, PAGE, null, createSelectorBuilder(live)).every((l) => l.inRaw)).toBe(true);
  });

  test('internal targets are unique, same-origin and without fragments', () => {
    expect(internalTargets(links, 'https://www.example.com', 100)).toEqual({
      urls: ['https://www.example.com/a', 'https://www.example.com/b'],
      skipped: 0,
    });
    expect(internalTargets(links, 'https://www.example.com', 1).skipped).toBe(1);
  });
});

describe('JSON-LD', () => {
  test('parses blocks and compares with the raw HTML', () => {
    const live = doc(`<html><head>
      <script type="application/ld+json"> {"@type":"Article"} </script>
      <script type="application/ld+json">{bad</script>
    </head></html>`);
    const blocks = readJsonLd(live, rawJsonLd(doc('<script type="application/ld+json">{"@type":"Article"}</script>')));
    expect(blocks[0]).toEqual({ source: '{"@type":"Article"}', data: { '@type': 'Article' }, error: null, inRaw: true });
    expect(blocks[1]!.data).toBeNull();
    expect(blocks[1]!.error).toBeString();
    expect(blocks[1]!.inRaw).toBe(false);
  });
});

describe('hreflang', () => {
  const live = doc(`<html><head>
    <link rel="alternate" hreflang="en" href="/guides/cold-brew">
    <link rel="alternate" hreflang="es" href="https://es.example.com/guia">
    <link rel="stylesheet" hreflang="fr" href="/x.css">
  </head></html>`);

  test('reads alternates and picks the same-origin ones to check', () => {
    const facts = readHreflang(live, PAGE);
    expect(facts.map((f) => [f.lang, f.sameOrigin])).toEqual([
      ['en', true],
      ['es', false],
    ]);
    expect(sameOriginToCheck(facts)).toEqual([0]);
  });

  test('linksBackTo ignores the fragment and a trailing slash', () => {
    const alternate = doc('<link rel="alternate" hreflang="en" href="/guides/cold-brew/#x">');
    expect(linksBackTo(alternate, 'https://www.example.com/es/guia', PAGE)).toBe(true);
    expect(linksBackTo(doc('<link rel="alternate" hreflang="en" href="/other">'), PAGE, PAGE)).toBe(false);
  });
});

describe('main text', () => {
  test('prefers article, skips navigation, separates blocks', () => {
    const page = doc(`<html lang="EN"><body><nav>Menu</nav><article>
      <header>Byline</header><h1>Title</h1><p>First   line.</p><ul><li>One</li><li>Two</li></ul>
      <aside>Ad</aside><p hidden-test>Last</p>
    </article></body></html>`);
    const text = readMainText(page, () => true);
    expect(text).toEqual({ lang: 'en', text: 'Title\nFirst line.\nOne\nTwo\nLast', source: 'article', truncated: false });
  });

  test('drops elements the visibility check rejects', () => {
    const page = doc('<html><body><main><p>Shown</p><p class="x">Hidden</p></main></body></html>');
    expect(readMainText(page, (el) => !el.classList.contains('x')).text).toBe('Shown');
  });
});

describe('url and text helpers', () => {
  test('sameUrlLoosely', () => {
    expect(sameUrlLoosely('https://a.example/x/', 'https://a.example/x#y')).toBe(true);
    expect(sameUrlLoosely('https://a.example/x', 'https://a.example/y')).toBe(false);
    expect(sameUrlLoosely('not a url', 'not a url')).toBe(false);
  });

  test('stripFragment and countWords', () => {
    expect(stripFragment('https://a.example/x?q=1#top')).toBe('https://a.example/x?q=1');
    expect(countWords("L'été, c'est 12 mois — non ?")).toBe(5);
  });
});

describe('colours', () => {
  test('parses computed colour forms', () => {
    expect(parseCssColor('rgb(255, 0, 10)')).toEqual({ r: 255, g: 0, b: 10, a: 1 });
    expect(parseCssColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
    expect(parseCssColor('rgb(0 0 0 / 25%)')).toEqual({ r: 0, g: 0, b: 0, a: 0.25 });
    expect(parseCssColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseCssColor('transparent')?.a).toBe(0);
    expect(parseCssColor('oklch(0.5 0.1 200)')).toBeNull();
  });

  test('blends semi-transparent colours over a background', () => {
    expect(toHex(blendOver({ r: 0, g: 0, b: 0, a: 0.5 }, WHITE))).toBe('#808080');
    expect(toHex(blendOver({ r: 255, g: 0, b: 0, a: 1 }, WHITE))).toBe('#ff0000');
    const tint = blendOver({ r: 0, g: 0, b: 255, a: 0.5 }, { r: 255, g: 255, b: 255, a: 0 });
    expect(tint.a).toBe(0.5);
    expect(toHex(blendOver(tint, WHITE))).toBe('#8080ff');
  });

  test('WCAG large text', () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(18.66, 700)).toBe(true);
    expect(isLargeText(18.66, 400)).toBe(false);
    expect(isLargeText(16, 900)).toBe(false);
  });
});

describe('canvasBackground', () => {
  test('white on a light-only page', () => {
    expect(canvasBackground('normal', null)).toEqual(WHITE);
    expect(canvasBackground('light', null)).toEqual(WHITE);
    expect(canvasBackground('only light', 'light')).toEqual(WHITE);
    expect(canvasBackground('', null)).toEqual(WHITE);
  });

  test('unknown when the page may be dark', () => {
    expect(canvasBackground('dark', null)).toBeNull();
    expect(canvasBackground('light dark', null)).toBeNull();
    expect(canvasBackground('only dark', null)).toBeNull();
    expect(canvasBackground('normal', 'dark light')).toBeNull();
  });
});
