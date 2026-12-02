"""The SEOLens report: a dashboard in its own browser tab, and the quick view popup.

The toolbar icon opens the quick view, a popup with the counts and what to fix
first. "Open full report" opens the dashboard in a new tab. Its sidebar lists
the categories and their sections. Each section page is a series of tests:
failed, to improve (with a tip), not checked, for information, passed. The
Audit page gathers every problem from every section. Sample data comes from
sample.py, so the figures match everywhere.
"""

from __future__ import annotations

from fc import MONO, SITE, UI, add, frame, icon, logo, ref, spacer, text
from sample import (BOTS, CATEGORIES, DESCRIPTION, HOST, PAGE_QUALITY, PAGE_TITLE, ROBOTS, SECTIONS, TESTS, TITLE,
                    URL, all_tests, counts, fix_first, problems, r1, section_status)
from ui import (STATUS_ICON, banner, button, card, checkbox, chip, code, field, hstack, icon_button, keys,
                line_row, meter, note, radio, rel_chip, row_frame, scale_bar, segmented, status_icon, toggle, vstack)

DASH_W = 1440
SIDEBAR_W = 256
DASH_MIN_H = 900
TOPBAR_H = 63  # measured: two lines of page title and URL, 12 px padding above and below
POPUP_W = 360

ANALYSED = "Analysed at 14:32 in 0.4 s"
NAV_LABEL = {"AI crawlers and llms.txt": "AI crawlers"}  # the page title keeps the full name

GROUPS = [("fail", "Failed"), ("warn", "To improve"), ("lock", "Not checked"), ("info", "For information"),
          ("pass", "Passed")]
SUMMARY = {"fail": "failed", "warn": "to improve", "lock": "not checked", "info": "for information",
           "pass": "passed"}
ADVICE = {"fail": "How to fix", "warn": "Tip", "lock": "Why"}
ACTION_ICON = {"Show on page": "eye", "Copy JSON-LD": "copy", "Open SERP preview": "search",
               "Check status codes": "rotate-cw"}


def plural(n, word):
    return f"{n} {word}" + ("" if n == 1 else "s")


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
    meta = hstack(col, "meta", gap=12)
    text(meta, URL, 12, 400, "ink3", fill=False)
    when = hstack(meta, "analysed", gap=4, sw="hug")
    icon(when, "clock", 12, "ink3")
    text(when, ANALYSED, 12, 400, "ink3", fill=False)
    acts = hstack(t, "actions", gap=8, sw="hug")
    button(acts, "Go to the page", "ghost", ic="external-link", small=True)
    button(acts, "Analyse again", "secondary", ic="rotate-cw", small=True)
    button(acts, "Export", "secondary", ic="download", small=True)
    return t


def nav_item(parent, label, status=None, ic=None, count=None, tone="neutral", active=False):
    r = hstack(parent, f"nav/{label}", gap=10, pad=[7, 10, 7, 10], radius=8,
               fill="markerSoft" if active else None)
    if status:
        status_icon(r, status, 16)
    else:
        icon(r, ic, 16, "ink" if active else "ink2")
    text(r, label, 14, 700 if active else 500, "ink", max_lines=1)
    if count:
        chip(r, str(count), tone, size=12, weight=700)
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
    nav_item(top, "Audit", ic="list-checks", count=len(problems()), active=active == "Audit")
    for category, sections in CATEGORIES:
        g = nav_group(top, category)
        for section in sections:
            status = section_status(section)
            n = counts(TESTS[section])
            nav_item(g, NAV_LABEL.get(section, section), status, count=n["fail"] + n["warn"],
                     tone=status if status in ("fail", "warn") else "neutral", active=active == section)
    g = nav_group(top, "Tools")
    nav_item(g, "SERP preview", ic="search", active=active == "SERP preview")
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


def dsection(parent, title, note_text=None, action=None, gap=12, status=None):
    s = vstack(parent, f"section/{title}", gap=gap)
    head = hstack(s, "section head", gap=10)
    if status:
        status_icon(head, status, 18)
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


# --- Tests: rows, groups, summary --------------------------------------------------------------

def section_tag(parent, section):
    """Where a test comes from, on pages that mix sections."""
    text(parent, section, 13, 500, "ink3", fill=False)
    if section in PAGE_QUALITY:
        chip(parent, "Page quality", "neutral", size=11)


