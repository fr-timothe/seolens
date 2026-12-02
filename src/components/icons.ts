// ==============================================================
// Name:    components/icons
// Goal:    The Lucide icons SEOLens uses (src/assets/icons, ISC), as raw
//          SVG markup keyed by name, so Icon can inline them.
// Exports: IconName, ICONS
// ==============================================================
import bot from '../assets/icons/bot.svg?raw';
import braces from '../assets/icons/braces.svg?raw';
import check from '../assets/icons/check.svg?raw';
import chevronDown from '../assets/icons/chevron-down.svg?raw';
import chevronLeft from '../assets/icons/chevron-left.svg?raw';
import chevronRight from '../assets/icons/chevron-right.svg?raw';
import circleCheck from '../assets/icons/circle-check.svg?raw';
import clock from '../assets/icons/clock.svg?raw';
import copy from '../assets/icons/copy.svg?raw';
import download from '../assets/icons/download.svg?raw';
import externalLink from '../assets/icons/external-link.svg?raw';
import eye from '../assets/icons/eye.svg?raw';
import fileText from '../assets/icons/file-text.svg?raw';
import gauge from '../assets/icons/gauge.svg?raw';
import globe from '../assets/icons/globe.svg?raw';
import highlighter from '../assets/icons/highlighter.svg?raw';
import info from '../assets/icons/info.svg?raw';
import keyboard from '../assets/icons/keyboard.svg?raw';
import link from '../assets/icons/link.svg?raw';
import listChecks from '../assets/icons/list-checks.svg?raw';
import lock from '../assets/icons/lock.svg?raw';
import monitor from '../assets/icons/monitor.svg?raw';
import octagonX from '../assets/icons/octagon-x.svg?raw';
import puzzle from '../assets/icons/puzzle.svg?raw';
import rotateCw from '../assets/icons/rotate-cw.svg?raw';
import search from '../assets/icons/search.svg?raw';
import settings from '../assets/icons/settings.svg?raw';
import shieldCheck from '../assets/icons/shield-check.svg?raw';
import trash from '../assets/icons/trash.svg?raw';
import triangleAlert from '../assets/icons/triangle-alert.svg?raw';
import x from '../assets/icons/x.svg?raw';

export const ICONS = {
  bot,
  braces,
  check,
  'chevron-down': chevronDown,
  'chevron-left': chevronLeft,
  'chevron-right': chevronRight,
  'circle-check': circleCheck,
  clock,
  copy,
  download,
  'external-link': externalLink,
  eye,
  'file-text': fileText,
  gauge,
  globe,
  highlighter,
  info,
  keyboard,
  link,
  'list-checks': listChecks,
  lock,
  monitor,
  'octagon-x': octagonX,
  puzzle,
  'rotate-cw': rotateCw,
  search,
  settings,
  'shield-check': shieldCheck,
  trash,
  'triangle-alert': triangleAlert,
  x,
} as const satisfies Record<string, string>;

export type IconName = keyof typeof ICONS;
