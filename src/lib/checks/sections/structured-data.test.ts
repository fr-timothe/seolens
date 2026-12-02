// ==============================================================
// Name:    checks/sections/structured-data.test
// Goal:    Parse errors, @context, required and recommended properties,
//          and the corrected snippet to copy.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { structuredDataChecks } from './structured-data';
import { blankSnapshot, byId, ids } from '../test-snapshot';
import type { JsonLdBlock } from '../../model/snapshot';

const block = (data: unknown): JsonLdBlock => ({ source: JSON.stringify(data), data, error: null, inRaw: true });

describe('structuredDataChecks', () => {
  test('no JSON-LD is one info test', () => {
    expect(ids(structuredDataChecks(blankSnapshot()))).toEqual(['structured-data.none:info']);
  });

  test('a parse error fails, valid blocks list their types', () => {
    const s = blankSnapshot();
    s.jsonLd = [
      { source: '{"a":', data: null, error: 'Unexpected end of JSON input', inRaw: true },
      block({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite' }, { '@type': 'WebPage' }] }),
    ];
    const r = structuredDataChecks(s);
    expect(byId(r, 'structured-data.syntax').status).toBe('fail');
    expect(byId(r, 'structured-data.valid')).toMatchObject({ status: 'pass', found: 'WebPage, WebSite' });
  });

  test('a block too large to keep is information, not a parse error', () => {
    const s = blankSnapshot();
    s.jsonLd = [{ source: '{"@graph":[', data: null, error: 'Too large to keep (180 kB)', inRaw: true }];
    const r = structuredDataChecks(s);
    expect(ids(r)).toEqual(['structured-data.too-large:info']);
    expect(byId(r, 'structured-data.too-large').found).toStartWith('Too large to keep (180 kB)');
  });

  test('a block without schema.org context fails', () => {
    const s = blankSnapshot();
    s.jsonLd = [block({ '@type': 'Organization', name: 'X' })];
    expect(byId(structuredDataChecks(s), 'structured-data.context').status).toBe('fail');
  });

  test('missing required fields fail, missing recommended warn with a snippet', () => {
    const s = blankSnapshot();
    s.jsonLd = [block({ '@context': 'https://schema.org', '@type': 'Event', name: 'Fair', image: 'i.jpg' })];
    const r = structuredDataChecks(s);
    expect(byId(r, 'structured-data.event.required')).toMatchObject({ status: 'fail', found: 'startDate, location' });
    const rec = byId(r, 'structured-data.event.recommended');
    expect(rec.status).toBe('warn');
    const copy = rec.actions?.[0];
    expect(copy?.kind).toBe('copy');
    if (copy?.kind === 'copy') {
      const json = JSON.parse(copy.text.replace(/^<script[^>]*>|<\/script>$/g, '')) as Record<string, unknown>;
      expect(json['endDate']).toBe('2026-12-02');
      expect(json['name']).toBe('Fair');
    }
  });

  test('Article has no required fields; one missing recommended field is named', () => {
    const s = blankSnapshot();
    s.jsonLd = [
      block({ '@context': 'https://schema.org', '@type': 'Article', headline: 'H', image: 'i', datePublished: '2026-01-01', author: { name: 'A' } }),
    ];
    expect(ids(structuredDataChecks(s))).toEqual(['structured-data.valid:pass', 'structured-data.article.recommended:warn']);
    expect(byId(structuredDataChecks(s), 'structured-data.article.recommended').title).toBe('Article has no dateModified');
  });

  test('Product needs a name and one of offers, review or aggregateRating', () => {
    const s = blankSnapshot();
    s.jsonLd = [block({ '@context': 'https://schema.org', '@type': 'Product', name: 'P' })];
    expect(byId(structuredDataChecks(s), 'structured-data.product.required').found).toBe('review or aggregateRating or offers');
  });

  test('breadcrumbs check their items', () => {
    const s = blankSnapshot();
    s.jsonLd = [
      block({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home' }, { '@type': 'ListItem', position: 2, name: 'Here' }],
      }),
    ];
    expect(byId(structuredDataChecks(s), 'structured-data.breadcrumblist.required').found).toBe('itemListElement[0].item');
  });
});
