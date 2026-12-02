// ==============================================================
// Name:    ui/vitals.test
// Goal:    A Core Web Vital card: its figure and unit, its rating and
//          where it sits on the scale.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { formatThreshold, metricView } from './vitals';

describe('metricView', () => {
  test('LCP in seconds, rated against 2.5 s and 4 s', () => {
    expect(metricView('lcp', 2100)).toMatchObject({ value: '2.1', unit: 's', status: 'pass', rating: 'Good' });
    expect(metricView('lcp', 3000)).toMatchObject({ status: 'warn', rating: 'Needs work' });
    expect(metricView('lcp', 9000)).toMatchObject({ status: 'fail', pos: 100 });
  });

  test('CLS has no unit; INP stays in ms', () => {
    expect(metricView('cls', 0.18)).toMatchObject({ value: '0.18', unit: '' });
    expect(metricView('inp', 1200)).toMatchObject({ value: '1200', unit: 'ms' });
    expect(formatThreshold('inp', 500)).toBe('500 ms');
    expect(formatThreshold('lcp', 2500)).toBe('2.5 s');
  });

  test('not measured: a dash, no scale', () => {
    const view = metricView('inp', null);
    expect(view).toMatchObject({ value: '–', rating: 'Not measured', status: 'info' });
    expect(view.zones).toBeUndefined();
  });
});
