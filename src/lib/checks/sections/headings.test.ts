// ==============================================================
// Name:    checks/sections/headings.test
// Goal:    H1 count, skipped levels and empty headings, with their
//          show-on-page selectors.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { headingsChecks } from './headings';
import { blankSnapshot, byId, ids } from '../test-snapshot';

describe('headingsChecks', () => {
  test('no heading at all is one failed H1 test', () => {
    const s = blankSnapshot();
    s.headings = [];
    expect(ids(headingsChecks(s))).toEqual(['headings.h1:fail']);
  });

  test('several H1 warn', () => {
    const s = blankSnapshot();
    s.headings = [
      { level: 1, text: 'A', selector: 'h1.a' },
      { level: 1, text: 'B', selector: 'h1.b' },
    ];
    expect(byId(headingsChecks(s), 'headings.h1')).toMatchObject({ status: 'warn', measure: '2 H1' });
  });

  test('one skipped level names the heading and the level to use', () => {
    const s = blankSnapshot();
    s.headings = [
      { level: 1, text: 'Top', selector: 'h1' },
      { level: 2, text: 'Part', selector: 'h2' },
      { level: 4, text: 'Deep', selector: 'h4.deep' },
    ];
    const skip = byId(headingsChecks(s), 'headings.levels');
    expect(skip).toMatchObject({ status: 'warn', measure: 'H2, then H4', fix: 'Make “Deep” an H3.' });
    expect(skip.actions?.[0]).toMatchObject({ kind: 'show-on-page', target: { kind: 'elements', selectors: ['h4.deep'] } });
  });

  test('empty headings warn', () => {
    const s = blankSnapshot();
    s.headings.push({ level: 2, text: '', selector: 'h2.empty' });
    expect(byId(headingsChecks(s), 'headings.empty')).toMatchObject({ status: 'warn', measure: '1 of 2' });
  });
});