def advice(parent, label, body):
    f = hstack(parent, "advice", gap=10, pad=[2, 0, 2, 12], stroke="marker", sides=(0, 0, 0, 3), cross="min")
    col = vstack(f, "text", gap=2)
    text(col, label, 13, 700, "ink")
    text(col, body, 13, 400, "ink2")
    return f


def actions(parent, t):
    row = hstack(parent, "actions", gap=8)
    for k, label in enumerate(t.actions):
        kind = "ghost" if label == "Skip" else ("primary" if t.status == "lock" and k == 0 else "secondary")
        button(row, label, kind, ic=ACTION_ICON.get(label), small=True)
    return row


def test_row(c, t, first, section=None, open_=None):
    """One test. Problems open by default: why it matters, what was found, how to fix it.
    Passed and information tests fit on one line."""
    open_ = t.status in ("fail", "warn", "lock") if open_ is None else open_
    r = row_frame(c, f"test/{t.title}", first, layout="vertical", gap=10,
                  pad=[14, 16, 14, 16] if open_ else [11, 16, 11, 16])
    top = hstack(r, "top", gap=10)
    status_icon(top, t.status, 18)
    if open_:
        text(top, t.title, 15, 700, "ink", fill=False)
        if t.measure:
            chip(top, t.measure, t.status if t.status in ("fail", "warn") else "neutral")
        spacer(top)
        if section:
            section_tag(top, section)
        icon(top, "chevron-down", 16, "ink3")
        inner = vstack(r, "details", gap=10, pad=[0, 0, 0, 28])
        if t.says:
            text(inner, t.says, 14, 400, "ink2")
        if t.found:
            box = vstack(inner, "found", pad=[10, 12, 10, 12], fill="sunken", radius=8)
            text(box, t.found, 13 if t.mono else 14, 400, "ink", family=MONO if t.mono else UI)
        if t.fix:
            advice(inner, ADVICE[t.status], t.fix)
        if t.actions:
            actions(inner, t)
        return r
    text(top, t.title, 14, 500, "ink", fill=False)
    if t.found:
        text(top, t.found, 13 if t.mono else 14, 400, "ink2", family=MONO if t.mono else UI, max_lines=1,
             align="right")
    else:
        spacer(top)
    if t.measure:
        text(top, t.measure, 13, 700, "ink", fill=False, tnum=True)
    if section:
        section_tag(top, section)
    icon(top, "chevron-right", 16, "ink3")
    return r


def audit_row(c, section, t, first):
    """A problem on the Audit page, closed: the test, its section, and one line of advice."""
    r = row_frame(c, f"problem/{t.title}", first, layout="vertical", gap=6, pad=[12, 16, 12, 16])
    top = hstack(r, "top", gap=10)
    status_icon(top, t.status, 18)
    text(top, t.title, 15, 700, "ink", fill=False)
    if t.measure:
        chip(top, t.measure, t.status if t.status in ("fail", "warn") else "neutral")
    spacer(top)
    section_tag(top, section)
    icon(top, "chevron-right", 16, "ink3")
    line = hstack(r, "advice", gap=8, pad=[0, 0, 0, 28])
    text(line, ADVICE[t.status], 13, 700, "ink", fill=False)
    text(line, t.fix or t.says, 13, 400, "ink2", max_lines=1)
    if t.status == "lock":
        button(line, t.actions[0], "primary", ic=ACTION_ICON.get(t.actions[0]), small=True)
    return r


def summary(tests, extra=None):
    """Chips for the page head: how many tests failed, can be improved, passed."""
    n = counts(tests)

    def draw(h):
        for status, _ in GROUPS:
            if n[status]:
                chip(h, f"{n[status]} {SUMMARY[status]}", status, ic=STATUS_ICON[status], size=13, weight=700)
        if extra:
            extra(h)
    return draw


def test_groups(parent, tests):
    for status, label in GROUPS:
        group = [t for t in tests if t.status == status]
        if not group:
            continue
        s = dsection(parent, label, plural(len(group), "test"), gap=10, status=status)
        c = card(s)
        for k, t in enumerate(group):
            test_row(c, t, k == 0)


