"""The SEOLens report: a dashboard in its own browser tab, and the quick view popup.

The toolbar icon opens the quick view, a popup with the score summary. "Open full
report" opens the dashboard in a new tab, with one page per check family in a
sidebar. Sample data comes from sample.py, so the figures match everywhere.
"""

from __future__ import annotations

from fc import MONO, SITE, UI, add, frame, icon, logo, ref, spacer, text
from sample import BOTS, CATEGORIES, DESCRIPTION, FIX_FIRST, HOST, ROBOTS, TITLE, URL, ratio
from ui import (STATUS_ICON, banner, button, card, checkbox, chip, code, field, hstack, icon_button, keys,
                line_row, meter, note, radio, rel_chip, row_frame, scale_bar, segmented, status_icon, toggle, vstack)

DASH_W = 1440
SIDEBAR_W = 256
DASH_MIN_H = 900
TOPBAR_H = 63  # measured: two lines of page title and URL, 12 px padding above and below
POPUP_W = 360

PAGE_TITLE = "Cold brew at home: the 12-hour method"
ANALYSED = "Analysed at 14:32 in 0.4 s"
NAV_LABEL = {"AI crawlers and llms.txt": "AI crawlers"}  # the page title keeps the full name
QUALITY = [("pass", "Readability", "64", "Plain English"), ("warn", "Text contrast", "3", "3 colour pairs fail")]


def shadow(alias, y=12, blur=32, alpha="33"):
    add("effect.add", {"ids": [ref(alias)], "type": "dropShadow",
                       "effect": {"type": "dropShadow", "color": f"#0A0F24{alpha}", "offset": [0, y],
                                  "radius": blur, "spread": 0, "visible": True}})


def favicon(parent, size=32):
    fav = frame(parent, "favicon", layout="horizontal", w=size, h=size, sw="fixed", sv="fixed", radius=size / 4,
                fill="#3B2416", main="center", cross="center")
    text(fav, "B", round(size / 2), 800, "#FFFFFF", family=SITE, fill=False)
    return fav


# --- Shell: top bar, sidebar, main column ------------------------------------------------------

def topbar(p):
    t = hstack(p, "top bar", gap=16, pad=[12, 24, 12, 20], fill="surface", stroke="line", sides=(0, 0, 1, 0))
    brand = hstack(t, "brand", gap=8, sw="hug")
    logo(brand, 26)
    text(brand, "seolens", 19, 800, "ink", fill=False, extra={"letterSpacing": -0.3})
    frame(t, "divider", layout=None, w=1, h=32, sw="fixed", sv="fixed", fill="line")
    pg = hstack(t, "analysed page", gap=12)
    favicon(pg)
    col = vstack(pg, "text", gap=1)
    text(col, PAGE_TITLE, 15, 700, "ink", max_lines=1)
    text(col, f"{URL}  ·  {ANALYSED}", 12, 400, "ink3", max_lines=1)
    acts = hstack(t, "actions", gap=8, sw="hug")
    button(acts, "Go to the page", "ghost", ic="external-link", small=True)
    button(acts, "Analyse again", "secondary", ic="rotate-cw", small=True)
    button(acts, "Export", "secondary", ic="download", small=True)
    return t


def nav_item(parent, label, status=None, ic=None, value=None, active=False):
    r = hstack(parent, f"nav/{label}", gap=10, pad=[8, 10, 8, 10], radius=8,
               fill="markerSoft" if active else None)
    if status:
        status_icon(r, status, 16)
    else:
        icon(r, ic, 16, "ink" if active else "ink2")
    text(r, label, 14, 700 if active else 500, "ink", max_lines=1)
    if value:
        text(r, value, 13, 700 if active else 500, "ink" if active else "ink2", fill=False, tnum=True)
    return r


def nav_group(parent, title):
    g = vstack(parent, f"group/{title}", gap=2)
    head = hstack(g, "group head", pad=[14, 10, 6, 10])
    text(head, title, 12, 700, "ink3")
    return g


def sidebar(body, active):
    s = vstack(body, "sidebar", gap=0, pad=[16, 12, 24, 12], w=SIDEBAR_W, sw="fixed")
    top = vstack(s, "navigation", gap=2)
    nav_item(top, "Overview", ic="gauge", active=active == "Overview")
    g = nav_group(top, "Search signals")
    for status, label, score, _ in CATEGORIES:
        nav_item(g, NAV_LABEL.get(label, label), status, value=str(score) if score is not None else "Info",
                 active=active == label)
    g = nav_group(top, "Page quality")
    for status, label, value, _ in QUALITY:
        nav_item(g, label, status, value=value if label == "Readability" else "3 fail", active=active == "Page quality")
    g = nav_group(top, "Tools")
    nav_item(g, "Export", ic="download", active=active == "Export")
    nav_item(g, "Settings", ic="settings", active=active == "Settings")

    bottom = vstack(s, "sidebar foot", gap=12, pad=[28, 10, 0, 10])
    box = hstack(bottom, "providers", gap=8, pad=[10, 12, 10, 12], radius=10, stroke="line", cross="min",
                 extra={"dashes": [4, 4]})
    icon(box, "puzzle", 16, "ink3")
    text(box, "Third-party metrics: off", 12, 500, "ink3")
    r = hstack(bottom, "privacy", gap=8, cross="min")
    icon(r, "shield-check", 14, "ink3")
    text(r, "Everything ran in this browser. Nothing was sent.", 12, 400, "ink3")
    return s


def shell(parent, name, active, w=DASH_W):
    d = vstack(parent, name, fill="canvas", w=w, sw="fixed", clip=True, extra={"minHeight": DASH_MIN_H})
    topbar(d)
    body_h = DASH_MIN_H - TOPBAR_H
    body = hstack(d, "body", gap=0, cross="min", extra={"minHeight": body_h})
    # A hug frame can't stretch a child to its height, so the sidebar's panel is an absolute layer pinned to
    # the top and bottom of the body: it grows with the main column. The sidebar itself stays in the flow.
    frame(body, "sidebar panel", layout=None, w=SIDEBAR_W, h=body_h, sw="fixed", sv="fixed", fill="surface",
          stroke="line", sides=(0, 1, 0, 0), x=0, y=0,
          extra={"absolute": True, "constraints": {"horizontal": "left", "vertical": "topBottom"}})
    sidebar(body, active)
    return vstack(body, "main", gap=28, pad=[28, 32, 48, 32])


