// ==============================================================
// Name:    checks/sections/title-description
// Goal:    The title and meta description as a search result shows them:
//          present once, not too short, and not cut at the pixel limits
//          of a desktop result.
// Exports: titleDescriptionChecks
// Depends: model/snapshot, serp, checks/context, checks/result,
//          checks/format
// ==============================================================
import type { TestAction, TestResult } from '../../model/types';
import type { PageSnapshot } from '../../model/snapshot';
import type { CheckContext } from '../context';
import { SERP, fitToWidth } from '../../serp';
import { makeTest } from '../result';
import { num, plural } from '../format';

const S = 'title-description';

/**
 * Under 30 characters a title leaves most of the result unused; under 70 a description
 * says little. Google sets no minimum: these are common editorial rules of thumb.
 */
const SHORT_TITLE_CHARS = 30;
const SHORT_DESCRIPTION_CHARS = 70;

const SERP_ACTION: TestAction = { kind: 'open-page', label: 'Open SERP preview', page: 'serp' };

const clean = (v: string): string => v.replace(/\s+/g, ' ').trim();

function countTest(kind: 'title' | 'description', values: string[]): TestResult {
  const isTitle = kind === 'title';
  const name = isTitle ? 'title-count' : 'description-count';
  const filled = values.map(clean).filter(Boolean);
  if (values.length === 0 || filled.length === 0) {
    const empty = values.length > 0;
    if (isTitle) {
      return makeTest(S, name, 'fail', empty ? 'Title tag is empty' : 'No title tag', {
        measure: 'Missing',
        says: 'The title is the headline of the search result. Without one, search engines write their own.',
        fix: 'Add a <title> to the head: what the page is about, then the site name.',
      });
    }
    return makeTest(S, name, 'warn', empty ? 'Meta description is empty' : 'No meta description', {
      measure: 'Missing',
      says: 'The search engine writes its own snippet from the page text, which may not make people click.',
      fix: 'Add <meta name="description" content="…"> with one or two sentences, about 150 characters.',
    });
  }
  const label = isTitle ? 'title tags' : 'meta descriptions';
  if (values.length > 1) {
    return makeTest(S, name, 'warn', `Several ${label}`, {
      measure: num(values.length),
      says: isTitle
        ? 'Browsers show the first one; search engines may pick either.'
        : 'Search engines may pick either, or ignore both.',
      found: filled.join('\n'),
      fix: `Keep one ${isTitle ? '<title>' : 'meta description'} in the head.`,
    });
  }
  return makeTest(S, name, 'pass', isTitle ? 'One title tag' : 'One meta description', {
    found: 'No duplicate in the head',
  });
}

function widthTest(kind: 'title' | 'description', value: string, ctx: CheckContext): TestResult {
  const isTitle = kind === 'title';
  const { font, limit } = isTitle ? SERP.title : SERP.description;
  const name = isTitle ? 'title-width' : 'description-width';
  const label = isTitle ? 'Title' : 'Meta description';
  const fit = fitToWidth(value, font, limit, (t, f) => ctx.measureText(t, f));
  const measure = `${num(Math.round(fit.width))} of ${num(limit)} px`;
  if (fit.cut) {
    return makeTest(S, name, 'warn', `${label} gets cut`, {
      measure,
      says: `Desktop results show about ${num(limit)} px of ${isTitle ? 'title' : 'description'}, so the last ${plural(fit.overflowChars, 'character')} will be cut.`,
      found: value,
      fix: isTitle
        ? 'Put the words that matter first and aim for about 55 characters. Try versions on the SERP preview page.'
        : 'Aim for about 150 characters. Try versions on the SERP preview page.',
      actions: [SERP_ACTION],
    });
  }
  const short = isTitle ? SHORT_TITLE_CHARS : SHORT_DESCRIPTION_CHARS;
  if (value.length < short) {
    return makeTest(S, name, 'warn', `${label} is short`, {
      measure: plural(value.length, 'character'),
      says: isTitle
        ? 'A short title leaves room unused in the result, room that could tell searchers why to pick this page.'
        : 'A short description leaves room unused, and search engines often replace it with text from the page.',
      found: value,
      fix: isTitle
        ? 'Add what makes the page different: the topic, a benefit, the brand. Aim for 50 to 60 characters.'
        : 'Say what the page offers in one or two sentences, about 150 characters.',
      actions: [SERP_ACTION],
    });
  }
  return makeTest(S, name, 'pass', isTitle ? 'Title fits' : 'Meta description fits', { measure, found: value });
}

/** Title and description tests; pixel widths come from `ctx.measureText`. Never throws. */
export function titleDescriptionChecks(s: PageSnapshot, ctx: CheckContext): TestResult[] {
  const out: TestResult[] = [];
  for (const kind of ['title', 'description'] as const) {
    const values = kind === 'title' ? s.rendered.titles : s.rendered.metaDescriptions;
    out.push(countTest(kind, values));
    const first = values.map(clean).find(Boolean);
    if (first) out.push(widthTest(kind, first, ctx));
  }
  return out;
}
