// ==============================================================
// Name:    checks/lang-codes.test
// Goal:    hreflang and <html lang> validation, and the size of the
//          embedded ISO code lists.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { ISO_3166_1, ISO_639_1, hreflangProblem, langProblem } from './lang-codes';

describe('code lists', () => {
  test('hold every ISO 639-1 and ISO 3166-1 alpha-2 code', () => {
    expect(ISO_639_1.size).toBe(183);
    expect(ISO_3166_1.size).toBe(249);
  });
});

describe('hreflangProblem', () => {
  test('accepts language, script and region forms', () => {
    for (const code of ['en', 'es-MX', 'ES-mx', 'zh-Hant', 'zh-Hant-TW', 'x-default', 'X-Default']) {
      expect(hreflangProblem(code)).toBeNull();
    }
  });

  test('explains common mistakes', () => {
    expect(hreflangProblem('en-UK')).toContain('use GB');
    expect(hreflangProblem('en_US')).toContain('hyphen');
    expect(hreflangProblem('us')).toContain('country code alone');
    expect(hreflangProblem('xx')).toContain('not an ISO 639-1');
    expect(hreflangProblem('en-ZZ')).toContain('not an ISO 3166-1');
    expect(hreflangProblem('en-US-x')).toContain('unexpected part');
  });
});

describe('langProblem', () => {
  test('accepts BCP 47 tags, rejects unknown two-letter languages', () => {
    expect(langProblem('en-US')).toBeNull();
    expect(langProblem('fil')).toBeNull();
    expect(langProblem('qq')).not.toBeNull();
    expect(langProblem('en US')).not.toBeNull();
  });
});