def page_head(m, title, badge=None, lede=None, action=None):
    h = vstack(m, "page head", gap=8)
    top = hstack(h, "title row", gap=12)
    text(top, title, 28, 700, "ink", fill=False, extra={"letterSpacing": -0.3})
    if badge:
        badge(top)
    spacer(top)
    if action:
        action(top)
    if lede:
        box = vstack(h, "lede", extra={"maxWidth": 760})
        text(box, lede, 15, 400, "ink2", line_height=22)
    return h


def score(status, value):
    return lambda h: chip(h, f"{value} / 100", status, ic=STATUS_ICON[status], size=13, weight=700)


def dsection(parent, title, note_text=None, action=None, gap=12):
    s = vstack(parent, f"section/{title}", gap=gap)
    head = hstack(s, "section head", gap=10)
    text(head, title, 17, 700, "ink", fill=False)
    if note_text:
        text(head, note_text, 13, 400, "ink3", fill=False)
    spacer(head)
    if action:
        action(head)
    return s


def columns(parent, right_w=400, gap=24):
    row = hstack(parent, "columns", gap=gap, cross="min")
    left = vstack(row, "main column", gap=28)
    right = vstack(row, "side column", gap=28, w=right_w, sw="fixed") if right_w else vstack(row, "side column",
                                                                                              gap=28)
    return left, right


# --- Building blocks ---------------------------------------------------------------------------

def stat_tile(parent, label, value, status=None, caption=None, ic=None):
    c = card(parent, f"tile/{label}", pad=[14, 16, 14, 16], gap=4)
    top = hstack(c, "label", gap=6)
    if status:
        status_icon(top, status, 16)
    elif ic:
        icon(top, ic, 16, "ink2")
    text(top, label, 13, 500, "ink2")
    text(c, value, 28, 700, "ink", tnum=True, max_lines=1, extra={"letterSpacing": -0.3})
    if caption:
        text(c, caption, 12, 400, "ink3")
    return c


def tiles(parent, items):
    row = hstack(parent, "tiles", gap=16, cross="min")
    for item in items:
        stat_tile(row, *item)
    return row


def cell(parent, width, align=None):
    return frame(parent, "cell", layout="horizontal", gap=6, w=width if isinstance(width, (int, float)) else None,
                 sw="fixed" if isinstance(width, (int, float)) else "fill", sv="hug", cross="center",
                 main="max" if align == "right" else None)


def table(parent, cols, rows, name="table", fills=None, foot=None):
    """cols: (label, width or "fill", align). A row cell is a string or a function that draws into the cell."""
    c = card(parent, name)
    head = hstack(c, "header", gap=16, pad=[10, 16, 10, 16], fill="sunken")
    for label, width, align in cols:
        text(cell(head, width, align), label, 12, 700, "ink3", align=align)
    for k, row in enumerate(rows):
        r = hstack(c, "row", gap=16, pad=[11, 16, 11, 16], stroke="line", sides=(1, 0, 0, 0),
                   fill=(fills or {}).get(k))
        for (label, width, align), value in zip(cols, row):
            box = cell(r, width, align)
            if callable(value):
                value(box)
            else:
                text(box, value, 14, 400, "ink", max_lines=1, align=align, tnum=True)
    if foot:
        f = hstack(c, "table foot", gap=12, pad=[10, 16, 10, 16], stroke="line", sides=(1, 0, 0, 0))
        foot(f)
    return c


def check_item(c, status, title, tag=None, value=None, mono=False, body=None, fix=None, first=False, tail=None):
    """An audit row. Open when it has a body: explanation, the value found, and how to fix it."""
    r = row_frame(c, f"check/{title}", first, layout="vertical", gap=10, pad=[14, 16, 14, 16])
    top = hstack(r, "top", gap=10)
    status_icon(top, status, 18)
    text(top, title, 15, 700, "ink", fill=False)
    if tag:
        chip(top, tag, status if status in ("warn", "fail") else "neutral", size=12)
    spacer(top)
    if tail:
        text(top, tail, 13, 400, "ink3", fill=False)
    icon(top, "chevron-down" if body else "chevron-right", 16, "ink3")
    inner = vstack(r, "details", gap=10, pad=[0, 0, 0, 28])
    if body:
        text(inner, body, 14, 400, "ink2")
        box = vstack(inner, "value found", pad=[10, 12, 10, 12], fill="sunken", radius=8)
        text(box, value, 13 if mono else 14, 400, "ink", family=MONO if mono else UI)
        if fix:
            f = hstack(inner, "how to fix", gap=10, pad=[2, 0, 2, 12], stroke="marker", sides=(0, 0, 0, 3),
                       cross="min")
            col = vstack(f, "text", gap=2)
            text(col, "How to fix", 13, 700, "ink")
            text(col, fix, 13, 400, "ink2")
    elif value:
        text(inner, value, 13 if mono else 14, 400, "ink2", family=MONO if mono else UI, max_lines=1)
    return r


def finding_rows(c, items=FIX_FIRST):
    for k, (status, label, family) in enumerate(items):
        r = row_frame(c, "finding", k == 0, pad=[13, 16, 13, 16])
        status_icon(r, status, 18)
        text(r, label, 15, 500, "ink")
        text(r, family, 13, 500, "ink3", fill=False)
        icon(r, "chevron-right", 16, "ink3")


def category_card(parent, status, label, value, note_text):
    c = card(parent, f"signal/{label}", pad=16, gap=10)
    top = hstack(c, "name", gap=8)
    status_icon(top, status, 16)
    text(top, label, 14, 700, "ink", max_lines=1)
    icon(top, "chevron-right", 16, "ink3")
    v = hstack(c, "value", gap=4, cross="baseline")
    if value is None:
        text(v, "Info", 26, 700, "ink", fill=False)
        text(v, "no score", 13, 400, "ink3", fill=False)
    else:
        text(v, str(value), 26, 700, "ink", fill=False, tnum=True)
        text(v, "/ 100", 13, 400, "ink3", fill=False)
    if value is not None:
        meter(c, value)
    else:
        frame(c, "no meter", layout=None, h=6, sw="fill", sv="fixed", radius=3, stroke="line",
              extra={"dashes": [3, 3]})
    text(c, note_text, 12, 400, "ink3")
    return c


def grid_rows(parent, items, per_row, draw, gap=16, name="grid"):
    g = vstack(parent, name, gap=gap)
    for k in range(0, len(items), per_row):
        row = hstack(g, "grid row", gap=gap, cross="min")
        for item in items[k:k + per_row]:
            draw(row, *item)
        for _ in range(per_row - len(items[k:k + per_row])):
            frame(row, "empty", layout=None, h=1, sw="fill", sv="fixed")
    return g


