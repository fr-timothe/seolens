// ==============================================================
// Name:    collect/budget.test
// Goal:    Unit tests of the network budget: no task starts after the
//          deadline, unstarted items are marked, a failed probe is not
//          repeated after the deadline.
// Depends: bun:test, collect/budget, collect/net
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { deadlineFrom, mapUntil, NETWORK_BUDGET_MS } from './budget';
import { failedFetch } from './net';

describe('mapUntil', () => {
  test('runs every item before the deadline, in input order', async () => {
    const out = await mapUntil([1, 2, 3], 2, 100, async (n) => n * 10, () => 0);
    expect(out).toEqual([10, 20, 30]);
  });

  test('starts nothing once the clock reaches the deadline', async () => {
    let clock = 0;
    const started: number[] = [];
    const out = await mapUntil(
      [1, 2, 3, 4, 5],
      2,
      20,
      async (n) => {
        started.push(n);
        clock += 10; // Each task takes 10 ms of the fake clock.
        return n;
      },
      () => clock,
    );
    expect(started).toEqual([1, 2]);
    expect(out).toEqual([1, 2, undefined, undefined, undefined]);
  });

  test('a past deadline starts nothing', async () => {
    const out = await mapUntil(['a'], 6, 0, async (s) => s, () => 1);
    expect(out).toEqual([undefined]);
  });
});

describe('deadline', () => {
  test('is the budget after the start', () => {
    expect(deadlineFrom(1000)).toBe(1000 + NETWORK_BUDGET_MS);
  });

  test('failedFetch does not ask again after it', async () => {
    const original = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      throw new Error('unreachable');
    }) as unknown as typeof fetch;
    try {
      const result = await failedFetch('https://example.com/x', new TypeError('Failed to fetch'), Date.now() - 1);
      expect(result).toEqual({ redirected: false, error: 'TypeError: Failed to fetch' });
      expect(calls).toBe(0);
    } finally {
      globalThis.fetch = original;
    }
  });
});
