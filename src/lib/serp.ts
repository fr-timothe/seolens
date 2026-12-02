// ==============================================================
// Name:    serp
// Goal:    How much of a title or description fits in a desktop search
//          result, measured in pixels like the results page draws it.
// Exports: SERP, fitToWidth, Fit
// ==============================================================

/** Desktop result limits. Approximate: search engines change them without notice. */
export const SERP = {
  title: { font: '20px Arial', limit: 580 },
  description: { font: '14px Arial', limit: 920 },
} as const;

export interface Fit {
  /** The text as shown, with an ellipsis when cut. */
  shown: string;
  cut: boolean;
  /** Full width of the text, px. */
  width: number;
  /** Characters past the limit, 0 when it fits. */
  overflowChars: number;
}

const ELLIPSIS = ' …';

/** Cuts `text` at the last whole word that fits in `limit` px, adding an ellipsis. */
export function fitToWidth(
  text: string,
  font: string,
  limit: number,
  measure: (text: string, font: string) => number,
): Fit {
  const width = measure(text, font);
  if (width <= limit) return { shown: text, cut: false, width, overflowChars: 0 };
  let end = text.length;
  while (end > 0 && measure(text.slice(0, end).trimEnd() + ELLIPSIS, font) > limit) {
    end = Math.max(text.lastIndexOf(' ', end - 1), 0);
  }
  const kept = text.slice(0, end).trimEnd();
  return { shown: kept + ELLIPSIS, cut: true, width, overflowChars: text.length - kept.length };
}