def search_box(parent, placeholder, w=280):
    b = hstack(parent, "search", gap=8, pad=[8, 12, 8, 12], fill="surface", radius=8, stroke="line", w=w,
               sw="fixed")
    icon(b, "search", 16, "ink3")
    text(b, placeholder, 14, 400, "ink3", max_lines=1)
    return b


def metric_card(parent, abbr, full, value, unit, tone, rating, zones, pos, labels, detail, live=None):
    c = card(parent, pad=14, gap=10)
    top = hstack(c, "top", gap=8, cross="min")
    names = vstack(top, "names", gap=0)
    text(names, abbr, 14, 700, "ink")
    text(names, full, 12, 400, "ink3")
    chip(top, rating, tone, ic=STATUS_ICON[tone])
    val = hstack(c, "value", gap=4, cross="baseline")
    text(val, value, 32, 700, "ink", fill=False, tnum=True, extra={"letterSpacing": -0.5})
    text(val, unit, 14, 500, "ink2", fill=False)
    scale_bar(c, zones, pos, labels)
    text(c, detail, 13, 400, "ink2")
    if live:
        r = hstack(c, "live", gap=6)
        frame(r, "live dot", layout=None, w=7, h=7, sw="fixed", sv="fixed", fill="pass", radius=4)
        text(r, live, 12, 400, "ink3")
    return c


# --- Pages -------------------------------------------------------------------------------------

def overview(parent, name, w=DASH_W):
    narrow = w < 1200
    m = shell(parent, name, "Overview", w)
    page_head(m, "Overview", lede="8 findings across 8 search signals. Two can stop the page from showing well "
                                  "in search results: start with those.")
    tiles(m, [("To fix", "2", "fail", "Can keep the page out of results"),
              ("To check", "6", "warn", "Worth a look, not urgent"),
              ("Passed", "31", "pass", "Nothing to report"),
              ("Not checked", "1", "lock", "Needs access to another site")])
    left, right = (m, m) if narrow else columns(m, 400)  # narrow: "This page" goes under "Fix first"
    s = dsection(left, "Fix first", action=lambda h: button(h, "See all 8 findings", "ghost", small=True))
    finding_rows(card(s), FIX_FIRST + [("warn", "Layout shift of 0.18 while the page loads", "Core Web Vitals"),
                                       ("warn", "Article has no dateModified", "JSON-LD"),
                                       ("warn", "An H4 follows an H2", "Meta and headings")])
    s = dsection(right, "This page")
    c = card(s)
    facts = [("HTTP status", "200"), ("Indexable", "Yes"), ("Canonical", "Points to itself"), ("Language", "en"),
             ("Words", "1,284"), ("Links", "64"), ("Structured data", "Article, Breadcrumb")]
    for k, (label, value) in enumerate(facts):
        line_row(c, label, value, first=k == 0)

    s = dsection(m, "Search signals", "Score out of 100")
    grid_rows(s, CATEGORIES, 2 if narrow else 4, category_card)
    s = dsection(m, "Page quality", "Google doesn't use these to rank pages. They show how easy the page is to read.")
    row = hstack(s, "quality", gap=16, cross="min")
    for status, label, value, sub in QUALITY:
        c = card(row, f"quality/{label}", pad=16, gap=6)
        top = hstack(c, "name", gap=8)
        status_icon(top, status, 16)
        text(top, label, 14, 700, "ink")
        icon(top, "chevron-right", 16, "ink3")
        v = hstack(c, "value", gap=6, cross="baseline")
        text(v, value, 26, 700, "ink", fill=False, tnum=True)
        text(v, "Flesch reading ease" if label == "Readability" else "colour pairs fail AA", 13, 400, "ink3",
             fill=False)
        text(c, "Plain English, easy for most adults" if label == "Readability" else "21 elements are hard to read",
             12, 400, "ink3")
    return m


def meta_headings(parent, name, w=DASH_W):
    m = shell(parent, name, "Meta and headings", w)
    page_head(m, "Meta and headings", score("warn", 72),
              "Title and indexing rules look sound. The description runs long and one heading level is skipped.")
    tiles(m, [("Passed", "6", "pass"), ("To check", "2", "warn"), ("To fix", "0", "fail")])
    left, right = columns(m, 420)
    s = dsection(left, "Meta tags")
    c = card(s)
    check_item(c, "pass", "Title", f"{len(TITLE)} chars, 412 px", TITLE, first=True)
    check_item(c, "warn", "Meta description", f"{len(DESCRIPTION)} chars, 1,012 px", DESCRIPTION,
               body="Longer than the space desktop results give it, so the end will be cut after about 920 px.",
               fix="Aim for 150 characters or fewer. Try a shorter version on the SERP preview page.")
    check_item(c, "pass", "Canonical", "Points to this page", f"https://{URL}", mono=True)
    check_item(c, "pass", "Robots meta", None, "index, follow", mono=True)
    check_item(c, "pass", "X-Robots-Tag", "Response header", "Not set")
    check_item(c, "pass", "Language", None, '<html lang="en">', mono=True)

    s = dsection(right, "Headings", action=lambda h: button(h, "Show on page", "secondary", ic="eye", small=True))
    c = card(s)
    outline = [(1, PAGE_TITLE), (2, "What you need"), (3, "Coffee"), (3, "Water"), (2, "The 12-hour method"),
               (4, "Straining"), (2, "How long it keeps"), (2, "Questions")]
    for k, (level, label) in enumerate(outline):
        skipped = level == 4
        r = row_frame(c, f"h{level}", k == 0, gap=8, pad=[9, 14, 9, 14 + (level - 1) * 16],
                      fill="warnBg" if skipped else None)
        chip(r, f"H{level}", "warn" if skipped else "neutral", size=11, weight=700)
        text(r, label, 14, 400, "ink", max_lines=1)
        if skipped:
            text(r, "Skips H3", 12, 700, "warn", fill=False)
    note(s, "1 H1, 4 H2, 2 H3, 1 H4. Screen readers use this outline to move around the page.")
    return m


