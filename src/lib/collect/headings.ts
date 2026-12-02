// ==============================================================
// Name:    collect/headings
// Goal:    The h1-h6 outline of the live page, in document order.
// Exports: readHeadings
// Depends: collect/text, collect/selector, model/snapshot
// ==============================================================
import type { HeadingFact } from '../model/snapshot';
import type { SelectorBuilder } from './selector';
import { clip } from './text';

/** Every h1-h6 of `doc` with its level, text (300 characters at most) and selector. */
export function readHeadings(doc: Document, selectorOf: SelectorBuilder): HeadingFact[] {
  return Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((el) => ({
    level: Number(el.localName.slice(1)) as HeadingFact['level'],
    text: clip(el.textContent ?? '', 300),
    selector: selectorOf(el),
  }));
}
