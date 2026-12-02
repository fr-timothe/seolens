// ==============================================================
// Name:    checks/readability-text
// Goal:    Split a page's text into sentences and words, count syllables
//          and compute reading ease: Flesch (English), Kandel and Moles
//          (French). Heuristics, good enough to rank pages, not to grade.
// Exports: LONG_SENTENCE_WORDS, computeReadability
// Depends: checks/helpers (types only)
// ==============================================================
import type { ReadabilityStats } from './helpers';

/** Over 25 words is long: GOV.UK content design guidance ("25 words or fewer"). */
export const LONG_SENTENCE_WORDS = 25;

/** A block under 8 words without end punctuation is a heading or a label, not a sentence. */
const LABEL_MAX_WORDS = 8;

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const SENTENCE_BREAK = /(?<=[.!?…]["'”’»)]*)\s+(?=["'“‘«(]?[\p{Lu}\p{N}])/u;
const ENDS_LIKE_SENTENCE = /[.!?…:;]["'”’»)]*$/u;

function words(text: string): string[] {
  return text.match(WORD) ?? [];
}

/** Common English heuristic: vowel groups, minus silent endings. */
function syllablesEn(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length === 0) return 1;
  if (w.length <= 3) return 1;
  const core = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  return Math.max(1, core.match(/[aeiouy]{1,2}/g)?.length ?? 1);
}

/** Vowel groups, minus a silent final "e" or "es". */
function syllablesFr(word: string): number {
  const w = word.toLowerCase().replace(/[^a-zàâäéèêëîïôöùûüÿœæ]/g, '');
  if (w.length === 0) return 1;
  let groups = w.match(/[aeiouyàâäéèêëîïôöùûüÿœæ]+/g)?.length ?? 1;
  if (groups > 1 && /[^aeiouy]es?$/.test(w)) groups -= 1;
  return Math.max(1, groups);
}

function scaleFor(lang: string | null): ReadabilityStats['scale'] {
  const primary = (lang ?? '').toLowerCase().split('-')[0];
  if (primary === 'en') return 'flesch';
  if (primary === 'fr') return 'kandel-moles';
  return null;
}

/** Sentences of `text`, headings and labels left out. */
function sentences(text: string): string[] {
  return text
    .split('\n')
    .map((b) => b.trim().replace(/\s+/g, ' '))
    .filter((b) => b.length > 0 && (ENDS_LIKE_SENTENCE.test(b) || words(b).length >= LABEL_MAX_WORDS))
    .flatMap((b) => b.split(SENTENCE_BREAK))
    .filter((s) => words(s).length > 0);
}

/** Statistics and reading ease of `text`; see ReadabilityStats. Never throws. */
export function computeReadability(text: string, lang: string | null): ReadabilityStats {
  const list = sentences(text);
  const perSentence = list.map((s) => words(s));
  const all = perSentence.flat();
  const scale = scaleFor(lang);
  const count = all.length;
  const avg = list.length > 0 ? count / list.length : 0;
  let score: number | null = null;
  if (scale && count > 0) {
    const syllables = all.reduce((n, w) => n + (scale === 'flesch' ? syllablesEn(w) : syllablesFr(w)), 0);
    const perWord = syllables / count;
    // Flesch (1948): 206.835 - 1.015 ASL - 84.6 ASW. Kandel and Moles (1958): 207 - 1.015 ASL - 73.6 ASW.
    const raw = scale === 'flesch' ? 206.835 - 1.015 * avg - 84.6 * perWord : 207 - 1.015 * avg - 73.6 * perWord;
    score = Math.round(Math.min(100, Math.max(0, raw)));
  }
  const longSentences = list
    .map((s, i) => ({ s, n: perSentence[i]?.length ?? 0 }))
    .filter((x) => x.n > LONG_SENTENCE_WORDS)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.s);
  return {
    words: count,
    sentences: list.length,
    avgSentenceWords: Math.round(avg * 10) / 10,
    longSentences,
    score,
    scale,
  };
}
