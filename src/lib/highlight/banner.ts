// ==============================================================
// Name:    highlight/banner
// Goal:    The banner at the top of the page (says what is shown, how to
//          stop, and leads back to the report) and the links legend.
// Exports: renderBanner, renderLegend
// Depends: highlight/colors
// ==============================================================
import { LINK_COLORS, LINK_KINDS, LINK_LABELS, type LinkKind } from './colors';

const SVG_NS = 'http://www.w3.org/2000/svg';
// Lucide "highlighter" (ISC, credited in CREDITS.md).
const HIGHLIGHTER_PATHS = ['m9 11-6 6v3h9l3-3', 'm22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4'];

/** The highlighter icon, built node by node: no innerHTML, so a Trusted Types page cannot block it. */
function highlighterIcon(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  const attrs: Record<string, string> = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  };
  for (const [name, value] of Object.entries(attrs)) svg.setAttribute(name, value);
  for (const d of HIGHLIGHTER_PATHS) {
    const path = doc.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Adds the banner to `root`. `onBack` runs on "Back to the report". Returns the banner. */
export function renderBanner(root: ShadowRoot, message: string, onBack: () => void): HTMLElement {
  const doc = root.ownerDocument;
  const banner = el(doc, 'div', 'banner');
  banner.setAttribute('role', 'status');
  const badge = el(doc, 'span', 'badge');
  badge.appendChild(highlighterIcon(doc));
  const back = el(doc, 'button', 'back', 'Back to the report');
  back.type = 'button';
  back.addEventListener('click', onBack);
  banner.append(badge, el(doc, 'span', 'message', message), el(doc, 'span', 'divider'), back);
  root.appendChild(banner);
  return banner;
}

/** Adds the links legend to `root`, with the count of each kind. Returns it. */
export function renderLegend(root: ShadowRoot, counts: Readonly<Record<LinkKind, number>>): HTMLElement {
  const doc = root.ownerDocument;
  const legend = el(doc, 'div', 'legend');
  for (const kind of LINK_KINDS) {
    const row = el(doc, 'div', 'legend-row');
    const swatch = el(doc, 'span', 'swatch');
    swatch.style.background = kind === 'plain' ? 'transparent' : LINK_COLORS[kind];
    swatch.style.border = `2px solid ${LINK_COLORS[kind]}`;
    row.append(swatch, el(doc, 'span', '', LINK_LABELS[kind]), el(doc, 'span', 'count', String(counts[kind])));
    legend.appendChild(row);
  }
  root.appendChild(legend);
  return legend;
}
