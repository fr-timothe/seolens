// ==============================================================
// Name:    checks/context
// Goal:    What a test may need beyond the snapshot. The browser passes a
//          canvas text measure; unit tests pass a fake one.
// Exports: CheckContext
// ==============================================================

export interface CheckContext {
  /** Width in CSS pixels of `text` drawn in `font` (a CSS font shorthand, e.g. "20px Arial"). */
  measureText(text: string, font: string): number;
}
