// ==============================================================
// Name:    collect/selector
// Goal:    Short, stable CSS selectors that find an element again, for
//          "Show on page": an id when it is unique, else the shortest
//          nth-of-type path that matches this element alone.
// Exports: SelectorBuilder, createSelectorBuilder
// ==============================================================

export type SelectorBuilder = (el: Element) => string;

/** Shortest tail of the path tried before the anchored path. */
const MAX_TAIL = 3;

/**
 * True for ids a framework generates and changes on each load: "uid_1ekcyrqq2a5",
 * React's ":r3:", "ember1234". Such ids do not find the element again later.
 */
function looksGenerated(id: string): boolean {
  if (id.includes(':') || /\d{4,}/.test(id)) return true;
  return id.split(/[-_.]/).some((part) => part.length >= 6 && /\d/.test(part) && /[a-z]/i.test(part));
}

function idSelector(id: string): string {
  return /^[A-Za-z][\w-]*$/.test(id) ? `#${id}` : `[id="${id.replace(/["\\]/g, '\\$&')}"]`;
}

function segment(el: Element): string {
  const tag = el.localName;
  const parent = el.parentElement;
  if (!parent) return tag;
  let index = 0;
  let total = 0;
  for (const sibling of Array.from(parent.children)) {
    if (sibling.localName !== tag) continue;
    total += 1;
    if (sibling === el) index = total;
  }
  return total > 1 ? `${tag}:nth-of-type(${index})` : tag;
}

function matchesOnly(doc: Document, selector: string, el: Element): boolean {
  try {
    const found = doc.querySelectorAll(selector);
    return found.length === 1 && found[0] === el;
  } catch {
    return false;
  }
}

/**
 * Returns a builder bound to `doc`. Ids are counted once, when the builder is
 * created, so build all selectors of one pass with the same builder.
 */
export function createSelectorBuilder(doc: Document): SelectorBuilder {
  const idCount = new Map<string, number>();
  for (const el of Array.from(doc.querySelectorAll('[id]'))) {
    idCount.set(el.id, (idCount.get(el.id) ?? 0) + 1);
  }
  const uniqueId = (el: Element): string | null =>
    el.id && idCount.get(el.id) === 1 && !looksGenerated(el.id) ? idSelector(el.id) : null;

  return (el: Element): string => {
    const own = uniqueId(el);
    if (own) return own;

    // Segments from the element up to an anchor: a unique id, <body> or <html>.
    const parts: string[] = [];
    let anchor = '';
    for (let cur: Element | null = el; cur; cur = cur.parentElement) {
      const id = cur === el ? null : uniqueId(cur);
      if (id) {
        anchor = id;
        break;
      }
      if (cur.localName === 'body' || cur.localName === 'html') {
        anchor = cur === el ? '' : cur.localName;
        if (cur === el) parts.unshift(cur.localName);
        break;
      }
      parts.unshift(segment(cur));
    }

    for (let n = 1; n <= Math.min(MAX_TAIL, parts.length - 1); n += 1) {
      const tail = parts.slice(-n).join(' > ');
      if (matchesOnly(doc, tail, el)) return tail;
    }
    return anchor ? `${anchor} > ${parts.join(' > ')}` : parts.join(' > ');
  };
}
