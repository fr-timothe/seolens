// ==============================================================
// Name:    collect/visible
// Goal:    Whether a live element is rendered and visible: display,
//          visibility, opacity and the hidden attribute.
// Exports: isVisible
// ==============================================================

type CheckVisibility = (options?: Record<string, boolean>) => boolean;

/** True when `el` is rendered, not visibility:hidden and not fully transparent. */
export function isVisible(el: Element): boolean {
  const check = (el as Element & { checkVisibility?: CheckVisibility }).checkVisibility;
  if (typeof check === 'function') {
    // Both option names: Chrome 121 renamed checkOpacity and checkVisibilityCSS.
    return check.call(el, {
      checkOpacity: true,
      checkVisibilityCSS: true,
      opacityProperty: true,
      visibilityProperty: true,
    });
  }
  if ((el as HTMLElement).hidden) return false;
  const style = getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}
