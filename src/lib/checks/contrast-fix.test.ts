// ==============================================================
// Name:    checks/contrast-fix.test
// Goal:    The suggested colour passes, stays close, and goes the other
//          way when the first direction cannot pass.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { passingColour } from './contrast-fix';
import { contrastRatio } from './helpers';

describe('passingColour', () => {
  test('darkens grey text on white just enough', () => {
    const c = passingColour('#9aa3ad', '#ffffff', 4.5) ?? '';
    expect(contrastRatio(c, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c, '#ffffff')).toBeLessThan(4.7);
  });

  test('lightens text on a dark background', () => {
    const c = passingColour('#555555', '#111111', 4.5) ?? '';
    expect(contrastRatio(c, '#111111')).toBeGreaterThanOrEqual(4.5);
    expect(parseInt(c.slice(1, 3), 16)).toBeGreaterThan(0x55);
  });

  test('darkens white text on orange, since lighter is impossible', () => {
    const c = passingColour('#ffffff', '#f2a33a', 3) ?? '';
    expect(contrastRatio(c, '#f2a33a')).toBeGreaterThanOrEqual(3);
  });

  test('returns null when no text colour can pass', () => {
    expect(passingColour('#777777', '#777777', 21)).toBeNull();
  });
});
