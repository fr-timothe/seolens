// ==============================================================
// Name:    highlight/styles
// Goal:    The CSS of the in-page layer: marks, banner and legend, in
//          SEOLens's identity (navy ink, highlighter yellow). Fixed
//          colours: the layer sits on any site, not in a theme.
// Exports: LAYER_CSS
// Depends: highlight/colors
// ==============================================================
import { LINK_COLORS } from './colors';

const FONT = '"Atkinson Hyperlegible Next", system-ui, -apple-system, "Segoe UI", sans-serif';

/** Translucent fill for a highlighter colour "#rrggbb". */
const fill = (hex: string): string => `${hex}73`;

export const LAYER_CSS = `
:host { all: initial; }
.marks { position: absolute; inset: 0; overflow: hidden; }
.mark { position: absolute; left: 0; top: 0; box-sizing: border-box; border-radius: 2px; display: none; }
.mark.on { display: block; }
.mark[data-kind="plain"] { outline: 2px solid ${LINK_COLORS.plain}; outline-offset: 1px; }
.mark[data-kind="nofollow"] { background: ${fill(LINK_COLORS.nofollow)}; box-shadow: 0 0 0 2px ${LINK_COLORS.nofollow}; }
.mark[data-kind="sponsored"] { background: ${fill(LINK_COLORS.sponsored)}; box-shadow: 0 0 0 2px ${LINK_COLORS.sponsored}; }
.mark[data-kind="ugc"] { background: ${fill(LINK_COLORS.ugc)}; box-shadow: 0 0 0 2px ${LINK_COLORS.ugc}; }
.mark[data-kind="element"] { background: #FFE14D33; box-shadow: 0 0 0 3px #FFE14D, 0 0 0 4px #1A2550; border-radius: 3px; }
.banner {
  position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 10px; padding: 8px 16px 8px 12px;
  max-width: calc(100vw - 32px); box-sizing: border-box;
  background: #1A2550; color: #FFFFFF; border-radius: 999px;
  font: 500 13px/18px ${FONT}; box-shadow: 0 6px 20px rgba(10, 15, 36, 0.35);
  pointer-events: auto;
}
.badge { flex: none; width: 18px; height: 18px; border-radius: 9px; background: #FFE14D; color: #1A2550; display: grid; place-items: center; }
.badge svg { width: 12px; height: 12px; }
.message { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.divider { flex: none; width: 1px; height: 16px; background: #44507A; }
.back { all: unset; flex: none; cursor: pointer; color: #FFE14D; font: 700 13px/18px ${FONT}; border-radius: 4px; }
.back:hover { text-decoration: underline; }
.back:focus-visible { outline: 2px solid #FFE14D; outline-offset: 3px; }
.legend {
  position: absolute; right: 12px; bottom: 12px; display: grid; gap: 6px; padding: 10px 12px;
  background: #1A2550; color: #FFFFFF; border-radius: 12px; font: 500 12px/16px ${FONT};
  box-shadow: 0 6px 20px rgba(10, 15, 36, 0.35);
}
.legend-row { display: flex; align-items: center; gap: 8px; }
.swatch { width: 14px; height: 10px; border-radius: 2px; box-sizing: border-box; }
.count { margin-left: auto; padding-left: 12px; font-variant-numeric: tabular-nums; color: #D5DAEC; }
`;