def raw_rendered(parent, name, w=DASH_W):
    m = shell(parent, name, "Raw HTML vs rendered", w)
    page_head(m, "Raw HTML vs rendered", score("fail", 58),
              "Crawlers may read the HTML before JavaScript runs. The meta description and one JSON-LD block "
              "only appear after it runs.")
    tiles(m, [("Same in both", "4", "pass", "Title, canonical, robots meta, H1"),
              ("Only after JavaScript", "1", "fail", "Meta description"),
              ("Grows with JavaScript", "3", "warn", "Words, internal links, JSON-LD blocks")])
    rows = [("pass", "Title", "Same", "Same"), ("fail", "Meta description", "Missing", "159 chars"),
            ("pass", "Canonical", "Same", "Same"), ("pass", "Robots meta", "Same", "Same"),
            ("pass", "H1", "Same", "Same"), ("warn", "Words", "412", "1,284"),
            ("warn", "Internal links", "12", "47"), ("warn", "JSON-LD blocks", "1", "2")]

    def check_cell(status, label):
        def draw(box):
            status_icon(box, status, 16)
            text(box, label, 14, 500, "ink")
        return draw

    def value_cell(value, tone="ink"):
        return lambda box: text(box, value, 14, 400 if value == "Same" else 700, tone, align="right", tnum=True)

    s = dsection(m, "Compared", "Raw HTML fetched again without cookies, like a crawler")
    table(s, [("Check", "fill", None), ("Raw HTML", 200, "right"), ("Rendered", 200, "right")],
          [[check_cell(st, lb), value_cell(raw, "fail" if raw == "Missing" else "ink2"), value_cell(rend)]
           for st, lb, raw, rend in rows], fills={1: "failBg"})

    s = dsection(m, "The head, before and after JavaScript",
                 action=lambda h: button(h, "View the full raw HTML", "secondary", ic="file-text", small=True))
    row = hstack(s, "panes", gap=16, cross="min")
    base = ['<head>', '  <title>Cold brew at home: the 12-hour method | Brewlab</title>',
            f'  <link rel="canonical" href="https://{URL}">', '  <meta name="robots" content="index, follow">',
            '  <script type="application/ld+json">{"@type": "BreadcrumbList", …}</script>',
            '  <script src="/assets/app.js" defer></script>']
    for title, lines, marks in (
            ("Raw HTML", base + ["</head>"], {}),
            ("Rendered, after JavaScript",
             base + ['  <meta name="description" content="Learn how to make smooth cold brew…">',
                     '  <script type="application/ld+json">{"@type": "Article", …}</script>', "</head>"],
             {6: "fail", 7: "marker"})):
        pane = vstack(row, f"pane/{title}", gap=8)
        text(pane, title, 13, 700, "ink2")
        code(pane, lines, marks=marks, numbers=list(range(1, len(lines) + 1)))
    legend = hstack(s, "legend", gap=16)
    for tone, label in (("failBg", "A tag crawlers need, added by JavaScript"),
                        ("markerSoft", "Other content added by JavaScript")):
        item = hstack(legend, f"legend/{label}", gap=6, sw="hug")
        frame(item, "swatch", layout=None, w=14, h=14, sw="fixed", sv="fixed", radius=3, fill=tone, stroke="line")
        text(item, label, 12, 400, "ink3", fill=False)
    return m


def web_vitals(parent, name, w=DASH_W):
    m = shell(parent, name, "Core Web Vitals", w)
    page_head(m, "Core Web Vitals", lambda h: chip(h, "Live", "pass", dot=True, size=13, weight=700),
              "Measured on this visit, on your device and connection. Your visitors' numbers will differ. "
              "INP updates while you use the page in its own tab.")
    row = hstack(m, "metrics", gap=16, cross="min")
    metric_card(row, "LCP", "Largest Contentful Paint", "2.1", "s", "pass", "Good", [2.5, 1.5, 2], 35,
                ["Good up to 2.5 s", "Poor over 4 s"], "Largest element: the hero image, img.hero.")
    metric_card(row, "CLS", "Cumulative Layout Shift", "0.18", "", "warn", "Needs work", [0.1, 0.15, 0.15], 45,
                ["Good up to 0.1", "Poor over 0.25"], "Biggest shift: div.newsletter-banner pushed the text down 96 px.")
    metric_card(row, "INP", "Interaction to Next Paint", "240", "ms", "warn", "Needs work", [200, 300, 300], 30,
                ["Good up to 200 ms", "Poor over 500 ms"], "Slowest: a click on “Add to my list”.",
                live="6 interactions so far. Keep using the page to refine it.")
    left, right = columns(m, 440)
    s = dsection(left, "What moved the numbers")
    c = card(s)
    causes = [("warn", "Layout shift, 0.14", "div.newsletter-banner", "Appeared 1.8 s after load, above the text."),
              ("warn", "Slow interaction, 240 ms", "button.add-to-list", "Most of it was a long task in app.js."),
              ("pass", "Largest element, 2.1 s", "img.hero", "Loaded early, with fetchpriority=\"high\".")]
    for k, (status, title, element, sub) in enumerate(causes):
        r = row_frame(c, f"cause/{title}", k == 0, cross="min", pad=[13, 16, 13, 16])
        status_icon(r, status, 18)
        col = vstack(r, "text", gap=3)
        top = hstack(col, "top", gap=8)
        text(top, title, 14, 700, "ink", fill=False)
        text(top, element, 12, 400, "ink2", family=MONO)
        text(col, sub, 13, 400, "ink3")
        button(r, "Show on page", "ghost", ic="eye", small=True)
    s = dsection(right, "Other timings")
    c = card(s)
    for k, (label, value) in enumerate((("Time to first byte", "380 ms"), ("First Contentful Paint", "1.2 s"),
                                        ("Page weight", "1.9 MB"), ("Requests", "46"))):
        line_row(c, label, value, first=k == 0)
    banner(right, "neutral", "puzzle", "Data from real Chrome users (CrUX) needs a Google API key. "
                                       "It could come later as an opt-in plugin.", title="Field data")
    return m


