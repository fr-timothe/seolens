// ==============================================================
// Name:    ui/vitals
// Goal:    How one Core Web Vital reads on its card: the figure and its
//          unit, the rating in words, and where it sits on the good,
//          needs improvement and poor scale.
// Exports: MetricView, metricView, formatThreshold
// Depends: model/types, checks/helpers
// ==============================================================
import { CWV_THRESHOLDS, rate, type MetricId } from '../checks/helpers';
import type { Status } from '../model/types';

export interface MetricView {
  /** "2.1", "240", "0.18", or "–" when not measured. */
  value: string;
  unit: string;
  status: Status;
  rating: string;
  /** Widths of the good, needs improvement and poor zones; missing when not measured. */
  zones?: readonly [number, number, number];
  /** Where the value sits on the scale, 0 to 100. */
  pos: number;
  labels: readonly [string, string];
}

const RATING = {
  good: { status: 'pass', rating: 'Good' },
  'needs-improvement': { status: 'warn', rating: 'Needs work' },
  poor: { status: 'fail', rating: 'Poor' },
} as const;

/** A threshold with its unit: "2.5 s", "200 ms", "0.1". */
export function formatThreshold(metric: MetricId, value: number): string {
  if (metric === 'cls') return String(value);
  return value >= 1000 && metric !== 'inp' ? `${value / 1000} s` : `${value} ms`;
}

function figure(metric: MetricId, value: number): { value: string; unit: string } {
  if (metric === 'cls') return { value: value.toFixed(2), unit: '' };
  if (metric !== 'inp' && value >= 1000) return { value: (value / 1000).toFixed(1), unit: 's' };
  return { value: String(Math.round(value)), unit: 'ms' };
}

/** The card of `metric` for `value` (ms, CLS unitless); null gives "–" and "Not measured". */
export function metricView(metric: MetricId, value: number | null): MetricView {
  const [good, poor] = CWV_THRESHOLDS[metric];
  // The poor zone is drawn as wide as the middle one, so the scale ends there.
  const max = poor + (poor - good);
  const zones = [good, poor - good, poor - good] as const;
  const labels = [`Good up to ${formatThreshold(metric, good)}`, `Poor over ${formatThreshold(metric, poor)}`] as const;
  if (value === null) return { value: '–', unit: '', status: 'info', rating: 'Not measured', pos: 0, labels };
  return {
    ...figure(metric, value),
    ...RATING[rate(metric, value)],
    zones,
    pos: Math.min(value / max, 1) * 100,
    labels,
  };
}
