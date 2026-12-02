// ==============================================================
// Name:    collect/main-text
// Goal:    The visible text of the page's main content, for readability:
//          article, else main, else body, without navigation and asides.
// Exports: MAX_TEXT, readMainText
// Depends: collect/visible, model/snapshot
// ==============================================================
import type { TextFacts } from '../model/snapshot';

/** Characters of main text kept. */
export const MAX_TEXT = 200_000;

const SKIP = new Set([
  'nav', 'header', 'footer', 'aside', 'script', 'style', 'noscript', 'template',
  'svg', 'canvas', 'iframe', 'object', 'select', 'button',
]);
const BLOCK = new Set([
  'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'section', 'article', 'main',
  'blockquote', 'pre', 'ul', 'ol', 'dl', 'dt', 'dd', 'table', 'tr', 'td', 'th',
  'figure', 'figcaption', 'caption', 'br', 'hr', 'details', 'summary', 'address', 'form',
]);

/**
 * The main text of `doc`. Blocks are separated by "\n", whitespace inside a
 * block is collapsed. `isVisible` decides which elements count.
 */
export function readMainText(doc: Document, isVisible: (el: Element) => boolean): TextFacts {
  const article = doc.querySelector('article');
  const main = article ? null : doc.querySelector('main');
  const root = article ?? main ?? doc.body;
  const source: TextFacts['source'] = article ? 'article' : main ? 'main' : 'body';

  const out: string[] = [];
  let size = 0;
  let cut = false;
  const walk = (node: Node): void => {
    for (const child of Array.from(node.childNodes)) {
      if (size > MAX_TEXT) {
        cut = true;
        return;
      }
      if (child.nodeType === 3) {
        const value = child.nodeValue ?? '';
        out.push(value);
        size += value.length;
        continue;
      }
      if (child.nodeType !== 1) continue;
      const el = child as Element;
      if (SKIP.has(el.localName) || el.getAttribute('aria-hidden') === 'true' || !isVisible(el)) continue;
      const block = BLOCK.has(el.localName);
      if (block) out.push('\n');
      walk(el);
      if (block) out.push('\n');
    }
  };
  if (root) walk(root);

  const text = out
    .join('')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  const lang = doc.documentElement?.getAttribute('lang');
  return {
    lang: lang ? lang.toLowerCase() : null,
    text: text.slice(0, MAX_TEXT),
    source,
    truncated: cut || text.length > MAX_TEXT,
  };
}
