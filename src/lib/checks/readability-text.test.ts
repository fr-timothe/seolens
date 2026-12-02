// ==============================================================
// Name:    checks/readability-text.test
// Goal:    Sentence splitting, the formula per language and long
//          sentences.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { computeReadability } from './readability-text';

const LONG =
  'This sentence keeps going and going with one word after another so that it ends up far longer than the twenty five words a reader can hold at once.';

describe('computeReadability', () => {
  test('splits sentences and leaves headings out', () => {
    const st = computeReadability('Heading here\nThe cat sat. The dog ran! Did it rain?\nShort line.', 'en');
    expect(st.sentences).toBe(4);
    expect(st.words).toBe(11);
    expect(st.avgSentenceWords).toBe(2.8);
  });

  test('scores plain English high and picks Flesch', () => {
    const st = computeReadability('The cat sat on the mat. It was a warm day. We had tea in the sun.', 'en-GB');
    expect(st.scale).toBe('flesch');
    expect(st.score ?? 0).toBeGreaterThan(90);
  });

  test('uses Kandel and Moles for French and no formula for German', () => {
    expect(computeReadability('Le chat dort sur le lit. Il fait beau.', 'fr').scale).toBe('kandel-moles');
    const de = computeReadability('Die Katze schläft. Es ist warm.', 'de');
    expect(de.scale).toBeNull();
    expect(de.score).toBeNull();
  });

  test('lists sentences over 25 words, longest first', () => {
    const st = computeReadability(`Short one. ${LONG} And more words here, but well under the limit of the long ones.`, 'en');
    expect(st.longSentences).toEqual([LONG]);
  });
});
