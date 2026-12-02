// ==============================================================
// Name:    measure
// Goal:    Measure text width with a canvas, for the SERP tests and the
//          SERP preview. Browser only (popup, report).
// Exports: measureText
// ==============================================================

let context: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null = null;

function getContext(): OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D {
  if (!context) {
    context =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(1, 1).getContext('2d')
        : document.createElement('canvas').getContext('2d');
  }
  if (!context) throw new Error('Canvas 2D is not available');
  return context;
}

/** Width in CSS pixels of `text` drawn in `font`. */
export function measureText(text: string, font: string): number {
  const ctx = getContext();
  ctx.font = font;
  return ctx.measureText(text).width;
}
