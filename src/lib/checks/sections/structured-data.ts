// ==============================================================
// Name:    checks/sections/structured-data
// Goal:    JSON-LD: valid JSON, a schema.org context, the types found,
//          and the required and recommended properties of Google's
//          common rich result types, with a corrected snippet to copy.
// Exports: structuredDataChecks
// Depends: model/snapshot, checks/result, checks/format, checks/jsonld,
//          checks/schema-rules
// ==============================================================
import type { TestResult } from '../../model/types';
import type { PageSnapshot } from '../../model/snapshot';
import { makeTest } from '../result';
import { joinWords, plural, shorten } from '../format';
import { isObject, isTooLarge, itemTypes, jsonLdItems, type JsonObject } from '../jsonld';
import { missingRecommended, missingRequired, ruleFor, type SchemaRule } from '../schema-rules';

const S = 'structured-data';

/** Why a recommended property matters, for the most common ones. */
const WHY: Readonly<Record<string, string>> = {
  dateModified: 'Google uses it to show when the page was last updated.',
  datePublished: 'Google uses it to show the date of the page in the result.',
  image: 'Google uses it for the image of the result.',
  author: 'Google uses it to show who wrote the content.',
  headline: 'Google uses it as the title of the article in rich results.',
  logo: 'Google can show it in the knowledge panel and next to results.',
  aggregateRating: 'Ratings can show as stars in the result.',
};

function isoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** A placeholder value for a missing property, to fill in after copying. */
function placeholder(prop: string, s: PageSnapshot): unknown {
  if (/^date|Date$/.test(prop)) return isoDate(s.takenAt);
  if (prop === 'image' || prop === 'logo' || prop === 'thumbnailUrl') return `${s.origin}/image.jpg`;
  if (prop === 'url') return s.url;
  if (prop === 'name' || prop === 'headline') return s.title;
  if (prop === 'description') return s.rendered.metaDescriptions[0] ?? 'One or two sentences about the page';
  if (prop === 'author') return { '@type': 'Person', name: 'Author name' };
  if (prop === 'sameAs') return ['https://profile.example/your-page'];
  return 'TODO';
}

function snippet(item: JsonObject, add: string[], s: PageSnapshot): string {
  const fixed: JsonObject = { '@context': 'https://schema.org', ...item };
  for (const prop of add) fixed[prop] = placeholder(prop, s);
  return `<script type="application/ld+json">\n${JSON.stringify(fixed, null, 2)}\n</script>`;
}

function syntaxTests(s: PageSnapshot): TestResult[] {
  const large = s.jsonLd.filter(isTooLarge);
  const broken = s.jsonLd.filter((b) => b.error !== null && !isTooLarge(b));
  const valid = s.jsonLd.filter((b) => b.error === null);
  const out: TestResult[] = [];
  if (large.length > 0) {
    out.push(
      makeTest(S, 'too-large', 'info', large.length === 1 ? 'A JSON-LD block is too large to check' : `${large.length} JSON-LD blocks are too large to check`, {
        measure: `${large.length} of ${plural(s.jsonLd.length, 'block')}`,
        says: 'The block is valid JSON, but SEOLens keeps at most 100 kB of each block, so its types and fields are not checked.',
        found: large.map((b) => `${b.error}\n${shorten(b.source, 120)}`).join('\n\n'),
        mono: true,
        fix: 'Test this block with the Rich Results Test.',
      }),
    );
  }
  if (broken.length > 0) {
    out.push(
      makeTest(S, 'syntax', 'fail', broken.length === 1 ? 'A JSON-LD block is not valid JSON' : `${broken.length} JSON-LD blocks are not valid JSON`, {
        measure: `${broken.length} of ${plural(s.jsonLd.length, 'block')}`,
        says: 'Search engines skip a block they cannot parse, with every type in it.',
        found: broken.map((b) => `${b.error}\n${shorten(b.source, 120)}`).join('\n\n'),
        mono: true,
        fix: 'Fix the syntax (a missing comma or quote, a trailing comma), then test it with the Rich Results Test.',
      }),
    );
  }
  if (valid.length > 0) {
    const types = [...new Set(valid.flatMap((b) => jsonLdItems(b.data).flatMap(itemTypes)))].sort();
    out.push(
      makeTest(S, 'valid', 'pass', 'JSON-LD is valid', {
        measure: plural(valid.length, 'block'),
        found: types.length > 0 ? types.join(', ') : 'No @type in the blocks',
      }),
    );
  }
  const roots = valid.flatMap((b) => (Array.isArray(b.data) ? b.data : [b.data])).filter(isObject);
  const noContext = roots.filter((r) => !JSON.stringify(r['@context'] ?? '').includes('schema.org'));
  if (noContext.length > 0) {
    out.push(
      makeTest(S, 'context', 'fail', 'JSON-LD has no schema.org @context', {
        measure: plural(noContext.length, 'item'),
        says: 'Without "@context": "https://schema.org", search engines cannot tell what the types mean.',
        found: noContext.map((r) => shorten(JSON.stringify(r), 100)).join('\n'),
        mono: true,
        fix: 'Add "@context": "https://schema.org" at the top of each block.',
      }),
    );
  }
  return out;
}

