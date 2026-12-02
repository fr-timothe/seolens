// ==============================================================
// Name:    checks/sections/readability.test
// Goal:    Too little text, languages without a score, long sentences
//          and the page-quality reminder.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { readabilityChecks } from './readability';
import { blankSnapshot, byId, ids } from '../test-snapshot';

const EASY = 'The cat sat on the mat. It was a warm day. We had tea in the sun. ';
const LONG =
  'This sentence keeps going and going with one word after another so that it ends up far longer than the twenty five words a reader can hold at once. ';

describe('readabilityChecks', () => {
  test('too little text is one info test', () => {
    const s = blankSnapshot();
    s.text.text = 'Hello there.';
    expect(ids(readabilityChecks(s))).toEqual(['readability.too-short:info']);
  });

  test('easy English passes', () => {
    const s = blankSnapshot();
    s.text.text = EASY.repeat(10);
    expect(ids(readabilityChecks(s))).toEqual([
      'readability.ease:pass',
      'readability.long-sentences:pass',
      'readability.average:pass',
    ]);
  });

  test('several long sentences warn, with the longest found and the page-quality reminder', () => {
    const s = blankSnapshot();
    s.text.text = LONG.repeat(5);
    const long = byId(readabilityChecks(s), 'readability.long-sentences');
    expect(long).toMatchObject({ status: 'warn', measure: '5 over 25 words', found: LONG.trim() });
    expect(long.says).toContain('not how it ranks');
  });

  test('no score for German', () => {
    const s = blankSnapshot();
    s.text = { ...s.text, lang: 'de', text: 'Die Katze schläft auf dem Sofa. '.repeat(30) };
    expect(byId(readabilityChecks(s), 'readability.ease').status).toBe('info');
  });
});
