// ==============================================================
// Name:    checks/sections/contrast.test
// Goal:    Failing pairs for normal and large text, the computed fix,
//          the passing pairs and skipped elements.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { contrastChecks } from './contrast';
import { blankSnapshot, byId, ids } from '../test-snapshot';

describe('contrastChecks', () => {
  test('all pairs above AA pass', () => {
    expect(ids(contrastChecks(blankSnapshot()))).toEqual(['contrast.passing:pass']);
  });

  test('normal and large failures are separate, each with a passing colour', () => {
    const s = blankSnapshot();
    s.contrast.pairs.push(
      { fg: '#999999', bg: '#ffffff', large: false, count: 3, sample: 'Grey', selectors: ['small'] },
      { fg: '#999999', bg: '#ffffff', large: true, count: 1, sample: 'Big grey', selectors: ['h2'] },
      { fg: '#cccccc', bg: '#ffffff', large: true, count: 1, sample: 'Pale', selectors: ['h3'] },
    );
    s.contrast.skipped = 2;
    const r = contrastChecks(s);
    expect(ids(r)).toEqual(['contrast.normal:fail', 'contrast.large:fail', 'contrast.passing:pass', 'contrast.skipped:info']);
    const normal = byId(r, 'contrast.normal');
    expect(normal.found).toBe('#999999 on #FFFFFF: 2.8:1 (Grey)');
    expect(normal.fix).toMatch(/^Use #[0-9A-F]{6} instead of #999999: 4\.\d:1 on #FFFFFF\.$/);
    expect(byId(r, 'contrast.large').measure).toBe('2 colour pairs');
  });
});