def section_page(parent, name, section, w, lede, side=None, side_w=420, below=None, hero=None, action=None):
    """A section: its tests grouped by result, with the evidence beside or below them."""
    m = shell(parent, name, section, w)
    tests = TESTS[section]
    extra = (lambda h: chip(h, "Page quality, not ranking", "neutral", ic="info", size=13)) \
        if section in PAGE_QUALITY else None
    page_head(m, section, summary(tests, extra), lede, action)
    if hero:
        hero(m)
    if side:
        left, right = columns(m, side_w)
        test_groups(left, tests)
        side(right)
    else:
        test_groups(m, tests)
    if below:
        below(m)
    return m


# --- Overview and Audit ------------------------------------------------------------------------

def problem_link(c, section, t, first):
    r = row_frame(c, f"problem/{t.title}", first, pad=[13, 16, 13, 16])
    status_icon(r, t.status, 18)
    text(r, t.title, 15, 500, "ink", max_lines=1)
    section_tag(r, section)
    icon(r, "chevron-right", 16, "ink3")
    return r


def overview(parent, name, w=DASH_W):
    narrow = w < 1200
    m = shell(parent, name, "Overview", w)
    n = counts()
    page_head(m, "Overview", lede=f"{len(all_tests())} tests in {len(SECTIONS)} sections. {n['fail']} failed and "
                                  f"{n['warn']} can be improved. Fix first starts with what search engines see, "
                                  f"then what readers see.")
    tiles(m, [("Failed", str(n["fail"]), "fail", "Breaks a rule crawlers or readers rely on"),
              ("To improve", str(n["warn"]), "warn", "Works, but could be better"),
              ("Not checked", str(n["lock"]), "lock", "Needs access to another site"),
              ("Passed", str(n["pass"]), "pass", f"And {n['info']} for information")])
    left, right = (m, m) if narrow else columns(m, 400)  # narrow: "This page" goes under "Fix first"
    s = dsection(left, "Fix first", action=lambda h: button(h, f"See all {len(problems())} problems", "ghost",
                                                            ic="list-checks", small=True))
    c = card(s)
    for k, (section, t) in enumerate(fix_first(6)):
        problem_link(c, section, t, k == 0)
    s = dsection(right, "This page")
    c = card(s)
    facts = [("HTTP status", "200"), ("Indexable", "Yes"), ("Canonical", "Points to itself"), ("Language", "en"),
             ("Words", "1,284"), ("Links", "64"), ("Structured data", "Article, Breadcrumb")]
    for k, (label, value) in enumerate(facts):
        line_row(c, label, value, first=k == 0)

    s = dsection(m, "Sections", "Tests by result")
    count_w = 88 if narrow else 112
    cols = [("Section", "fill", None)] + [(label, count_w, "right") for st, label in GROUPS if st != "info"]

    def count_cell(status, value):
        def draw(box):
            if not value:
                text(box, "0", 14, 400, "ink3", align="right")
            elif status == "pass":
                text(box, str(value), 14, 500, "ink2", align="right", tnum=True)
            else:
                chip(box, str(value), status, ic=STATUS_ICON[status], size=12, weight=700)
        return draw

    def section_cell(section):
        def draw(box):
            status_icon(box, section_status(section), 16)
            text(box, section, 14, 500, "ink", max_lines=1)
        return draw

    rows, fills = [], {}
    for category, sections in CATEGORIES:
        fills[len(rows)] = "canvas"
        rows.append([lambda box, c_=category: text(box, c_, 12, 700, "ink3")] + [""] * (len(cols) - 1))
        for section in sections:
            sn = counts(TESTS[section])
            rows.append([section_cell(section)] + [count_cell(st, sn[st]) for st, _ in GROUPS if st != "info"])
    table(s, cols, rows, name="sections", fills=fills)
    note(s, "Page quality tests show how easy the page is to read. Google doesn't use them to rank pages.")
    return m


def filter_toggle(parent, status, label, n, on):
    b = hstack(parent, f"filter/{label}", gap=8, pad=[6, 12, 6, 10], radius=8, sw="hug",
               fill="surface" if on else None, stroke="line")
    checkbox(b, on)
    status_icon(b, status, 14)
    text(b, label, 13, 500, "ink" if on else "ink2", fill=False)
    text(b, str(n), 13, 700, "ink" if on else "ink2", fill=False, tnum=True)
    return b


