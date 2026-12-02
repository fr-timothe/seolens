// ==============================================================
// Name:    ui/status
// Goal:    How each test status is drawn and named in the interface:
//          icon, colour token, labels, and the label of its advice.
// Exports: STATUS_ICON, STATUS_COLOUR, STATUS_LABEL,
//          SUMMARY_LABEL, ADVICE_LABEL, GROUPS, worstTone
// Depends: model/types, components/icons
// ==============================================================
import type { Status } from '../model/types';
import type { IconName } from '../../components/icons';

export const STATUS_ICON: Readonly<Record<Status, IconName>> = {
  pass: 'circle-check',
  warn: 'triangle-alert',
  fail: 'octagon-x',
  info: 'info',
  lock: 'lock',
};

export const STATUS_COLOUR: Readonly<Record<Status, string>> = {
  pass: 'var(--pass)',
  warn: 'var(--warn)',
  fail: 'var(--fail)',
  info: 'var(--info)',
  lock: 'var(--ink-2)',
};

/** What a screen reader hears before a test title. */
export const STATUS_LABEL: Readonly<Record<Status, string>> = {
  fail: 'Failed',
  warn: 'To improve',
  lock: 'Not checked',
  info: 'For information',
  pass: 'Passed',
};

/** Group headings on section pages and the Audit, in display order. */
export const GROUPS: readonly { status: Status; label: string }[] = [
  { status: 'fail', label: 'Failed' },
  { status: 'warn', label: 'To improve' },
  { status: 'lock', label: 'Not checked' },
  { status: 'info', label: 'For information' },
  { status: 'pass', label: 'Passed' },
];

/** Chips in a page head: "4 failed". */
export const SUMMARY_LABEL: Readonly<Record<Status, string>> = {
  fail: 'failed',
  warn: 'to improve',
  lock: 'not checked',
  info: 'for information',
  pass: 'passed',
};

/** The label above `fix`. Passed and information tests show none. */
export const ADVICE_LABEL: Readonly<Partial<Record<Status, string>>> = {
  fail: 'How to fix',
  warn: 'Tip',
  lock: 'Why',
};

/** The chip tone of a count: failed or to improve when there are some, else neutral. */
export function worstTone(status: Status | null): 'fail' | 'warn' | 'neutral' {
  return status === 'fail' || status === 'warn' ? status : 'neutral';
}
