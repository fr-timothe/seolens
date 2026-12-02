// ==============================================================
// Name:    highlight/marks
// Goal:    Boxes drawn over page elements from getBoundingClientRect(),
//          redrawn on scroll and resize (one per animation frame).
// Exports: Mark, drawMarks
// ==============================================================

export interface Mark {
  el: Element;
  /** data-kind of the box: a link kind or "element". */
  kind: string;
}

/** Draws a box per mark in `container`. Returns the function that stops redrawing. */
export function drawMarks(container: HTMLElement, marks: readonly Mark[]): () => void {
  const doc = container.ownerDocument;
  const view = doc.defaultView!;
  const boxes = marks.map((mark) => {
    const box = doc.createElement('div');
    box.className = 'mark';
    box.dataset.kind = mark.kind;
    container.appendChild(box);
    return box;
  });

  const draw = (): void => {
    frame = 0;
    const width = view.innerWidth;
    const height = view.innerHeight;
    marks.forEach((mark, i) => {
      const box = boxes[i]!;
      const rect = mark.el.getBoundingClientRect();
      const shown =
        mark.el.isConnected &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.right > 0 &&
        rect.top < height &&
        rect.left < width;
      box.classList.toggle('on', shown);
      if (!shown) return;
      box.style.transform = `translate(${rect.left}px, ${rect.top}px)`;
      box.style.width = `${rect.width}px`;
      box.style.height = `${rect.height}px`;
    });
  };

  let frame = 0;
  const schedule = (): void => {
    if (!frame) frame = view.requestAnimationFrame(draw);
  };
  const options = { capture: true, passive: true };
  view.addEventListener('scroll', schedule, options);
  view.addEventListener('resize', schedule, options);
  draw();

  return () => {
    if (frame) view.cancelAnimationFrame(frame);
    view.removeEventListener('scroll', schedule, options);
    view.removeEventListener('resize', schedule, options);
    boxes.forEach((box) => box.remove());
  };
}