def ai_crawlers(parent, name, w=DASH_W):
    m = shell(parent, name, "AI crawlers and llms.txt", w)
    page_head(m, "AI crawlers and llms.txt", lambda h: chip(h, "Info, no score", "info", ic="info", size=13,
                                                             weight=700),
              "Who may crawl this site for AI, according to robots.txt. Blocking or allowing them is your choice, "
              "so there is no score.")
    tiles(m, [("Blocked", "3", None, "GPTBot, Google-Extended, CCBot", "lock"),
              ("Allowed", "3", None, "1 by name, 2 through *", "check"),
              ("llms.txt", "Found", "pass", "2.4 kB, 14 links")])
    left, right = columns(m, 380)

    def bot_cell(bot):
        def draw(box):
            icon(box, "bot", 16, "ink2")
            text(box, bot, 14, 700, "ink", max_lines=1)
        return draw

    s = dsection(left, "AI crawlers in robots.txt")
    table(s, [("Crawler", "fill", None), ("Owner", 110, None), ("Access", 100, None), ("Why", 210, None)],
          [[bot_cell(bot), owner,
            (lambda b: (lambda box: chip(box, "Blocked" if b else "Allowed", "neutral", ic="lock" if b else "check")))(
                blocked),
            (lambda r: (lambda box: text(box, r, 12, 400, "ink2", family=MONO if r.startswith("Line") else UI,
                                         max_lines=1)))(rule)]
           for bot, owner, blocked, rule in BOTS])
    s = dsection(left, "llms.txt")
    c = card(s)
    line_row(c, "/llms.txt", "Found, 2.4 kB", first=True, status="pass")
    line_row(c, "Title (H1)", "Brewlab", status="pass")
    line_row(c, "Summary (blockquote)", "Present", status="pass")
    line_row(c, "Links", "14 in 3 sections", status="pass")
    line_row(c, "/llms-full.txt", "Not found", status="info", value_tone="ink2")
    note(s, "llms.txt is a community proposal (llmstxt.org), not a web standard.")
    s = dsection(right, "robots.txt", f"{HOST}/robots.txt, 200, 1.2 kB")
    code(s, ROBOTS, marks={3: "marker", 4: "marker", 9: "marker", 10: "marker", 12: "marker", 13: "marker"},
         numbers=list(range(1, len(ROBOTS) + 1)))
    return m


def json_ld(parent, name, w=DASH_W):
    m = shell(parent, name, "JSON-LD", w)
    page_head(m, "JSON-LD", score("warn", 80),
              "2 blocks found. Article can show as a rich result; one recommended field is missing.")
    tiles(m, [("Blocks", "2", None, "1 added by JavaScript", "braces"),
              ("Valid", "2", "pass", "Article, BreadcrumbList"),
              ("Recommended fields missing", "1", "warn", "dateModified in Article")])
    left, right = columns(m, 480)
    s = dsection(left, "Blocks on this page")
    c = card(s)
    head = row_frame(c, "block head", True, fill="sunken", pad=[12, 16, 12, 16])
    icon(head, "braces", 16, "ink2")
    text(head, "Article", 15, 700, "ink")
    chip(head, "Added by JavaScript", "neutral")
    fields = [("pass", "headline", PAGE_TITLE), ("pass", "image", "3 images"), ("pass", "datePublished", "2026-10-04"),
              ("warn", "dateModified", "Recommended, missing"), ("pass", "author", "Person, Sam Rivera")]
    for status, key, value in fields:
        r = row_frame(c, f"field/{key}", False, pad=[10, 16, 10, 16], fill="warnBg" if status == "warn" else None)
        status_icon(r, status, 16)
        key_box = frame(r, "key", layout="horizontal", w=180, sw="fixed", sv="hug")
        text(key_box, key, 13, 400, "ink", family=MONO)
        text(r, value, 14, 500 if status == "warn" else 400, "warn" if status == "warn" else "ink", max_lines=1)
    c = card(left)
    head = row_frame(c, "block head", True, fill="sunken", pad=[12, 16, 12, 16])
    icon(head, "braces", 16, "ink2")
    text(head, "BreadcrumbList", 15, 700, "ink")
    chip(head, "In the raw HTML", "neutral")
    r = row_frame(c, "field/itemListElement", False, pad=[10, 16, 10, 16])
    status_icon(r, "pass", 16)
    text(r, "Home › Guides › Cold brew", 14, 400, "ink")
    s = dsection(right, "Suggested fix", action=lambda h: button(h, "Copy JSON-LD", "secondary", ic="copy", small=True))
    code(s, ['{', '  "@context": "https://schema.org",', '  "@type": "Article",', '  "headline": "Cold brew at home…",',
             '  "datePublished": "2026-10-04",', '  "dateModified": "2026-11-20",',
             '  "author": {"@type": "Person", "name": "Sam Rivera"}', '}'], marks={5: "marker"})
    note(s, "Checked here against Google's rich result rules. Google's Rich Results Test has the final word.")
    return m


def hreflang(parent, name, w=DASH_W):
    m = shell(parent, name, "hreflang", w)
    page_head(m, "hreflang", score("fail", 50),
              "5 alternates declared. One returns 404 and one needs your permission to be checked.")
    tiles(m, [("Alternates", "5", None, "Including x-default", "globe"), ("Valid", "3", "pass", "en, fr, x-default"),
              ("Broken", "1", "fail", "es-MX returns 404"), ("Not checked", "1", "lock", "de needs your permission")])
    alts = [("en", URL, "200", "Itself", "pass", "This page"),
            ("fr", f"{HOST}/fr/guides/cold-brew", "200", "Yes", "pass", "Links back"),
            ("de", "de.brewlab.example/anleitungen/cold-brew", "Not checked", "Not checked", "lock",
             "Needs access to de.brewlab.example"),
            ("es-MX", f"{HOST}/mx/guias/cold-brew", "404", "No", "fail", "Returns 404"),
            ("x-default", URL, "200", "Itself", "pass", "Same page as en")]

    def lang_cell(lang):
        return lambda box: chip(box, lang, "neutral", weight=700)

    def verdict_cell(status, verdict):
        def draw(box):
            status_icon(box, status, 16)
            text(box, verdict, 13, 500, {"pass": "pass", "fail": "fail", "lock": "ink2"}[status], max_lines=1)
        return draw

    s = dsection(m, "Alternates")
    table(s, [("Language", 100, None), ("URL", "fill", None), ("Status", 110, None), ("Links back", 110, None),
              ("Result", 280, None)],
          [[lang_cell(lang), (lambda u: (lambda box: text(box, u, 14, 400, "ink2", max_lines=1)))(url), code_, back,
            verdict_cell(status, verdict)] for lang, url, code_, back, status, verdict in alts],
          fills={3: "failBg"})
    left, right = columns(m, 560)
    s = dsection(left, "Permission needed")
    c = card(s, pad=18, gap=12, stroke="ink", sweight=1.5)
    head = hstack(c, "title", gap=8)
    icon(head, "lock", 18, "ink")
    text(head, "Check de.brewlab.example too?", 16, 700, "ink")
    text(c, "To see whether de.brewlab.example links back to this page, SEOLens needs to read that site. "
            "Your browser asks you first. You can remove this access in Settings.", 14, 400, "ink2")
    row = hstack(c, "actions", gap=8)
    button(row, "Allow de.brewlab.example", "primary", small=True)
    button(row, "Skip", "ghost", small=True)
    s = dsection(right, "Tags on this page")
    code(s, ['<link rel="alternate" hreflang="en" href="…/guides/cold-brew">',
             '<link rel="alternate" hreflang="fr" href="…/fr/guides/cold-brew">',
             '<link rel="alternate" hreflang="de" href="https://de.brewlab…">',
             '<link rel="alternate" hreflang="es-MX" href="…/mx/guias/cold-brew">',
             '<link rel="alternate" hreflang="x-default" href="…/guides/cold-brew">'], marks={3: "fail"})
    return m