def audit(parent, name, w=DASH_W):
    m = shell(parent, name, "Audit", w)
    tests = [t for _, t in all_tests()]
    n = counts(tests)
    page_head(m, "Audit", lede="Every problem SEOLens found on this page, failed first, with how to fix it. "
                               "Tests marked Page quality don't affect ranking: they show how easy the page is "
                               "to read.",
              action=lambda h: button(h, "Export the audit", "secondary", ic="download", small=True))
    bar = hstack(m, "filters", gap=8)
    for status, label in GROUPS:
        filter_toggle(bar, status, "Information" if status == "info" else label, n[status],
                      status in ("fail", "warn", "lock"))
    spacer(bar)
    search_box(bar, "Filter tests", 240)
    for status, label in GROUPS[:3]:
        items = [(s, t) for s, t in all_tests() if t.status == status]
        sec = dsection(m, label, plural(len(items), "test"), gap=10, status=status)
        c = card(sec)
        for k, (section, t) in enumerate(items):
            if status == "fail" and k == 0:
                test_row(c, t, True, section=section)  # the first one open, as when you click a row
            else:
                audit_row(c, section, t, k == 0)
    c = card(m, "hidden tests", pad=[14, 16, 14, 16])
    r = hstack(c, "row", gap=10)
    status_icon(r, "pass", 18)
    text(r, f"{n['pass']} passed tests and {n['info']} for information are hidden.", 14, 400, "ink2")
    button(r, "Show them", "secondary", small=True)
    return m


# --- Section pages: Crawling and indexing --------------------------------------------------------

def indexability(parent, name, w=DASH_W):
    def side(col):
        s = dsection(col, "Response headers")
        code(s, ["HTTP/2 200", "content-type: text/html; charset=utf-8", "cache-control: public, max-age=600",
                 "content-language: en", "last-modified: Fri, 20 Nov 2026 09:12 GMT"])
        note(s, "No X-Robots-Tag header.")
        s = dsection(col, "In the head")
        code(s, ['<html lang="en">', '<meta name="robots" content="index, follow">',
                 '<link rel="canonical" href="…/guides/cold-brew">'], marks={1: "pass", 2: "pass"})
        s = dsection(col, "robots.txt", "Lines that apply to Googlebot")
        code(s, ["User-agent: *", "Disallow: /cart/"], numbers=[1, 2])
    return section_page(parent, name, "Indexability", w,
                        "Whether search engines may crawl this page and add it to their index. Every test passed.",
                        side=side)


