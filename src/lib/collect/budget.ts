// ==============================================================
// Name:    collect/budget
// Goal:    One time budget for the collector's requests, so a slow site
//          cannot keep the quick view on "Analysing the page" for minutes.
// Exports: NETWORK_BUDGET_MS, Clock, deadlineFrom, mapUntil
// ==============================================================

/**
 * Time after the start of an analysis when no new request starts (15 s).
 * One hanging URL costs up to 16 s (8 s timeout plus the redirect probe),
 * and 100 link checks run 6 at a time: without a budget a slow site takes
 * minutes. Requests already sent finish under their own timeout.
 */
export const NETWORK_BUDGET_MS = 15_000;

/** Current time in epoch ms; Date.now outside tests. */
export type Clock = () => number;

/** The deadline (epoch ms) of an analysis started at `start`. */
export function deadlineFrom(start: number): number {
  return start + NETWORK_BUDGET_MS;
}

/**
 * Runs `task` on each item, `limit` at a time, in input order, and starts
 * none once `now()` reaches `deadline`. Results are in input order;
 * `undefined` marks an item that was never started. Rejects when a task does.
 */
export async function mapUntil<T, R>(
  items: readonly T[],
  limit: number,
  deadline: number,
  task: (item: T) => Promise<R>,
  now: Clock = Date.now,
): Promise<(R | undefined)[]> {
  const results = new Array<R | undefined>(items.length).fill(undefined);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length && now() < deadline) {
      const index = next++;
      results[index] = await task(items[index]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
