# SEOLens design

Mockups of the SEOLens side panel, made in FigCraft with auto layout. Every
panel is a vertical stack that fills its width, so the same screen reflows from
the 360 px side panel to a wider one (see "Light / Summary at 560 px").

- `seolens.figcraft`: the design file. One board with the brand sheet, the link
  highlighting state in a browser window, and 13 panel screens in light and dark.
- `exports/`: a PNG of each screen at 2x, named `<theme>-<screen>.png`, plus
  `brand.png` and `contact-sheet.png`.
- `src/`: the Python scripts that generate the FigCraft run script. Edit these,
  not the `.figcraft` file, then rebuild.

How SEOLens integrates with the browser (entry points, permissions, side panel)
is in [`docs/integration.md`](../docs/integration.md).

## Identity

"A highlighter on a proof": navy ink on cool paper, with highlighter yellow
`#FFE14D` as the one bold element (logo, score bars, primary buttons, toggles,
highlighted lines). Links are marked on the page in highlighter colours, one per
`rel` value: pink for nofollow, orange for sponsored, green for ugc, a blue
outline for plain links.

- Interface text: Atkinson Hyperlegible Next. SEOLens grades the readability of
  pages, so its own text is chosen for legibility. Code: Atkinson Hyperlegible
  Mono.
- Status is never colour alone: pass is a circle with a check, warn a triangle,
  fail an octagon with a cross.
- Every text colour token reaches at least 4.5:1 on the surfaces it sits on, in
  both themes.
- Theme colours are FigCraft variables in the "Theme" collection, with a Light
  and a Dark mode. The tokens and their values are in `src/fc.py` and on the
  brand sheet.
- The logo and the name are provisional.

## Rebuild

Needs FigCraft CLI 0.19, Python 3.10+, Pillow (contact sheet only) and the
three fonts listed in [`CREDITS.md`](../CREDITS.md) installed.

```sh
python design/src/build.py design/.build/seolens.json
figcraft-cli run design/.build/seolens.json --out design/seolens.figcraft

# One screen
figcraft-cli export design/seolens.figcraft --node "Light / Summary" \
  --out design/exports/light-summary.png --scale 2

# Contact sheet, after exporting every screen
python design/src/contact_sheet.py
```

`design/.build/` holds the generated run script and is not committed.

FigCraft 0.19 draws SVG arc commands (`A`, `a`) wrongly or not at all, so
`scale_path` in `src/fc.py` rewrites every path with `M`, `L`, `C` and `Z`
only. Keep it that way when adding icons.