function trail(item: JsonObject): string {
  const list = item['itemListElement'];
  if (!Array.isArray(list)) return '';
  return list
    .filter(isObject)
    .map((li) => (typeof li['name'] === 'string' ? li['name'] : isObject(li['item']) ? String(li['item']['name'] ?? '?') : '?'))
    .join(' › ');
}

function itemTests(s: PageSnapshot, item: JsonObject, rule: SchemaRule, key: string): TestResult[] {
  const type = itemTypes(item)[0] ?? rule.name;
  const out: TestResult[] = [];
  if (rule.required.length > 0) {
    const missing = missingRequired(item, rule);
    if (missing.length > 0) {
      out.push(
        makeTest(S, `${key}.required`, 'fail', missing.length === 1 ? `${type} has no ${missing[0]}` : `${type} lacks ${missing.length} required fields`, {
          measure: 'Required',
          says: `Without ${missing.length === 1 ? 'it' : 'them'}, the page cannot get the ${type} rich result.`,
          found: missing.join(', '),
          mono: true,
          fix: `Add ${joinWords(missing.map((m) => `"${m}"`))} to the ${type} block.`,
        }),
      );
    } else {
      const present = rule.name === 'BreadcrumbList' ? trail(item) : rule.required.map((r) => (typeof r === 'string' ? r : r.join(' or '))).join(', ');
      out.push(makeTest(S, `${key}.required`, 'pass', `${type} has its required fields`, { found: present }));
    }
  }
  if (rule.recommended.length > 0) {
    const missing = missingRecommended(item, rule);
    if (missing.length > 0) {
      const one = missing.length === 1 ? missing[0] : undefined;
      out.push(
        makeTest(S, `${key}.recommended`, 'warn', one ? `${type} has no ${one}` : `${type} lacks ${missing.length} recommended fields`, {
          measure: 'Recommended',
          says: (one && WHY[one]) ?? 'Recommended fields are optional, but they give search engines more to show in the result.',
          found: missing.join(', '),
          mono: true,
          fix: one
            ? `Add "${one}" to the ${type} block. The copied JSON-LD has a placeholder to replace.`
            : `Add ${joinWords(missing.map((m) => `"${m}"`))} to the ${type} block. The copied JSON-LD has placeholders to replace.`,
          actions: [{ kind: 'copy', label: 'Copy JSON-LD', text: snippet(item, missing, s) }],
        }),
      );
    } else {
      out.push(
        makeTest(S, `${key}.recommended`, 'pass', `${type} has the recommended fields`, { found: rule.recommended.join(', ') }),
      );
    }
  }
  return out;
}

/** Structured data tests; one info test when the page has no JSON-LD. Never throws. */
export function structuredDataChecks(s: PageSnapshot): TestResult[] {
  if (s.jsonLd.length === 0) {
    return [makeTest(S, 'none', 'info', 'No structured data', { found: 'No JSON-LD block on this page' })];
  }
  const out = syntaxTests(s);
  const used = new Map<string, number>();
  for (const block of s.jsonLd) {
    if (block.error !== null) continue;
    for (const item of jsonLdItems(block.data)) {
      const rule = ruleFor(itemTypes(item));
      if (!rule) continue;
      const base = (itemTypes(item)[0] ?? rule.name).toLowerCase();
      const n = (used.get(base) ?? 0) + 1;
      used.set(base, n);
      out.push(...itemTests(s, item, rule, n === 1 ? base : `${base}-${n}`));
    }
  }
  return out;
}
