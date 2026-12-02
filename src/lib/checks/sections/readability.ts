// ==============================================================
// Name:    checks/sections/readability
// Goal:    How easy the main text is to read: reading ease (English and
//          French), long sentences, average sentence length. Page
//          quality, never a ranking factor.
// Exports: readabilityChecks
// Depends: model/snapshot, checks/helpers, checks/readability-text,
//          checks/result, checks/format
// ==============================================================
import type { TestResult } from '../../model/types';
import type { PageSnapshot } from '../../model/snapshot';
import { readabilityStats } from '../helpers';
import { LONG_SENTENCE_WORDS } from '../readability-text';
import { makeTest } from '../result';
import { num, plural } from '../format';

const S = 'readability';
const NOT_RANKING = 'This is about how easy the page is to read, not how it ranks.';

/** Under 100 words the formulas swing too much to mean anything. */
const MIN_WORDS = 100;
/** Plain-language guidance (Oxford Guide to Plain English, GOV.UK) aims for 15 to 20 words on average. */
const AVG_SENTENCE_MAX = 20;
/** Two or more long sentences warn; a single one is fine. */
const LONG_SENTENCES_WARN = 2;
/** Flesch's own bands: 60 and over is plain English or easier, under 30 very difficult. */
const EASE_PLAIN = 60;
const EASE_HARD = 30;

function band(score: number): string {
  if (score >= 90) return 'very easy';
  if (score >= 80) return 'easy';
  if (score >= 70) return 'fairly easy';
  if (score >= 60) return 'plain';
  if (score >= 50) return 'fairly difficult';
  if (score >= 30) return 'difficult';
  return 'very difficult';
}

function wordCount(text: string): number {
  return text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
}

/** Readability tests of the page's main text. Never throws. */
export function readabilityChecks(s: PageSnapshot): TestResult[] {
  const st = readabilityStats(s.text.text, s.text.lang);
  if (st.words < MIN_WORDS) {
    return [
      makeTest(S, 'too-short', 'info', 'Too little text to measure', {
        measure: plural(wordCount(s.text.text), 'word'),
        found: `Reading ease needs at least ${MIN_WORDS} words of sentences`,
      }),
    ];
  }
  const out: TestResult[] = [];
  const formula = st.scale === 'flesch' ? 'Flesch reading ease' : 'Kandel and Moles';
  if (st.score === null) {
    out.push(
      makeTest(S, 'ease', 'info', 'No reading ease score for this language', {
        found: s.text.lang ? `Language: ${s.text.lang}. SEOLens scores English and French.` : 'The page declares no language',
      }),
    );
  } else if (st.score >= EASE_PLAIN) {
    out.push(makeTest(S, 'ease', 'pass', 'Reading ease is good', { measure: num(st.score), found: `${formula}: ${band(st.score)}` }));
  } else {
    out.push(
      makeTest(S, 'ease', 'warn', st.score < EASE_HARD ? 'The text is hard to read' : 'The text is fairly hard to read', {
        measure: num(st.score),
        says: `${formula} gives ${st.score} out of 100: ${band(st.score)}. ${NOT_RANKING}`,
        fix: 'Use shorter sentences and everyday words. Aim for 60 or more.',
      }),
    );
  }
  const longest = st.longSentences[0];
  if (st.longSentences.length >= LONG_SENTENCES_WARN && longest) {
    const n = wordCount(longest);
    out.push(
      makeTest(S, 'long-sentences', 'warn', 'Some sentences are long', {
        measure: `${st.longSentences.length} over ${LONG_SENTENCE_WORDS} words`,
        says: `Long sentences are harder to follow, on a phone even more. ${NOT_RANKING} The longest has ${n} words:`,
        found: longest,
        fix: 'Split them in two, one idea per sentence.',
      }),
    );
  } else {
    out.push(
      makeTest(S, 'long-sentences', 'pass', 'Sentences stay short', {
        found: longest ? `One sentence has over ${LONG_SENTENCE_WORDS} words` : `None over ${LONG_SENTENCE_WORDS} words`,
      }),
    );
  }
  const avg = `${num(Math.round(st.avgSentenceWords))} words`;
  if (st.avgSentenceWords <= AVG_SENTENCE_MAX) {
    out.push(makeTest(S, 'average', 'pass', 'Sentences are short on average', { measure: avg, found: `Under ${AVG_SENTENCE_MAX} words` }));
  } else {
    out.push(
      makeTest(S, 'average', 'warn', 'Sentences are long on average', {
        measure: avg,
        says: `Plain-language guides aim for 15 to 20 words per sentence on average. ${NOT_RANKING}`,
        fix: 'Cut long sentences in two and drop words that add nothing.',
      }),
    );
  }
  return out;
}