def serp_result(parent, width, title_size, desc, name):
    box = vstack(parent, name, gap=4, w=width, sw="fixed")
    site = hstack(box, "site", gap=10)
    fav = frame(site, "favicon", layout="horizontal", w=28, h=28, sw="fixed", sv="fixed", radius=14,
                fill="sunken", main="center", cross="center")
    text(fav, "B", 13, 800, "ink", family=SITE, fill=False)
    col = vstack(site, "names", gap=0)
    text(col, "Brewlab", 14, 500, "ink")
    text(col, "https://www.brewlab.example › guides › cold-brew", 12, 400, "ink3", max_lines=1)
    text(box, TITLE, title_size, 400, "info")
    text(box, desc, 14, 400, "ink2")
    return box


def serp(parent, name, w=DASH_W):
    m = shell(parent, name, "SERP preview", w)
    page_head(m, "SERP preview", score("warn", 70),
              "How the result may look, drawn at real size. The title fits; the description is cut after about "
              "920 px.")
    left, right = columns(m, 420)
    cut = DESCRIPTION[:-len("in the fridge.")].rstrip() + " …"
    s = dsection(left, "Desktop", "600 px wide, like a results page", action=lambda h: icon(h, "monitor", 18, "ink3"))
    c = card(s, pad=24)
    serp_result(c, 600, 20, cut, "desktop result")
    s = dsection(left, "Mobile", "360 px wide", action=lambda h: icon(h, "smartphone", 18, "ink3"))
    c = card(s, pad=24)
    serp_result(c, 360, 18, DESCRIPTION[:118].rstrip() + " …", "mobile result")

    s = dsection(right, "Widths")
    c = card(s, pad=16, gap=16)
    t = vstack(c, "title width", gap=6)
    r = hstack(t, "label", gap=8)
    status_icon(r, "pass", 16)
    text(r, "Title", 14, 500, "ink")
    text(r, "412 of 580 px", 13, 700, "ink", fill=False, tnum=True)
    meter(t, 412, 580)
    d = vstack(c, "description width", gap=6)
    r = hstack(d, "label", gap=8)
    status_icon(r, "warn", 16)
    text(r, "Description", 14, 500, "ink")
    text(r, "1,012 of 920 px", 13, 700, "warn", fill=False, tnum=True)
    meter(d, 920, 920, over=92)
    text(d, "About 92 px, the last 14 characters, will be cut.", 12, 500, "warn")

    s = dsection(right, "Try another version")
    c = card(s, pad=16, gap=14)
    new_title = "Cold brew at home: 12 hours, 3 steps | Brewlab"
    new_desc = "Smooth cold brew at home with our 12-hour method: grind, ratio, filtering and how long it keeps."
    field(c, "Title", new_title, f"{len(new_title)} chars, 398 px", focused=True, meta_tone="pass")
    field(c, "Description", new_desc, f"{len(new_desc)} chars, 610 px", meta_tone="pass")
    row = hstack(c, "actions", gap=8)
    button(row, "Copy both", "secondary", ic="copy", small=True)
    button(row, "Reset", "ghost", small=True)
    note(right, "A preview only. Search engines may rewrite titles and descriptions.")
    return m


TABLE_LINKS = [  # anchor, url, count, type, rels, status
    ("this burr grinder", "amzn.example/dp/B0C7", 1, "External", ["sponsored", "nofollow"], "lock"),
    ("cold brew ratio calculator", "/tools/ratio", 1, "Internal", [], "200"),
    ("Specialty Coffee Association", "sca.example/brewing", 1, "External", [], "lock"),
    ("nicebeans.example", "nicebeans.example", 1, "External", ["ugc", "nofollow"], "lock"),
    ("Buy the 1 L jar", "shop.example/jar", 1, "External", ["sponsored"], "lock"),
    ("Guides", "/guides", 3, "Internal", [], "200"),
    ("Home", "/", 2, "Internal", [], "200"),
    ("Grind size chart", "/guides/grind-size", 1, "Internal", [], "301"),
    ("Brewlab newsletter", "/newsletter", 1, "Internal", [], "200"),
]


def links(parent, name, w=DASH_W):
    m = shell(parent, name, "Links", w)
    page_head(m, "Links", score("pass", 92), "64 links, 58 unique. 9 carry nofollow, sponsored or ugc.")
    tiles(m, [("Total", "64", None, None, "link"), ("Unique", "58", None, None, "link"),
              ("Internal", "47", None, None, "link"), ("External", "17", None, None, "external-link"),
              ("With rel", "9", None, None, "highlighter")])
    bar = hstack(m, "toolbar", gap=12)
    segmented(bar, ["All 64", "Internal 47", "External 17", "With rel 9"], "All 64", full=False)
    search_box(bar, "Filter by URL or anchor text")
    spacer(bar)
    button(bar, "Highlight on page", "primary", ic="highlighter", small=True)
    button(bar, "Check status codes", "secondary", ic="rotate-cw", small=True)
    button(bar, "Export CSV", "secondary", ic="download", small=True)

    def url_cell(url, count):
        def draw(box):
            icon(box, "link" if url.startswith("/") else "external-link", 14, "ink3")
            text(box, url, 14, 400, "ink2", fill=False, max_lines=1)
            if count > 1:
                chip(box, f"{count}×", "neutral", size=11, weight=700)
        return draw

    def rel_cell(rels):
        def draw(box):
            if not rels:
                text(box, "follow", 13, 400, "ink3")
            for rel in rels:
                rel_chip(box, rel)
        return draw

    def status_cell(status):
        def draw(box):
            if status == "lock":
                icon(box, "lock", 14, "ink3")
                text(box, "Needs access", 13, 400, "ink3")
            else:
                chip(box, f"HTTP {status}", "pass" if status == "200" else "info", size=12, weight=700)
        return draw

    rows = [[(lambda a: (lambda box: text(box, a, 14, 500, "ink", max_lines=1)))(anchor), url_cell(url, count), kind,
             rel_cell(rels), status_cell(status)] for anchor, url, count, kind, rels, status in TABLE_LINKS]

    def foot(f):
        text(f, f"Showing {len(TABLE_LINKS)} of 58 unique links", 13, 400, "ink3")
        button(f, "Previous", "ghost", ic="chevron-left", small=True, opacity=0.45)
        button(f, "Next", "secondary", small=True)

    table(m, [("Anchor text", "fill", None), ("URL", "fill", None), ("Type", 100, None), ("rel", 200, None),
              ("Status", 150, None)], rows, fills={0: "markerSoft"}, foot=foot)
    note(m, "Same-site links are checked right away. Other sites need your permission.")
    return m


