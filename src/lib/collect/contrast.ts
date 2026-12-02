// ==============================================================
// Name:    collect/contrast
// Goal:    Text and background colour pairs of the visible text, as the
//          reader sees them: the text colour blended over the effective
//          background, grouped by (fg, bg, large).
// Exports: MAX_ELEMENTS, isLargeText, canvasBackground, readContrast
// Depends: collect/color, collect/text, collect/selector, model/snapshot
// ==============================================================
import type { ContrastFacts, ContrastPair } from '../model/snapshot';
import { blendOver, parseCssColor, type Rgba, toHex, WHITE } from './color';
import type { SelectorBuilder } from './selector';
import { clip } from './text';

/** Text elements looked at, measured or skipped. */
export const MAX_ELEMENTS = 2000;
const MAX_SELECTORS = 20;
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe', 'object', 'head']);

/** WCAG large text: at least 24 px, or at least 18.66 px and bold (700+). */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
}

const LIGHT_SCHEMES = new Set(['normal', 'light']);

/**
 * The colour behind an element that no ancestor paints: white when the
 * root's computed `color-scheme` and the color-scheme meta (null when
 * absent) allow light only; null when the browser may paint a dark canvas.
 */
export function canvasBackground(colorScheme: string, metaScheme: string | null): Rgba | null {
  const lightOnly = (value: string): boolean =>
    value
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((token) => token && token !== 'only')
      .every((token) => LIGHT_SCHEMES.has(token));
  return lightOnly(colorScheme) && lightOnly(metaScheme ?? '') ? { ...WHITE } : null;
}

function directText(el: Element): string {
  let text = '';
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 3) text += node.nodeValue ?? '';
  }
  return text.trim();
}

/** Converts any CSS colour the parser does not read (oklch(), color()...) by painting one pixel. */
function makeCanvasParser(doc: Document): (value: string) => Rgba | null {
  let ctx: CanvasRenderingContext2D | null | undefined;
  return (value) => {
    if (ctx === undefined) {
      const canvas = doc.createElement('canvas');
      canvas.width = canvas.height = 1;
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    }
    if (!ctx) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data as unknown as [number, number, number, number];
    return { r, g, b, a: a / 255 };
  };
}

/**
 * Colour pairs of the visible text of `doc` (live DOM only: it reads
 * computed styles). Text over a background image or gradient is skipped
 * and counted, and so is text over no painted background on a page that
 * may be dark (canvasBackground); an element's own opacity is ignored.
 */
export function readContrast(
  doc: Document,
  isVisible: (el: Element) => boolean,
  selectorOf: SelectorBuilder,
): ContrastFacts {
  const view = doc.defaultView;
  if (!view || !doc.body) return { pairs: [], checked: 0, skipped: 0 };
  const canvasColor = makeCanvasParser(doc);
  const color = (value: string): Rgba => parseCssColor(value) ?? canvasColor(value) ?? { ...WHITE, a: 0 };

  const metaScheme = doc.querySelector('meta[name="color-scheme" i]')?.getAttribute('content') ?? null;
  const canvas = canvasBackground(view.getComputedStyle(doc.documentElement).colorScheme ?? '', metaScheme);

  // Effective background per element, shared by its descendants; 'skip' when unmeasurable.
  const backgrounds = new Map<Element, Rgba | 'skip'>();
  const background = (el: Element | null): Rgba | 'skip' => {
    if (!el) return canvas ?? 'skip';
    const known = backgrounds.get(el);
    if (known) return known;
    const style = view.getComputedStyle(el);
    let result: Rgba | 'skip';
    if (style.backgroundImage && style.backgroundImage !== 'none') result = 'skip';
    else {
      const own = color(style.backgroundColor);
      if (own.a >= 1) result = own;
      else {
        const below = background(el.parentElement);
        result = below === 'skip' ? 'skip' : own.a === 0 ? below : blendOver(own, below);
      }
    }
    backgrounds.set(el, result);
    return result;
  };

  const groups = new Map<string, ContrastPair>();
  let checked = 0;
  let skipped = 0;
  const walker = doc.createTreeWalker(doc.body, 1, {
    acceptNode: (node) => (SKIP.has((node as Element).localName) ? 2 : 1),
  });
  for (let node = walker.currentNode as Element | null; node; node = walker.nextNode() as Element | null) {
    if (checked + skipped >= MAX_ELEMENTS) break;
    const text = directText(node);
    if (!text || !isVisible(node)) continue;
    const bg = background(node);
    if (bg === 'skip') {
      skipped += 1;
      continue;
    }
    const style = view.getComputedStyle(node);
    const fontSize = parseFloat(style.fontSize);
    if (!(fontSize > 0)) continue;
    checked += 1;
    const fg = toHex(blendOver(color(style.color), bg));
    const bgHex = toHex(bg);
    const large = isLargeText(fontSize, parseInt(style.fontWeight, 10) || 400);
    const key = `${fg}|${bgHex}|${large}`;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
      if (group.selectors.length < MAX_SELECTORS) group.selectors.push(selectorOf(node));
    } else {
      groups.set(key, { fg, bg: bgHex, large, count: 1, sample: clip(text, 80), selectors: [selectorOf(node)] });
    }
  }
  const pairs = [...groups.values()].sort((a, b) => b.count - a.count);
  return { pairs, checked, skipped };
}
