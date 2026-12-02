"""Build the SEOLens FigCraft design as one figcraft-cli script.

Usage (from the repo root):
    py -I design/src/build.py design/.build/seolens.json
    figcraft-cli run design/.build/seolens.json --out design/seolens.figcraft

The board holds the brand sheet, the quick view popup, three browser scenes and
every page of the full report, once per theme. Colours are variables of the
"Theme" collection (modes Light and Dark); the dark blocks only switch the mode.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # `py -I` drops the script folder

from dashboard import DASH_W, PAGES, POPUP_W, overview, quick_view, shadow  # noqa: E402
from fc import MONO, REL, SITE, THEME, add, frame, icon, logo, set_mode, spacer, steps, text, theme_variables  # noqa: E402
from sample import URL  # noqa: E402
from ui import hstack, link_mark, site_text, vstack  # noqa: E402

GAP = 64
PER_ROW = 3
BOARD_BG = "#D8DCE6"
WIN_W, WIN_H = 1280, 820
CHROME_H = 84  # tab strip and toolbar, measured

# --- Brand ----------------------------------------------------------------------------------

def swatch_row(parent, mode):
    row = hstack(parent, f"palette {mode.lower()}", gap=16, pad=20, cross="min", fill="canvas", radius=14,
                 wrap=True, extra={"crossGap": 16})
    for name, (light, dark) in THEME.items():
        if name.startswith("chrome"):
            continue
        item = vstack(row, f"swatch/{name}", gap=6, w=96, sw="fixed")
        frame(item, "colour", layout=None, h=44, sw="fill", sv="fixed", fill=name, radius=8, stroke="line")
        text(item, name, 12, 700, "ink")
        text(item, (light if mode == "Light" else dark).upper(), 11, 400, "ink3", family=MONO)
    return row


def brand(parent):
    b = vstack(parent, "Brand", gap=36, pad=56, w=1100, sw="fixed", fill="surface", radius=20)
    head = hstack(b, "identity", gap=32)
    logo(head, 112, "logo 112")
    col = vstack(head, "wordmark", gap=8)
    text(col, "seolens", 64, 800, "ink", extra={"letterSpacing": -1.5})
    text(col, "An SEO inspector that does nothing until you ask. Provisional name and logo: "
              "a lens crossed by a highlighter stroke.", 16, 400, "ink2")

    text(b, "Toolbar icon", 14, 700, "ink2")
    icons = hstack(b, "toolbar icons", gap=16, cross="min")
    for mode in ("Light", "Dark"):
        tile = hstack(icons, f"toolbar {mode.lower()}", gap=20, pad=[14, 20, 14, 20], fill="chromeBar", radius=12,
                      sw="hug", stroke="line")
        for size in (16, 24, 32):
            logo(tile, size, f"logo {size}")
        if mode == "Dark":
            set_mode(tile, "Dark")

    text(b, "Theme colours, light and dark", 14, 700, "ink2")
    swatch_row(b, "Light")
    dark = swatch_row(b, "Dark")
    set_mode(dark, "Dark")

    text(b, "Link highlighters, drawn on the page", 14, 700, "ink2")
    rels = hstack(b, "highlighters", gap=12)
    for rel, colour in REL.items():
        item = hstack(rels, f"highlighter/{rel}", gap=8, sw="hug")
        frame(item, "stroke", layout=None, w=40, h=16, sw="fixed", sv="fixed", radius=[2, 6, 2, 6],
              fill=None if rel == "follow" else colour, stroke=colour if rel == "follow" else None, sweight=2)
        text(item, rel, 13, 500, "ink", fill=False)

    text(b, "Type", 14, 700, "ink2")
    type_box = vstack(b, "type", gap=10)
    text(type_box, "Atkinson Hyperlegible Next", 32, 700, "ink")
    text(type_box, "Made for legibility by the Braille Institute. SEOLens grades the readability of pages, "
                   "so its own text should be easy to read: 11 to 28 px, body text at 14 and 15 px.", 16, 400, "ink2")
    text(type_box, '<link rel="canonical"> Atkinson Hyperlegible Mono, for code only', 15, 400, "ink",
         family=MONO)
    text(type_box, "The sample website uses Literata, so the page and the extension never look alike.",
         15, 400, "ink2", family=SITE)
    return b



# --- Browser scenes ---------------------------------------------------------------------------

def site_favicon(parent):
    fav = frame(parent, "favicon", layout="horizontal", w=16, h=16, sw="fixed", sv="fixed", radius=8, fill="#3B2416",
                main="center", cross="center")
    text(fav, "B", 10, 800, "#FFFFFF", family=SITE, fill=False)


def tab(parent, title, active, fav):
    t = hstack(parent, "tab, active" if active else "tab", gap=8, pad=[9, 12, 9, 12],
               fill="chromeBar" if active else None, radius=[10, 10, 0, 0], w=250, sw="fixed")
    fav(t)
    text(t, title, 12, 400, "chromeText", max_lines=1)
    icon(t, "x", 14, "chromeText")
    return t


def browser(parent, name, report_tab=False, active="page", icon_on=False):
    """A browser window. Returns the window and its content area, below the toolbar."""
    win = vstack(parent, name, w=WIN_W, h=WIN_H, sw="fixed", sv="fixed", fill="chromeBg", radius=12, clip=True,
                 stroke="line")
    tabs = hstack(win, "tab strip", gap=4, pad=[8, 12, 0, 12], cross="max")
    tab(tabs, "Cold brew at home: the 12-hour method", active == "page", site_favicon)
    if report_tab:
        tab(tabs, "SEOLens report: Cold brew at home", active == "report", lambda t: logo(t, 16, "favicon"))
    plus = hstack(tabs, "new tab", w=32, h=36, sw="fixed", sv="fixed", main="center", cross="center")
    icon(plus, "plus", 16, "chromeText")

    bar = hstack(win, "toolbar", gap=6, pad=[6, 10, 6, 10], fill="chromeBar", stroke="line", sides=(0, 0, 1, 0))
    for n in ("chevron-left", "chevron-right", "rotate-cw"):
        box = hstack(bar, f"nav/{n}", w=30, h=30, sw="fixed", sv="fixed", main="center")
        icon(box, n, 18, "chromeText")
    url = hstack(bar, "address bar", gap=8, pad=[7, 14, 7, 14], fill="chromeBg", radius=999)
    if active == "report":
        badge = hstack(url, "extension", gap=6, sw="hug")
        icon(badge, "puzzle", 14, "chromeText")
        text(badge, "SEOLens", 13, 700, "chromeText", fill=False)
        frame(url, "divider", layout=None, w=1, h=16, sw="fixed", sv="fixed", fill="line")
        text(url, "chrome-extension://…/report.html?tab=412", 13, 400, "chromeText", max_lines=1)
    else:
        icon(url, "lock", 14, "chromeText")
        text(url, URL, 13, 400, "chromeText", max_lines=1)
    ext = hstack(bar, "SEOLens action" + (", open" if icon_on else ""), w=32, h=30, sw="fixed", sv="fixed",
                 main="center", cross="center", fill="chromeBg" if icon_on else None, radius=8)
    logo(ext, 18, "toolbar logo")
    box = hstack(bar, "menu", w=30, h=30, sw="fixed", sv="fixed", main="center")
    icon(box, "ellipsis", 18, "chromeText")
    content = vstack(win, "content", gap=0, sv="fill", clip=True)
    return win, content


def plain_link(parent, label, rel=None, tags=(), selected=False, size=17):
    """A link on the sample page with nothing highlighted."""
    return text(parent, label, size, 400, "#2A3FA0", family=SITE, fill=False, extra={"textDecoration": "underline"})


def sample_page(page, marked=True):
    lk = link_mark if marked else plain_link
    nav = hstack(page, "site nav", gap=24, pad=[18, 56, 18, 56], stroke="#EDE6DF", sides=(0, 0, 1, 0))
    site_text(nav, "Brewlab", 22, 700, "#3B2416")
    spacer(nav)
    for item in ("Guides", "Tools", "Shop"):
        lk(nav, item, "follow", size=15)

    article = vstack(page, "article", gap=14, pad=[40, 96, 40, 96])
    crumbs = hstack(article, "breadcrumb", gap=6, sw="hug")
    lk(crumbs, "Home", "follow", size=14)
    site_text(crumbs, "/", 14, colour="#8A7F78")
    lk(crumbs, "Guides", "follow", size=14)
    site_text(crumbs, "/ Cold brew", 14, colour="#8A7F78")
    site_text(article, "Cold brew at home: the 12-hour method", 38, 700, "#2A1A10", fill=True, lh=46)
    site_text(article, "By Sam Rivera, updated 20 Nov 2026", 14, colour="#8A7F78")
    site_text(article, "Cold brew is coffee steeped in cold water for hours instead of brewed hot. It tastes rounder, "
                       "less bitter, and keeps for days in the fridge.", 17, fill=True)
    site_text(article, "What you need", 24, 700, "#2A1A10")
    items = [("A coarse grind. We use", "this burr grinder", "sponsored", ["sponsored", "nofollow"], True),
             ("100 g of coffee per litre of water: try the", "cold brew ratio calculator", "follow", [], False),
             ("A one-litre jar with a lid.", "Buy the 1 L jar", "sponsored", ["sponsored"], False)]
    for before, anchor, rel, tags, selected in items:
        li = hstack(article, "list item", gap=6, sw="hug")
        site_text(li, "•  " + before)
        lk(li, anchor, rel, tags, selected)
    li = hstack(article, "paragraph with link", gap=6, sw="hug")
    site_text(li, "The ratio follows the brewing guides of the")
    lk(li, "Specialty Coffee Association", "follow")

    comments = vstack(article, "comments", gap=8, pad=16, fill="#FAF6F2", radius=10)
    site_text(comments, "Comments (3)", 15, 700, "#2A1A10")
    row = hstack(comments, "comment", gap=6, sw="hug")
    site_text(row, "Marta: I steep mine 14 hours with beans from", 16)
    lk(row, "nicebeans.example", "ugc", ["ugc", "nofollow"], size=16)


def quick_view_scene(parent):
    win, content = browser(parent, "Quick view on the page", icon_on=True)
    page = vstack(content, "page (the website)", gap=0, fill="#FFFFFF", sv="fill", clip=True)
    sample_page(page, marked=False)
    # Right-aligned under the toolbar icon, the way browsers anchor extension popups.
    pop = quick_view(win, "Quick view (in browser)", x=WIN_W - 10 - 30 - 6 - POPUP_W + 4, y=CHROME_H + 2,
                     extra={"absolute": True})
    shadow(pop)
    return win


def report_scene(parent):
    win, content = browser(parent, "Full report in its own tab", report_tab=True, active="report")
    overview(content, "Overview (in browser)", WIN_W)
    return win


def highlight_scene(parent):
    win, content = browser(parent, "Link highlighting", report_tab=True, active="page")
    page = vstack(content, "page (the website)", gap=0, fill="#FFFFFF", sv="fill", clip=True)
    sample_page(page)
    # The in-page layer: a banner that says what is shown, how to stop it and how to go back.
    pill = hstack(page, "SEOLens layer banner", gap=10, pad=[8, 16, 8, 12], fill="#1A2550", radius=999, sw="hug",
                  x=300, y=64, extra={"absolute": True})
    badge = frame(pill, "badge", layout="horizontal", w=18, h=18, sw="fixed", sv="fixed", radius=9,
                  fill="#FFE14D", main="center", cross="center")
    icon(badge, "highlighter", 12, "markerInk")
    text(pill, "SEOLens is highlighting 64 links. Press Esc to stop.", 13, 500, "#FFFFFF", fill=False)
    frame(pill, "divider", layout=None, w=1, h=16, sw="fixed", sv="fixed", fill="#44507A")
    text(pill, "Back to the report", 13, 700, "#FFE14D", fill=False)
    return win


# --- Board ---------------------------------------------------------------------------------------

def dashboards_block(parent, mode):
    block = vstack(parent, f"{mode} theme", gap=40, pad=72, fill="#EEF0F5" if mode == "Light" else "#070B1D",
                   radius=28, sw="hug")
    text(block, f"{mode} theme, full report at {DASH_W} px", 32, 700, "ink", fill=False)
    width = PER_ROW * DASH_W + (PER_ROW - 1) * GAP
    grid = hstack(block, "pages", gap=GAP, cross="min", wrap=True, w=width, sw="fixed", extra={"crossGap": GAP})
    for title, fn in PAGES:
        fn(grid, f"{mode} / {title}")
    if mode == "Dark":
        set_mode(block, "Dark")
    return block


def build() -> list[dict]:
    theme_variables()
    add("page.rename", {"name": "SEOLens"})
    board = vstack(None, "SEOLens board", gap=96, pad=120, fill=BOARD_BG, sw="hug", x=0, y=0)
    head = vstack(board, "title", gap=8, sw="hug")
    text(head, "SEOLens, design v0.2", 56, 800, "#1A2550", fill=False)
    text(head, f"The full report opens in its own tab ({DASH_W} px); the toolbar icon opens a quick view "
               f"({POPUP_W} px). Light and dark. Every screen is auto layout.", 20, 400, "#44507A", fill=False)

    top = hstack(board, "brand, quick view and resizing", gap=96, cross="min", sw="hug")
    brand(top)
    for mode in ("Light", "Dark"):
        col = vstack(top, f"quick view {mode.lower()}", gap=16, sw="hug")
        text(col, f"Quick view, {mode.lower()} theme", 20, 700, "#1A2550", fill=False)
        pop = quick_view(col, f"{mode} / Quick view")
        if mode == "Dark":
            set_mode(pop, "Dark")
    col = vstack(top, "Resizing", gap=16, sw="hug")
    text(col, "The same overview at 1024 px", 20, 700, "#1A2550", fill=False)
    overview(col, "Light / Overview at 1024 px", 1024)

    scenes = hstack(board, "in the browser", gap=96, cross="min", sw="hug")
    for title, fn in (("1. The toolbar icon opens the quick view", quick_view_scene),
                      ("2. “Open full report” opens a new tab", report_scene),
                      ("3. “Highlight links” marks them on the page", highlight_scene)):
        col = vstack(scenes, title, gap=16, sw="hug")
        text(col, title, 20, 700, "#1A2550", fill=False)
        fn(col)

    dashboards_block(board, "Light")
    dashboards_block(board, "Dark")
    return steps


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "design/.build/seolens.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(build(), ensure_ascii=False), encoding="utf-8")
    print(f"{len(steps)} steps -> {out}")
