// ==============================================================
// Name:    collect/cls.test
// Goal:    CLS session windows: gaps of 1 s and windows of 5 s.
// Depends: bun:test, collect/cls
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { worstSessionWindow } from './cls';

const shift = (startTime: number, value: number) => ({ startTime, value, sources: [] as string[] });

describe('worstSessionWindow', () => {
  test('no shift gives 0', () => {
    expect(worstSessionWindow([]).value).toBe(0);
  });

  test('shifts less than 1 s apart add up', () => {
    const worst = worstSessionWindow([shift(100, 0.05), shift(900, 0.05), shift(1800, 0.02)]);
    expect(worst.value).toBeCloseTo(0.12);
    expect(worst.shifts).toHaveLength(3);
  });

  test('a gap of 1 s or more starts a new window; the largest wins', () => {
    const worst = worstSessionWindow([shift(0, 0.1), shift(1500, 0.05), shift(2000, 0.08)]);
    expect(worst.value).toBeCloseTo(0.13);
    expect(worst.shifts.map((s) => s.startTime)).toEqual([1500, 2000]);
  });

  test('a window is cut after 5 s even without a gap', () => {
    const shifts = Array.from({ length: 12 }, (_, i) => shift(i * 600, 0.01));
    // 0..4800 fits in the first window (9 shifts); 5400 starts the next.
    expect(worstSessionWindow(shifts).value).toBeCloseTo(0.09);
  });
});