def raw_rendered(parent, name, w=DASH_W):
    def below(m):
        s = dsection(m, "The head, before and after JavaScript",
                     "Raw HTML fetched again without cookies, like a crawler",
                     action=lambda h: button(h, "View the full raw HTML", "secondary", ic="file-text", small=True))
        row = hstack(s, "panes", gap=16, cross="min")
        base = ['<head>', f'  <title>{TITLE}</title>', '  <link rel="canonical" href="…/guides/cold-brew">',
                '  <meta name="robots" content="index, follow">',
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
            frame(item, "swatch", layout=None, w=14, h=14, sw="fixed", sv="fixed", radius=3, fill=tone,
                  stroke="line")
            text(item, label, 12, 400, "ink3", fill=False)
    return section_page(parent, name, "Raw HTML vs rendered", w,
                        "Crawlers may read the HTML before JavaScript runs. These tests compare it with the page "
                        "after JavaScript.", below=below)


def hreflang(parent, name, w=DASH_W):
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

    def below(m):
        s = dsection(m, "Alternates", "5 tags in the head")
        table(s, [("Language", 100, None), ("URL", "fill", None), ("Status", 110, None), ("Links back", 110, None),
                  ("Result", 280, None)],
              [[lang_cell(lang), (lambda u: (lambda box: text(box, u, 14, 400, "ink2", max_lines=1)))(url), code_,
                back, verdict_cell(status, verdict)] for lang, url, code_, back, status, verdict in alts],
              fills={3: "failBg"})
    return section_page(parent, name, "hreflang", w,
                        "The language versions of this page, and whether each one loads and links back.",
                        below=below)


def ai_crawlers(parent, name, w=DASH_W):
    def bot_cell(bot):
        def draw(box):
            icon(box, "bot", 16, "ink2")
            text(box, bot, 14, 700, "ink", max_lines=1)
        return draw

    def side(col):
        s = dsection(col, "robots.txt", "200, 1.2 kB")
        code(s, ROBOTS, marks={3: "marker", 4: "marker", 9: "marker", 10: "marker", 12: "marker", 13: "marker"},
             numbers=list(range(1, len(ROBOTS) + 1)))
        note(s, "llms.txt is a community proposal (llmstxt.org), not a web standard.")

    def below(m):
        s = dsection(m, "AI crawlers in robots.txt")
        table(s, [("Crawler", "fill", None), ("Owner", 140, None), ("Access", 120, None), ("Why", 300, None)],
              [[bot_cell(bot), owner,
                (lambda b: (lambda box: chip(box, "Blocked" if b else "Allowed", "neutral",
                                             ic="lock" if b else "check")))(blocked),
                (lambda r: (lambda box: text(box, r, 12, 400, "ink2", family=MONO if r.startswith("Line") else UI,
                                             max_lines=1)))(rule)]
               for bot, owner, blocked, rule in BOTS])
    return section_page(parent, name, "AI crawlers and llms.txt", w,
                        "Who may crawl this site for AI, according to robots.txt. Blocking them or not is your "
                        "choice, so these tests only inform.", side=side, side_w=380, below=below)


# --- Section pages: Content --------------------------------------------------------------------

def widths_card(parent):
    c = card(parent, pad=16, gap=16)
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
    return c


def title_description(parent, name, w=DASH_W):
    def side(col):
        s = dsection(col, "Width in search results", "Desktop")
        widths_card(s)
        s = dsection(col, "Lengths")
        c = card(s)
        line_row(c, "Title", f"{len(TITLE)} characters", first=True)
        line_row(c, "Meta description", f"{len(DESCRIPTION)} characters")
        note(col, "Search engines cut by width in pixels, not by characters.")
    return section_page(parent, name, "Title and description", w,
                        "The title fits. The meta description runs past the width desktop results give it.",
                        side=side)


def headings(parent, name, w=DASH_W):
    def side(col):
        s = dsection(col, "Outline", "8 headings")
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
    return section_page(parent, name, "Headings", w, "One H1 and a clear outline, except for one skipped level.",
                        side=side)


def structured_data(parent, name, w=DASH_W):
    def block_head(c, title, where):
        head = row_frame(c, "block head", True, fill="sunken", pad=[12, 16, 12, 16])
        icon(head, "braces", 16, "ink2")
        text(head, title, 15, 700, "ink")
        chip(head, where, "neutral")

    def side(col):
        s = dsection(col, "Blocks on this page", "JSON-LD")
        c = card(s)
        block_head(c, "Article", "Added by JavaScript")
        fields = [("pass", "headline", PAGE_TITLE), ("pass", "image", "3 images"),
                  ("pass", "datePublished", "2026-10-04"), ("warn", "dateModified", "Recommended, missing"),
                  ("pass", "author", "Person, Sam Rivera")]
        for status, key, value in fields:
            r = row_frame(c, f"field/{key}", False, pad=[10, 16, 10, 16], fill="warnBg" if status == "warn" else None)
            status_icon(r, status, 16)
            key_box = frame(r, "key", layout="horizontal", w=150, sw="fixed", sv="hug")
            text(key_box, key, 13, 400, "ink", family=MONO)
            text(r, value, 14, 500 if status == "warn" else 400, "warn" if status == "warn" else "ink", max_lines=1)
        c = card(s)
        block_head(c, "BreadcrumbList", "In the raw HTML")
        r = row_frame(c, "field/itemListElement", False, pad=[10, 16, 10, 16])
        status_icon(r, "pass", 16)
        text(r, "Home › Guides › Cold brew", 14, 400, "ink")
        note(s, "Checked against Google's rich result rules. Google's Rich Results Test has the final word.")
    return section_page(parent, name, "Structured data", w,
                        "2 JSON-LD blocks, Article and BreadcrumbList. Article can show as a rich result; it misses "
                        "one recommended field.", side=side, side_w=480)


TABLE_LINKS = [  # anchor, url, count, type, rels, status
    ("Grind size chart", "/guides/grind-size", 1, "Internal", [], "301"),
    ("this burr grinder", "amzn.example/dp/B0C7", 1, "External", ["sponsored", "nofollow"], "lock"),
    ("cold brew ratio calculator", "/tools/ratio", 1, "Internal", [], "200"),
    ("Specialty Coffee Association", "sca.example/brewing", 1, "External", [], "lock"),
    ("nicebeans.example", "nicebeans.example", 1, "External", ["ugc", "nofollow"], "lock"),
    ("Buy the 1 L jar", "shop.example/jar", 1, "External", ["sponsored"], "lock"),
    ("Guides", "/guides", 3, "Internal", [], "200"),
    ("Home", "/", 2, "Internal", [], "200"),
]


def links(parent, name, w=DASH_W):
    def side(col):
        s = dsection(col, "Counts")
        c = card(s)
        for k, (label, value) in enumerate((("Links", "64"), ("Unique URLs", "58"), ("Internal", "47"),
                                            ("External", "17"), ("With nofollow, sponsored or ugc", "9"))):
            line_row(c, label, value, first=k == 0)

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
                text(box, "Not checked", 13, 400, "ink3")
            else:
                chip(box, f"HTTP {status}", "pass" if status == "200" else "warn", size=12, weight=700)
        return draw

    def below(m):
        s = dsection(m, "Every link on the page", gap=12)
        bar = hstack(s, "toolbar", gap=12)
        segmented(bar, ["All 64", "Internal 47", "External 17", "With rel 9"], "All 64", full=False)
        search_box(bar, "Filter by URL or anchor text")
        spacer(bar)
        button(bar, "Highlight on page", "primary", ic="highlighter", small=True)
        button(bar, "Export CSV", "secondary", ic="download", small=True)
        rows = [[(lambda a: (lambda box: text(box, a, 14, 500, "ink", max_lines=1)))(anchor), url_cell(url, count),
                 kind, rel_cell(rels), status_cell(status)] for anchor, url, count, kind, rels, status in TABLE_LINKS]

        def foot(f):
            text(f, f"Showing {len(TABLE_LINKS)} of 58 unique links", 13, 400, "ink3")
            button(f, "Previous", "ghost", ic="chevron-left", small=True, opacity=0.45)
            button(f, "Next", "secondary", small=True)

        table(s, [("Anchor text", "fill", None), ("URL", "fill", None), ("Type", 100, None), ("rel", 200, None),
                  ("Status", 150, None)], rows, fills={0: "warnBg"}, foot=foot)
        note(s, "Same-site links are checked right away. Other sites need your permission.")
    return section_page(parent, name, "Links", w, "64 links, 58 unique. One internal link redirects, and external "
                                                  "links wait for your permission.", side=side, below=below)


# --- Section pages: Performance and page quality ----------------------------------------------

def web_vitals(parent, name, w=DASH_W):
    def hero(m):
        row = hstack(m, "metrics", gap=16, cross="min")
        metric_card(row, "LCP", "Largest Contentful Paint", "2.1", "s", "pass", "Good", [2.5, 1.5, 2], 35,
                    ["Good up to 2.5 s", "Poor over 4 s"], "Largest element: the hero image, img.hero.")
        metric_card(row, "CLS", "Cumulative Layout Shift", "0.18", "", "warn", "Needs work", [0.1, 0.15, 0.15], 45,
                    ["Good up to 0.1", "Poor over 0.25"], "Biggest shift: div.newsletter-banner, 96 px.")
        metric_card(row, "INP", "Interaction to Next Paint", "240", "ms", "warn", "Needs work", [200, 300, 300], 30,
                    ["Good up to 200 ms", "Poor over 500 ms"], "Slowest: a click on “Add to my list”.",
                    live="6 interactions so far. Keep using the page to refine it.")

    def side(col):
        s = dsection(col, "Page weight")
        c = card(s)
        for k, (label, value) in enumerate((("Transferred", "1.9 MB"), ("Requests", "46"), ("JavaScript", "612 kB"),
                                            ("Images", "1.1 MB"))):
            line_row(c, label, value, first=k == 0)
        banner(col, "neutral", "puzzle", "Data from real Chrome users (CrUX) needs a Google API key. "
                                         "It could come later as an opt-in plugin.", title="Field data")

    return section_page(parent, name, "Core Web Vitals", w,
                        "Measured on this visit, on your device and connection. Your visitors' numbers will differ. "
                        "INP updates while you use the page in its own tab.", hero=hero, side=side, side_w=400)


def readability(parent, name, w=DASH_W):
    def side(col):
        s = dsection(col, "Reading ease")
        c = card(s, pad=18, gap=12)
        top = hstack(c, "score", gap=10, cross="baseline")
        text(top, "64", 40, 700, "ink", fill=False, tnum=True)
        text(top, "Flesch reading ease", 14, 500, "ink2")
        chip(top, "Plain English", "pass")
        scale_bar(c, [50, 10, 40], 64, ["0, very hard", "100, very easy"], tones=("fail", "warn", "pass"))
        c = card(s)
        for k, (label, value) in enumerate((("Words", "1,284"), ("Sentences", "76"), ("Average sentence", "17 words"),
                                            ("Language", "English"))):
            line_row(c, label, value, first=k == 0)
    return section_page(parent, name, "Readability", w,
                        "How easy the text is to read. Google doesn't use readability to rank pages; it is here "
                        "because a page people can read is a better page.", side=side)


def contrast_pair(c, fg, bg, needs, count, first, large=False):
    r = row_frame(c, f"pair/{fg} on {bg}", first, pad=[12, 16, 12, 16])
    sample = frame(r, "sample", layout="horizontal", w=56, h=40, sw="fixed", sv="fixed", radius=6, fill=bg,
                   stroke="line", main="center", cross="center")
    text(sample, "Aa", 18 if large else 15, 700, fg, fill=False)
    col = vstack(r, "text", gap=2)
    text(col, f"{r1(fg, bg)}, needs {needs}:1", 14, 700, "ink")
    text(col, f"{fg} on {bg}", 12, 400, "ink2", family=MONO)
    text(r, count + (", large" if large else ""), 13, 400, "ink3", fill=False)
    status_icon(r, "fail", 18)


def text_contrast(parent, name, w=DASH_W):
    def side(col):
        s = dsection(col, "Failing colour pairs", "WCAG 2.2 AA")
        c = card(s)
        pairs = [("#9AA3AD", "#FFFFFF", 4.5, "12 elements", False), ("#7C8794", "#F4F4F4", 4.5, "5 elements", False),
                 ("#FFFFFF", "#F2A33A", 3, "2 elements", True)]
        for k, (fg, bg, needs, count, large) in enumerate(pairs):
            contrast_pair(c, fg, bg, needs, count, k == 0, large)
        note(s, "4.5:1 for body text, 3:1 for large text (24 px, or 19 px bold).")
    return section_page(parent, name, "Text contrast", w,
                        "Whether text stands out enough from its background. Google doesn't use contrast to rank "
                        "pages; people with low vision, or a phone in the sun, need it.", side=side, side_w=440)


# --- Tools -------------------------------------------------------------------------------------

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
    page_head(m, "SERP preview", lede="How the result may look, drawn at real size. Try other titles and "
                                      "descriptions before you change the page.")
    left, right = columns(m, 420)
    cut = DESCRIPTION[:-len("in the fridge.")].rstrip() + " …"
    s = dsection(left, "Desktop", "600 px wide, like a results page", action=lambda h: icon(h, "monitor", 18, "ink3"))
    c = card(s, pad=24)
    serp_result(c, 600, 20, cut, "desktop result")
    s = dsection(left, "Mobile", "360 px wide", action=lambda h: icon(h, "smartphone", 18, "ink3"))
    c = card(s, pad=24)
    serp_result(c, 360, 18, DESCRIPTION[:118].rstrip() + " …", "mobile result")

    s = dsection(right, "Widths")
    widths_card(s)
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

    s = dsection(right, "Site access", "Asked only when a test needs it")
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


def markdown_preview():
    """The first lines of the Markdown export, written from the same tests as the screens."""
    n = counts()
    lines = ["# SEOLens audit", f"https://{URL}", f"2 Dec 2026, 14:32, {len(all_tests())} tests", ""]
    for status, label in GROUPS[:3]:
        items = [(s, t) for s, t in all_tests() if t.status == status]
        lines.append(f"## {label} ({len(items)})")
        for s, t in items[:3] if status == "warn" else items:
            lines.append(f"- {s}: {t.title}")
            if status == "fail":
                lines.append(f"  - How to fix: {t.fix}")
        if status == "warn":
            lines.append(f"- … {len(items) - 3} more")
        lines.append("")
    lines += [f"## Passed ({n['pass']})", "…"]
    return lines


def export(parent, name, w=DASH_W):
    m = shell(parent, name, "Export", w)
    page_head(m, "Export", lede="Save the audit for a ticket, a spreadsheet or a script. Exports stay on your "
                                "device.")
    row = hstack(m, "columns", gap=24, cross="min")
    left_box = vstack(row, "options", gap=28, w=420, sw="fixed")
    right = vstack(row, "preview column", gap=28)
    s = dsection(left_box, "Format")
    c = card(s)
    for k, (fmt, sub) in enumerate((("Markdown", "For notes, tickets and pull requests"),
                                    ("CSV", "One row per test, for spreadsheets"), ("JSON", "Everything, for scripts"))):
        on = k == 0
        r = row_frame(c, f"format/{fmt}", k == 0, cross="min", fill="markerSoft" if on else None, pad=[13, 16, 13, 16])
        radio(r, on)
        col = vstack(r, "text", gap=2)
        text(col, fmt, 14, 700 if on else 500, "ink")
        text(col, sub, 13, 400, "ink3")
    s = dsection(left_box, "Include")
    c = card(s)
    for k, (label, on) in enumerate((("Passed tests too", False), ("How to fix and tips", True),
                                     ("Page URL and time", True), ("Code excerpts", False))):
        r = row_frame(c, f"include/{label}", k == 0, pad=[11, 16, 11, 16])
        checkbox(r, on)
        text(r, label, 14, 400, "ink")
    s = dsection(right, "Preview", action=lambda h: (button(h, "Download .md", "secondary", ic="download", small=True),
                                                     button(h, "Copy Markdown", "primary", ic="copy", small=True)))
    code(s, markdown_preview())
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

    n = counts()
    row = hstack(p, "counts", gap=8, pad=[14, 16, 0, 16], cross="min")
    for status, label in (("fail", "Failed"), ("warn", "To improve"), ("pass", "Passed")):
        c = card(row, f"count/{label}", pad=[10, 12, 10, 12], gap=2)
        v = hstack(c, "value", gap=6)
        status_icon(v, status, 16)
        text(v, str(n[status]), 22, 700, "ink", tnum=True)
        text(c, label, 12, 500, "ink2")

    s = vstack(p, "fix first", gap=8, pad=[16, 16, 0, 16])
    head = hstack(s, "head", gap=8)
    text(head, "Fix first", 13, 700, "ink2")
    text(head, f"{len(problems())} problems in all", 12, 400, "ink3", fill=False)
    c = card(s)
    for k, (section, t) in enumerate(fix_first(3)):
        r = row_frame(c, "problem", k == 0, cross="min", pad=[11, 12, 11, 12])
        status_icon(r, t.status, 16)
        col = vstack(r, "text", gap=2)
        text(col, t.title, 14, 500, "ink")
        text(col, section, 12, 400, "ink3")

    acts = vstack(p, "actions", gap=8, pad=[16, 16, 0, 16])
    button(acts, "Open full report", "primary", ic="external-link", full=True)
    row = hstack(acts, "quick actions", gap=8)
    button(row, "Highlight links", "secondary", ic="highlighter", small=True, full=True)
    button(row, "Export", "secondary", ic="download", small=True, full=True)
    f = hstack(p, "footer", gap=8, pad=[16, 16, 16, 16], cross="min")
    icon(f, "shield-check", 14, "ink3")
    text(f, "Everything ran in this browser. Nothing was sent.", 12, 400, "ink3")
    return p


SECTION_PAGES = {"Indexability": indexability, "Raw HTML vs rendered": raw_rendered, "hreflang": hreflang,
                 "AI crawlers and llms.txt": ai_crawlers, "Title and description": title_description,
                 "Headings": headings, "Structured data": structured_data, "Links": links,
                 "Core Web Vitals": web_vitals, "Readability": readability, "Text contrast": text_contrast}
assert list(SECTION_PAGES) == SECTIONS, "one page per section, in sidebar order"

PAGES = ([("Overview", overview), ("Audit", audit)] + list(SECTION_PAGES.items())
         + [("SERP preview", serp), ("Settings", settings), ("Export", export)])
