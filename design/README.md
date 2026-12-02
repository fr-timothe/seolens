# SEOLens design

Mockups of SEOLens, made in FigCraft with auto layout. Like SEOquake, the main
interface is a full report in its own browser tab; the toolbar icon opens a
quick view first.

- **Quick view** (popup, 360 px): the page, the counts failed, to improve and
  passed, the problems to fix first, then "Open full report", "Highlight links"
  and "Export".
- **Full report** (a tab, designed at 1440 px): a top bar with the analysed page,
  then a sidebar with the Overview, the Audit, the categories and their
  sections, and the tools (SERP preview, Export, Settings).
  - **Sections** are series of tests, like SEOquake's audit. Each test is
    failed, to improve, not checked (it needs access to another site), for
    information, or passed. A problem opens on why it matters, what was found
    and how to fix it, or a tip. A passed test takes one line. The evidence
    sits beside or below the tests: headers, the outline, JSON-LD blocks, the
    links table, the head before and after JavaScript.
  - **Audit** gathers every problem from every section, failed first, each
    with its section and how to fix it. Passed tests are hidden behind a
    filter.
  - **Overview**: the counts, what to fix first, and a table of every section
    with its tests by result.
  - The categories are Crawling and indexing, Content, Performance and Page
    quality. Page quality tests (readability, text contrast) are marked
    everywhere: they show how easy the page is to read, not how it ranks.
- **On the page**: link highlighting, drawn on the site with a banner that says
  how to stop it and leads back to the report.

Every report page is a vertical stack: the same page reflows when the tab is
narrower (see "Light / Overview at 1024 px").

What SEOLens takes from SEOquake is the structure: a summary under the icon, a
full report tab, stat tiles, audit rows with the fix under each problem, a links
table with CSV export. What it changes: a sidebar of sections instead of tabs,
an Overview and an Audit that rank problems, its own palette and type, status
shapes as well as colours, and everything computed in the browser with
third-party metrics off.

- `seolens.figcraft`: the design file. One board with the brand sheet, the quick
  view in light and dark, the overview at 1024 px, three browser scenes, and the
  16 report pages in light and dark.
- `exports/`: PNG exports, named after their FigCraft node in lower case:
  `<theme>-<page>.png` (1x, 1440 px wide), `<theme>-quick-view.png` (2x),
  `light-overview-at-1024-px.png`, the three scenes (`quick-view-on-the-page.png`,
  `full-report-in-its-own-tab.png`, `link-highlighting.png`), `brand.png` (2x)
  and `contact-sheet.png`.
- `src/`: the Python scripts that generate the FigCraft run script. Edit these,
  not the `.figcraft` file, then rebuild.
  - `fc.py`: steps, theme variables, icons. `ui.py`: shared components.
  - `sample.py`: the sample page, its categories, sections and tests. Every
    screen counts from it, so the sidebar, the Audit, the Overview, the export
    and the quick view agree.
  - `dashboard.py`: the report shell, its pages and the quick view.
  - `build.py`: the brand sheet, the browser scenes and the board.

How SEOLens integrates with the browser (entry points, permissions, the report
tab) is in [`docs/integration.md`](../docs/integration.md).

## Identity

"A highlighter on a proof": navy ink on cool paper, with highlighter yellow
`#FFE14D` as the one bold element (logo, width meters, primary buttons, toggles,
the active sidebar item, highlighted lines). Links are marked on the page in
highlighter colours, one per `rel` value: pink for nofollow, orange for
sponsored, green for ugc, a blue outline for plain links.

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

# Every PNG (set FIGCRAFT if figcraft-cli is not on PATH)
sh design/src/export.sh

# One page
figcraft-cli export design/seolens.figcraft --node "Light / Overview" \
  --out design/exports/light-overview.png --scale 1

# Contact sheet, after exporting every screen
python design/src/contact_sheet.py
```

`design/.build/` holds the generated run script and is not committed.

Two FigCraft 0.19 limits shape the scripts:

- SVG arc commands (`A`, `a`) are drawn wrongly or not at all, so `scale_path`
  in `src/fc.py` rewrites every path with `M`, `L`, `C` and `Z` only. Keep it
  that way when adding icons.
- A frame that hugs its content cannot stretch a child to its own height. The
  sidebar's background is therefore an absolute layer pinned to the top and
  bottom of the report body (`shell` in `src/dashboard.py`), so it grows with
  the longest page.