def contrast_pair(c, fg, bg, needs, count, first, large=False):
    r = row_frame(c, f"pair/{fg} on {bg}", first, pad=[12, 16, 12, 16])
    sample = frame(r, "sample", layout="horizontal", w=56, h=40, sw="fixed", sv="fixed", radius=6, fill=bg,
                   stroke="line", main="center", cross="center")
    text(sample, "Aa", 18 if large else 15, 700, fg, fill=False)
    col = vstack(r, "text", gap=2)
    text(col, f"{ratio(fg, bg):.1f}:1, needs {needs}:1", 14, 700, "ink")
    text(col, f"{fg} on {bg}", 12, 400, "ink2", family=MONO)
    text(r, count + (", large text" if large else ""), 13, 400, "ink3", fill=False)
    button(r, "Show", "ghost", ic="eye", small=True)
    status_icon(r, "fail", 18)


def quality(parent, name, w=DASH_W):
    m = shell(parent, name, "Page quality", w)
    page_head(m, "Page quality", lede="How easy this page is to read and use.")
    banner(m, "info", "info", "Google doesn't use readability or contrast to rank pages. They are here because "
                              "a page people can read is a better page.", title="Quality, not ranking")
    row = hstack(m, "quality columns", gap=24, cross="min")
    s = dsection(row, "Readability")
    c = card(s, pad=18, gap=12)
    top = hstack(c, "score", gap=10, cross="baseline")
    text(top, "64", 40, 700, "ink", fill=False, tnum=True)
    text(top, "Flesch reading ease", 14, 500, "ink2")
    chip(top, "Plain English", "pass")
    scale_bar(c, [50, 10, 40], 64, ["0, very hard", "100, very easy"], tones=("fail", "warn", "pass"))
    c2 = card(s)
    line_row(c2, "Average sentence", "17 words", first=True)
    line_row(c2, "Sentences over 25 words", "6", status="warn")
    line_row(c2, "Words", "1,284")
    line_row(c2, "Language", "English")
    s = dsection(row, "Text contrast", "WCAG 2.2 AA")
    c = card(s)
    pairs = [("#9AA3AD", "#FFFFFF", 4.5, "12 elements", False), ("#FFFFFF", "#F2A33A", 3, "2 elements", True),
             ("#7C8794", "#F4F4F4", 4.5, "5 elements", False)]
    for k, (fg, bg, needs, count, large) in enumerate(pairs):
        contrast_pair(c, fg, bg, needs, count, k == 0, large)
    r = row_frame(c, "passing", False, pad=[12, 16, 12, 16])
    status_icon(r, "pass", 18)
    text(r, "41 other colour pairs pass", 14, 400, "ink")
    note(s, "4.5:1 for body text, 3:1 for large text (24 px, or 19 px bold).")
    return m


def setting_row(c, title, sub, first, control=None):
    r = row_frame(c, f"setting/{title}", first, cross="min", pad=[13, 16, 13, 16])
    col = vstack(r, "text", gap=2)
    text(col, title, 14, 500, "ink")
    if sub:
        text(col, sub, 13, 400, "ink3")
    if control:
        control(r)
    return r


def settings(parent, name, w=DASH_W):
    m = shell(parent, name, "Settings", w)
    page_head(m, "Settings", lede="SEOLens reads a page only when you call it, and keeps nothing once the tab "
                                  "closes.")
    row = hstack(m, "settings columns", gap=24, cross="min")
    left = vstack(row, "left", gap=28)
    right = vstack(row, "right", gap=28)

    s = dsection(left, "Calling SEOLens")
    c = card(s)
    r = row_frame(c, "setting/shortcut", True, cross="center", pad=[13, 16, 13, 16])
    col = vstack(r, "text", gap=2)
    text(col, "Keyboard shortcut", 14, 500, "ink")
    text(col, "Change it in Chrome's shortcut settings. In Firefox, right here.", 13, 400, "ink3")
    keys(r, ["Alt", "Shift", "S"])
    setting_row(c, "Right-click menu", "Inspect this page, a link or the selected text", False,
                lambda rr: toggle(rr, True))
    setting_row(c, "Toolbar icon", "Analyses the page, then opens", False,
                lambda rr: segmented(rr, ["Quick view", "Full report"], "Quick view", full=False))
    setting_row(c, "Full report tab", "Where the new tab opens", False,
                lambda rr: segmented(rr, ["Next to the page", "At the end"], "Next to the page", full=False))

    s = dsection(left, "Search results")
    c = card(s)
    setting_row(c, "Annotate search results", "Adds title width and description length under each result. "
                                              "Off by default.", True, lambda rr: toggle(rr, False))
    for label, sub, on in (("When I call SEOLens on a results page", "No extra permission", True),
                           ("Automatically on results pages", "Needs access to the search sites you pick", False)):
        r = row_frame(c, f"mode/{label}", False, cross="min", pad=[11, 16, 11, 16])
        radio(r, on, opacity=0.45)
        col = vstack(r, "text", gap=2, extra={"opacity": 0.45})
        text(col, label, 14, 400, "ink")
        text(col, sub, 13, 400, "ink3")

    s = dsection(left, "Appearance")
    segmented(s, ["System", "Light", "Dark"], "System")

    s = dsection(right, "Site access", "Asked only when a check needs it")
    c = card(s)
    access = [("This tab, when you call SEOLens", "Ends when you leave the page", None),
              ("de.brewlab.example", "Allowed 2 Dec, to check hreflang", "Remove"),
              (HOST, "Allowed so links can be checked", "Remove")]
    for k, (site, sub, action) in enumerate(access):
        r = row_frame(c, f"access/{site}", k == 0, cross="center", pad=[13, 16, 13, 16])
        icon(r, "globe" if action else "shield-check", 16, "ink2")
        col = vstack(r, "text", gap=2)
        text(col, site, 14, 500, "ink", max_lines=1)
        text(col, sub, 13, 400, "ink3")
        if action:
            button(r, action, "ghost", small=True)
        else:
            chip(r, "Always", "neutral")

    s = dsection(right, "Data")
    c = card(s, pad=16, gap=12)
    text(c, "Results stay in memory for each tab and are deleted when the tab closes. robots.txt and llms.txt "
            "are kept for 15 minutes.", 14, 400, "ink2")
    button(c, "Clear now", "secondary", ic="trash", small=True)

    s = dsection(right, "Third-party metrics")
    c = card(s)
    r = row_frame(c, "providers", True, cross="min", pad=[13, 16, 13, 16])
    icon(r, "puzzle", 18, "ink3")
    col = vstack(r, "text", gap=2)
    text(col, "No plugin installed", 14, 500, "ink2")
    text(col, "Semrush, Ahrefs or Moz may come later, each with your own API key and its own permission.",
         13, 400, "ink3")
    note(right, "SEOLens 0.1.0. Open source, no account, no telemetry.")
    return m


