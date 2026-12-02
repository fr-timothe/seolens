// ==============================================================
// Name:    checks/contrast-fix
// Goal:    Find the text colour closest to the original that reaches a
//          contrast ratio: darken it (or lighten it) step by step.
// Exports: passingColour
// Depends: checks/helpers
// ==============================================================
import { contrastRatio } from './helpers';

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex(c: readonly number[]): string {
  return `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** `fg` mixed toward black (dark) or white by `t` (0 to 1), in sRGB. */
function mix(fg: string, toward: 'black' | 'white', t: number): string {
  const end = toward === 'black' ? 0 : 255;
  return toHex(channels(fg).map((x) => x + (end - x) * t));
}

function search(fg: string, bg: string, threshold: number, toward: 'black' | 'white'): string | null {
  if (contrastRatio(mix(fg, toward, 1), bg) < threshold) return null;
  // Smallest step of 1/255 that passes, so the colour stays as close as possible.
  for (let step = 1; step <= 255; step += 1) {
    const candidate = mix(fg, toward, step / 255);
    if (contrastRatio(candidate, bg) >= threshold) return candidate;
  }
  return null;
}

/**
 * The colour closest to `fg` ("#rrggbb") that reaches `threshold` on `bg`, as "#RRGGBB".
 * Tries the direction away from the background first (darker text on a light background).
 * Returns null when neither black nor white text would pass.
 */
export function passingColour(fg: string, bg: string, threshold: number): string | null {
  if (contrastRatio(fg, bg) >= threshold) return fg.toUpperCase();
  const darker = contrastRatio('#000000', bg) >= contrastRatio('#ffffff', bg);
  const first = darker ? 'black' : 'white';
  const second = darker ? 'white' : 'black';
  return search(fg, bg, threshold, first) ?? search(fg, bg, threshold, second);
}
