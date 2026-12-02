// ==============================================================
// Name:    highlight/controller
// Goal:    Show one HighlightTarget on the page at a time: links by rel,
//          or outlined elements; remove it on Esc, on "off" and when the
//          page navigates.
// Exports: HighlightApi, createHighlighter
// Depends: highlight/layer, highlight/marks, highlight/banner,
//          highlight/colors, collect/visible, model/types
// ==============================================================
import { isVisible } from '../collect/visible';
import type { HighlightTarget } from '../model/types';
import { renderBanner, renderLegend } from './banner';
import { type LinkKind, linkKind } from './colors';
import { createLayer, type Layer } from './layer';
import { drawMarks, type Mark } from './marks';

/** Shows `target`; with `toggle`, removes links already shown instead. Returns whether marks are shown. */
export type HighlightApi = (target: HighlightTarget, toggle: boolean) => boolean;

/** Marks for the visible links of `doc`, with the count of each kind. */
function linkMarks(doc: Document): { marks: Mark[]; counts: Record<LinkKind, number> } {
  const counts: Record<LinkKind, number> = { plain: 0, nofollow: 0, sponsored: 0, ugc: 0 };
  const marks = Array.from(doc.querySelectorAll('a[href]'))
    .filter(isVisible)
    .map((el) => {
      const kind = linkKind((el.getAttribute('rel') ?? '').toLowerCase().split(/\s+/));
      counts[kind] += 1;
      return { el, kind };
    });
  return { marks, counts };
}

function elementMarks(doc: Document, selectors: readonly string[]): Mark[] {
  const found = new Set<Element>();
  for (const selector of selectors) {
    try {
      doc.querySelectorAll(selector).forEach((el) => found.add(el));
    } catch {
      // A selector the page no longer matches or that does not parse: skip it.
    }
  }
  return [...found].map((el) => ({ el, kind: 'element' }));
}

/**
 * The highlighter of `doc`. `onBack` runs on "Back to the report".
 * Only one target is shown at a time.
 */
export function createHighlighter(doc: Document, onBack: () => void): HighlightApi {
  const view = doc.defaultView!;
  let current: { kind: HighlightTarget['kind']; layer: Layer; stop: () => void } | null = null;

  const remove = (): void => {
    if (!current) return;
    current.stop();
    current.layer.destroy();
    current = null;
  };

  const show = (target: Exclude<HighlightTarget, { kind: 'off' }>): void => {
    remove();
    const layer = createLayer(doc);
    let marks: Mark[];
    let message: string;
    if (target.kind === 'links') {
      const links = linkMarks(doc);
      marks = links.marks;
      message = `SEOLens is highlighting ${marks.length} link${marks.length === 1 ? '' : 's'}. Press Esc to stop.`;
      renderLegend(layer.root, links.counts);
    } else {
      marks = elementMarks(doc, target.selectors);
      message = `${target.caption}. Press Esc to stop.`;
      marks[0]?.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    renderBanner(layer.root, message, onBack);
    const stopMarks = drawMarks(layer.marks, marks);

    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') remove();
    };
    const navigation = (view as Window & { navigation?: EventTarget }).navigation;
    view.addEventListener('keydown', onKey, true);
    view.addEventListener('pagehide', remove);
    view.addEventListener('popstate', remove);
    view.addEventListener('hashchange', remove);
    navigation?.addEventListener('navigate', remove);
    current = {
      kind: target.kind,
      layer,
      stop: () => {
        stopMarks();
        view.removeEventListener('keydown', onKey, true);
        view.removeEventListener('pagehide', remove);
        view.removeEventListener('popstate', remove);
        view.removeEventListener('hashchange', remove);
        navigation?.removeEventListener('navigate', remove);
      },
    };
  };

  return (target, toggle) => {
    if (target.kind === 'off' || (toggle && current?.kind === target.kind)) {
      remove();
      return false;
    }
    show(target);
    return true;
  };
}
