// ==============================================================
// Name:    collect/caps.test
// Goal:    Unit tests of the snapshot size caps: long hrefs cut and not
//          checked, headings and JSON-LD blocks capped, large JSON-LD
//          data dropped.
// Depends: bun:test, linkedom, collect/*
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { parseHTML } from 'linkedom';
import { MAX_HEADINGS, readHeadings } from './headings';
import { MAX_BLOCKS, MAX_DATA, readJsonLd, TOO_LARGE } from './json-ld';
import { capHref, internalTargets, isTruncatedHref, MAX_HREF, readLinks } from './links';
import { createSelectorBuilder } from './selector';

const PAGE = 'https://www.example.com/a';

function doc(html: string): Document {
  return parseHTML(html).document as unknown as Document;
}

describe('href cap', () => {
  test('keeps a short href as is', () => {
    expect(capHref(PAGE)).toBe(PAGE);
    expect(isTruncatedHref(PAGE)).toBe(false);
  });

  test('cuts a long href and marks it', () => {
    const long = `${PAGE}?q=${'x'.repeat(3000)}`;
    const cut = capHref(long);
    expect(cut.length).toBe(MAX_HREF);
    expect(isTruncatedHref(cut)).toBe(true);
  });

  test('an href of exactly the cap is not cut', () => {
    const exact = `${PAGE}?q=${'x'.repeat(MAX_HREF - PAGE.length - 3)}`;
    expect(exact.length).toBe(MAX_HREF);
    expect(capHref(exact)).toBe(exact);
    expect(isTruncatedHref(exact)).toBe(false);
  });

  test('cut links are kept but never checked', () => {
    const long = `/b?q=${'x'.repeat(3000)}`;
    const page = doc(`<html><body><a href="${long}">long</a><a href="/c">c</a></body></html>`);
    const links = readLinks(page, PAGE, null, createSelectorBuilder(page));
    expect(links).toHaveLength(2);
    expect(isTruncatedHref(links[0]!.href)).toBe(true);
    expect(internalTargets(links, 'https://www.example.com', 100)).toEqual({
      urls: ['https://www.example.com/c'],
      skipped: 0,
    });
  });
});

describe('heading cap', () => {
  test('keeps the first MAX_HEADINGS', () => {
    const page = doc(`<html><body>${'<h2>x</h2>'.repeat(MAX_HEADINGS + 5)}</body></html>`);
    expect(readHeadings(page, createSelectorBuilder(page))).toHaveLength(MAX_HEADINGS);
  });
});

describe('JSON-LD caps', () => {
  const script = (json: string): string => `<script type="application/ld+json">${json}</script>`;

  test('keeps the first MAX_BLOCKS blocks', () => {
    const page = doc(`<html><head>${script('{"@type":"Thing"}').repeat(MAX_BLOCKS + 3)}</head></html>`);
    expect(readJsonLd(page, null)).toHaveLength(MAX_BLOCKS);
  });

  test('drops data over MAX_DATA and says why', () => {
    const big = JSON.stringify({ '@type': 'Thing', description: 'y'.repeat(MAX_DATA) });
    const [block] = readJsonLd(doc(`<html><head>${script(big)}</head></html>`), null);
    expect(block!.data).toBeNull();
    expect(block!.error).toStartWith(TOO_LARGE);
    expect(block!.error).toContain('kB');
  });

  test('keeps data under MAX_DATA', () => {
    const [block] = readJsonLd(doc(`<html><head>${script('{"@type":"Thing"}')}</head></html>`), null);
    expect(block).toMatchObject({ data: { '@type': 'Thing' }, error: null });
  });
});