def export(parent, name, w=DASH_W):
    m = shell(parent, name, "Export", w)
    page_head(m, "Export", lede="Save this report for a ticket, a spreadsheet or a script. Exports stay on your "
                                "device.")
    row = hstack(m, "columns", gap=24, cross="min")
    left_box = vstack(row, "options", gap=28, w=420, sw="fixed")
    right = vstack(row, "preview column", gap=28)
    s = dsection(left_box, "Format")
    c = card(s)
    for k, (fmt, sub) in enumerate((("Markdown", "For notes, tickets and pull requests"),
                                    ("CSV", "One row per check, for spreadsheets"), ("JSON", "Everything, for scripts"))):
        on = k == 0
        r = row_frame(c, f"format/{fmt}", k == 0, cross="min", fill="markerSoft" if on else None, pad=[13, 16, 13, 16])
        radio(r, on)
        col = vstack(r, "text", gap=2)
        text(col, fmt, 14, 700 if on else 500, "ink")
        text(col, sub, 13, 400, "ink3")
    s = dsection(left_box, "Include")
    c = card(s)
    for k, (label, on) in enumerate((("Passed checks too", True), ("Suggested fixes", True),
                                     ("Page URL and time", True), ("Code excerpts", False))):
        r = row_frame(c, f"include/{label}", k == 0, pad=[11, 16, 11, 16])
        checkbox(r, on)
        text(r, label, 14, 400, "ink")
    s = dsection(right, "Preview", action=lambda h: (button(h, "Download .md", "secondary", ic="download", small=True),
                                                     button(h, "Copy Markdown", "primary", ic="copy", small=True)))
    code(s, ["# SEOLens report", f"{URL}", "2 Dec 2026, 14:32", "", "## Fix first",
             "- [fail] Meta description added by JavaScript", "- [fail] es-MX alternate returns 404",
             "- [warn] Description cut at about 920 px", "", "## Scores", "| Check | Score |", "|---|---|",
             "| Meta and headings | 72 |", "| Raw HTML vs rendered | 58 |", "| Core Web Vitals | 74 |",
             "| JSON-LD | 80 |", "| hreflang | 50 |", "| SERP preview | 70 |", "| Links | 92 |", "…"])
    return m


# --- Quick view popup --------------------------------------------------------------------------

def quick_view(parent, name, x=None, y=None, extra=None):
    p = vstack(parent, name, gap=0, fill="canvas", w=POPUP_W, sw="fixed", radius=12, stroke="line", clip=True,
               x=x, y=y, extra=extra)
    h = hstack(p, "header", gap=8, pad=[10, 8, 10, 14], stroke="line", sides=(0, 0, 1, 0))
    logo(h, 22)
    text(h, "seolens", 17, 800, "ink", extra={"letterSpacing": -0.2})
    icon_button(h, "settings")
    page = vstack(p, "page", gap=3, pad=[14, 16, 0, 16])
    text(page, PAGE_TITLE, 15, 700, "ink", max_lines=2)
    text(page, URL, 12, 400, "ink3", max_lines=1)
    meta = hstack(page, "analysed", gap=6, pad=[4, 0, 0, 0])
    icon(meta, "clock", 14, "ink3")
    text(meta, ANALYSED, 12, 400, "ink3")

    row = hstack(p, "counts", gap=8, pad=[14, 16, 0, 16], cross="min")
    for status, label, value in (("fail", "To fix", "2"), ("warn", "To check", "6"), ("pass", "Passed", "31")):
        c = card(row, f"count/{label}", pad=[10, 12, 10, 12], gap=2)
        text(c, value, 22, 700, "ink", tnum=True)
        lab = hstack(c, "label", gap=5)
        status_icon(lab, status, 14)
        text(lab, label, 12, 500, "ink2")

    s = vstack(p, "fix first", gap=8, pad=[16, 16, 0, 16])
    head = hstack(s, "head", gap=8)
    text(head, "Fix first", 13, 700, "ink2")
    c = card(s)
    for k, (status, label, family) in enumerate(FIX_FIRST):
        r = row_frame(c, "finding", k == 0, cross="min", pad=[11, 12, 11, 12])
        status_icon(r, status, 16)
        col = vstack(r, "text", gap=2)
        text(col, label, 14, 500, "ink")
        text(col, family, 12, 400, "ink3")

    acts = vstack(p, "actions", gap=8, pad=[16, 16, 0, 16])
    button(acts, "Open full report", "primary", ic="external-link", full=True)
    row = hstack(acts, "quick actions", gap=8)
    button(row, "Highlight links", "secondary", ic="highlighter", small=True, full=True)
    button(row, "Export", "secondary", ic="download", small=True, full=True)
    f = hstack(p, "footer", gap=8, pad=[16, 16, 16, 16], cross="min")
    icon(f, "shield-check", 14, "ink3")
    text(f, "Everything ran in this browser. Nothing was sent.", 12, 400, "ink3")
    return p


PAGES = [("Overview", overview), ("Meta and headings", meta_headings), ("Raw HTML vs rendered", raw_rendered),
         ("Core Web Vitals", web_vitals), ("AI crawlers and llms.txt", ai_crawlers), ("JSON-LD", json_ld),
         ("hreflang", hreflang), ("SERP preview", serp), ("Links", links), ("Page quality", quality),
         ("Settings", settings), ("Export", export)]
