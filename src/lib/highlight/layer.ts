// ==============================================================
// Name:    highlight/layer
// Goal:    The in-page layer: one host element with a closed shadow root,
//          fixed over the viewport, pointer-events none, on top. The
//          page's CSS cannot reach inside and its layout never moves.
// Exports: Layer, createLayer
// Depends: highlight/styles
// ==============================================================
import { LAYER_CSS } from './styles';

export interface Layer {
  /** Inside of the closed shadow root. */
  root: ShadowRoot;
  /** Where the marks go. */
  marks: HTMLElement;
  /** Removes the host from the page. */
  destroy: () => void;
}

const HOST_STYLE: Record<string, string> = {
  all: 'initial',
  position: 'fixed',
  inset: '0',
  width: '100vw',
  height: '100vh',
  'pointer-events': 'none',
  'z-index': '2147483647',
  display: 'block',
  margin: '0',
  padding: '0',
  border: '0',
};

/** Adds the layer to `doc`, outside <body> so body styles and transforms do not apply. */
export function createLayer(doc: Document): Layer {
  const host = doc.createElement('seolens-layer');
  for (const [name, value] of Object.entries(HOST_STYLE)) host.style.setProperty(name, value, 'important');
  const root = host.attachShadow({ mode: 'closed' });
  const style = doc.createElement('style');
  style.textContent = LAYER_CSS;
  const marks = doc.createElement('div');
  marks.className = 'marks';
  root.append(style, marks);
  doc.documentElement.appendChild(host);
  return { root, marks, destroy: () => host.remove() };
}
