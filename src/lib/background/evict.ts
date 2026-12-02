// ==============================================================
// Name:    background/evict
// Goal:    Make room in storage.session (10 MB in Chrome) for a new
//          report: drop other tabs' stale reports first, then the oldest.
// Exports: SESSION_QUOTA, StoredEntry, isQuotaError, pickEvictions,
//          freeSpaceFor
// Depends: wxt/browser, storage, model/snapshot
// ==============================================================
import { browser } from 'wxt/browser';
import type { StoredReport } from '../model/snapshot';
import { tabKey } from '../storage';

/** storage.session quota in Chrome (QUOTA_BYTES, 10 MB). */
export const SESSION_QUOTA = 10 * 1024 * 1024;

/** A stored report as eviction sees it. */
export interface StoredEntry {
  tabId: number;
  stale: boolean;
  takenAt: number;
  /** Approximate bytes: key and JSON value lengths, as Chrome counts them. */
  size: number;
}

/** True when `err` is a storage quota error (Chrome: "quota bytes exceeded"). */
export function isQuotaError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /quota/i.test(message);
}

/**
 * Tab ids whose reports to remove to free `needed` bytes: stale ones
 * first, then the oldest. Empty when `needed` is not positive; every entry
 * when they do not free enough together.
 */
export function pickEvictions(entries: readonly StoredEntry[], needed: number): number[] {
  if (needed <= 0) return [];
  const order = [...entries].sort((a, b) => Number(b.stale) - Number(a.stale) || a.takenAt - b.takenAt);
  const picked: number[] = [];
  let freed = 0;
  for (const entry of order) {
    if (freed >= needed) break;
    picked.push(entry.tabId);
    freed += entry.size;
  }
  return picked;
}

const sizeOf = (key: string, value: unknown): number => key.length + JSON.stringify(value).length;

/**
 * Removes other tabs' reports until `report` fits in the quota. Removes
 * nothing when the report alone is larger than the quota. Rejects when
 * storage does.
 */
export async function freeSpaceFor(report: StoredReport): Promise<void> {
  const own = tabKey(report.tabId);
  const newSize = sizeOf(own, report);
  if (newSize > SESSION_QUOTA) return;
  const all = await browser.storage.session.get(null);
  let used = 0;
  const entries: StoredEntry[] = [];
  for (const [key, value] of Object.entries(all)) {
    if (key === own) continue;
    const size = sizeOf(key, value);
    used += size;
    if (!key.startsWith('tab:')) continue;
    const stored = value as Partial<StoredReport>;
    entries.push({
      tabId: Number(key.slice(4)),
      stale: stored.stale === true,
      takenAt: stored.snapshot?.takenAt ?? 0,
      size,
    });
  }
  const evict = pickEvictions(entries, used + newSize - SESSION_QUOTA);
  if (evict.length) await browser.storage.session.remove(evict.map(tabKey));
}
