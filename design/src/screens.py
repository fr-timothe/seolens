"""The SEOLens side panel screens, with sample data for a fictional page.

The sample site uses the reserved `.example` domain. Every function draws one
screen into `parent` and returns its alias; `w` sets the panel width so the same
screen can be shown at several sizes.
"""

from __future__ import annotations

from fc import MONO, SITE, UI, frame, icon, logo, spacer, text, vector
from ui import (STATUS_ICON, banner, button, card, checkbox, chip, code, detail_header, field, hstack,
                keys, kv_row, lede, line_row, link_mark, main_header, meter, note, panel, radio, rel_chip,
                row_frame, scale_bar, score_badge, section, segmented, site_text, status_icon, toggle,
                vstack, footer, icon_button)

HOST = "www.brewlab.example"
URL = f"{HOST}/guides/cold-brew"
TITLE = "Cold brew at home: the 12-hour method | Brewlab"
DESCRIPTION = ("Learn how to make smooth cold brew coffee at home with our 12-hour method: the right grind, "
               "the best ratio, filtering tips and how long it keeps in the fridge.")

FIX_FIRST = [
    ("fail", "The meta description is added by JavaScript", "Raw HTML vs rendered"),
    ("fail", "The es-MX alternate returns 404", "hreflang"),
    ("warn", "The description is cut at about 920 px", "SERP preview"),
]

CATEGORIES = [  # status, name, score (None: no score), note
    ("warn", "Meta and headings", 72, "2 to check"),
    ("fail", "Raw HTML vs rendered", 58, "1 to fix"),
    ("warn", "Core Web Vitals", 74, "CLS 0.18"),
    ("warn", "JSON-LD", 80, "1 to check"),
    ("fail", "hreflang", 50, "1 to fix"),
    ("warn", "SERP preview", 70, "1 to check"),
    ("pass", "Links", 92, "64 links"),
    ("info", "AI crawlers and llms.txt", None, "3 blocked"),
]


def chars(s: str) -> str:
    return f"{len(s)} characters"


# --- Summary and idle -------------------------------------------------------------------

def category_row(c, status, name, score, note_text, first, right=None):
    r = row_frame(c, f"category/{name}", first, pad=[12, 10, 12, 12])
    status_icon(r, status, 16)
    col = vstack(r, "text", gap=7)
    top = hstack(col, "top", gap=8)
    text(top, name, 14, 500, "ink", max_lines=1)
    text(top, note_text, 12, 400, "ink3", fill=False)
    if score is not None:
        meter(col, score)
    value = right if right is not None else (str(score) if score is not None else None)
    if value:
        text(r, value, 15, 700, "ink", fill=False, tnum=True)
    icon(r, "chevron-right", 16, "ink3")
    return r


def summary(parent, name, w=360):
    p = panel(parent, name, w)
    main_header(p)
    page = vstack(p, "page", gap=3, pad=[14, 16, 0, 16])
    text(page, "Cold brew at home: the 12-hour method", 16, 700, "ink", max_lines=2)
    text(page, URL, 12, 400, "ink3", max_lines=1)
    meta = hstack(page, "analysed", gap=6, pad=[4, 0, 0, 0])
    icon(meta, "clock", 14, "ink3")
    text(meta, "Analysed at 14:32 in 0.4 s", 12, 400, "ink3")

    s = section(p, "Fix first", action=lambda h: text(h, "8 findings", 12, 400, "ink3", fill=False))
    c = card(s)
    for k, (status, label, family) in enumerate(FIX_FIRST):
        r = row_frame(c, "finding", k == 0, cross="min")
        status_icon(r, status, 16)
        col = vstack(r, "text", gap=2)
        text(col, label, 14, 500, "ink")
        text(col, family, 12, 400, "ink3")
        icon(r, "chevron-right", 16, "ink3")

    s = section(p, "Search signals", action=lambda h: text(h, "Score out of 100", 12, 400, "ink3", fill=False))
    c = card(s)
    for k, (status, label, score, note_text) in enumerate(CATEGORIES):
        category_row(c, status, label, score, note_text, k == 0, right="Info" if score is None else None)

    s = section(p, "Page quality",
                note="Google doesn't use these to rank pages. They show how easy the page is to read.")
    c = card(s)
    category_row(c, "pass", "Readability", None, "Plain English", True, right="64")
    category_row(c, "warn", "Text contrast", None, "3 colour pairs fail", False, right="")

    s = section(p, "Third-party metrics")
    box = hstack(s, "providers", gap=10, pad=12, radius=12, stroke="line", cross="min",
                 extra={"dashes": [4, 4]})
    icon(box, "puzzle", 18, "ink3")
    text(box, "Off. Plugins for Semrush, Ahrefs or Moz may come later, with your own API key.", 13, 400, "ink3")
    footer(p)
    return p


def idle(parent, name, w=360):
    p = panel(parent, name, w)
    main_header(p, idle=True)
    body = vstack(p, "empty state", gap=14, pad=[64, 28, 28, 28], cross="center")
    logo(body, 56, "logo large")
    text(body, "This tab hasn't been analysed", 18, 700, "ink", align="center")
    text(body, "SEOLens reads a page only when you ask it to.", 14, 400, "ink2", align="center")
    keys(body, ["Alt", "Shift", "S"])
    text(body, "or click the SEOLens icon in the toolbar", 13, 400, "ink3", align="center")

    s = section(p, "Analyse from this panel", pad=[28, 16, 0, 16])
    c = card(s, pad=14, gap=10)
    text(c, f"Allow SEOLens on {HOST} and the button below analyses it, no shortcut needed. "
            "Your browser asks you first.", 13, 400, "ink2")
    button(c, f"Allow on {HOST}", "secondary", ic="lock", small=True)
    footer(p, "No script runs on your pages until you call SEOLens.")
    return p


# --- Check families ---------------------------------------------------------------------

def meta_headings(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "Meta and headings", score_badge("warn", "72"))
    lede(p, "Title and indexing rules look sound. The description runs long and one heading level is skipped.")

    s = section(p, "Meta tags")
    c = card(s)
    kv_row(c, "Title", TITLE, "pass", f"{len(TITLE)} chars, 412 px", first=True)
    kv_row(c, "Meta description", DESCRIPTION, "warn", f"{len(DESCRIPTION)} chars, 1,012 px",
           hint="Cut at about 920 px in desktop results.")
    kv_row(c, "Canonical", f"https://{URL}", "pass", hint="Points to this page.", hint_tone="info")
    kv_row(c, "Robots meta", "index, follow", "pass")
    kv_row(c, "X-Robots-Tag", "Not set", "pass", "Response header")
    kv_row(c, "Language", "en", "pass", "<html lang>")

    s = section(p, "Headings", action=lambda h: button(h, "Show on page", "ghost", ic="eye", small=True))
    c = card(s)
    outline = [(1, "Cold brew at home: the 12-hour method"), (2, "What you need"), (3, "Coffee"),
               (3, "Water"), (2, "The 12-hour method"), (4, "Straining"), (2, "How long it keeps"),
               (2, "Questions")]
    for k, (level, label) in enumerate(outline):
        skipped = level == 4
        r = row_frame(c, f"h{level}", k == 0, gap=8, pad=[8, 12, 8, 12 + (level - 1) * 14],
                      fill="warnBg" if skipped else None)
        chip(r, f"H{level}", "warn" if skipped else "neutral", size=11, weight=700)
        text(r, label, 13, 400, "ink", max_lines=1)
        if skipped:
            text(r, "Skips H3", 12, 700, "warn", fill=False)
    footer(p)
    return p


def raw_rendered(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "Raw HTML vs rendered", score_badge("fail", "58"))
    lede(p, "Crawlers may read the HTML before JavaScript runs. Two things appear only after it runs.")

    s = section(p, "Compared")
    c = card(s)
    head = row_frame(c, "columns", True, pad=[8, 12, 8, 12], fill="sunken")
    text(head, "", 12)
    for col in ("Raw HTML", "Rendered"):
        box = frame(head, col, layout="horizontal", w=78, sw="fixed", sv="hug")
        text(box, col, 12, 700, "ink3", align="right")
    rows = [("pass", "Title", "Same", "Same"), ("fail", "Meta description", "Missing", "159 chars"),
            ("pass", "Canonical", "Same", "Same"), ("pass", "Robots meta", "Same", "Same"),
            ("pass", "H1", "Same", "Same"), ("warn", "Words", "412", "1,284"),
            ("warn", "Internal links", "12", "47"), ("warn", "JSON-LD blocks", "1", "2")]
    for status, label, raw, rendered in rows:
        r = row_frame(c, f"row/{label}", False, pad=[10, 12, 10, 12])
        status_icon(r, status, 16)
        text(r, label, 14, 400, "ink")
        for value, tone in ((raw, "fail" if raw == "Missing" else "ink2"), (rendered, "ink")):
            box = frame(r, "value", layout="horizontal", w=78, sw="fixed", sv="hug")
            text(box, value, 14, 700 if value not in ("Same",) else 400, tone, align="right", tnum=True)

    s = section(p, "Added by JavaScript")
    code(s, ['<meta name="description"', '  content="Learn how to make smooth', '  cold brew coffee at home…">',
             '<script type="application/ld+json">', '  {"@type": "Article", …}', '</script>'],
         marks={0: "fail", 1: "fail", 2: "fail", 3: "marker", 4: "marker", 5: "marker"})
    text(s, "Crawlers that don't run JavaScript won't see these.", 13, 400, "ink2")
    row = hstack(s, "actions", gap=8, pad=[4, 0, 0, 0])
    button(row, "View raw HTML", "secondary", ic="file-text", small=True)
    note(s, f"Raw HTML fetched again from {HOST}, without cookies, like a crawler.")
    footer(p)
    return p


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


def web_vitals(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "Core Web Vitals", lambda h: chip(h, "Live", "pass", dot=True, weight=700))
    lede(p, "Measured on this visit, on your device and connection. Your visitors' numbers will differ.")
    s = section(p, "This visit")
    metric_card(s, "LCP", "Largest Contentful Paint", "2.1", "s", "pass", "Good", [2.5, 1.5, 2], 35,
                ["Good up to 2.5 s", "Poor over 4 s"], "Largest element: the hero image, img.hero.")
    metric_card(s, "CLS", "Cumulative Layout Shift", "0.18", "", "warn", "Needs work", [0.1, 0.15, 0.15], 45,
                ["Good up to 0.1", "Poor over 0.25"], "Biggest shift: div.newsletter-banner pushed the text down 96 px.")
    metric_card(s, "INP", "Interaction to Next Paint", "240", "ms", "warn", "Needs work", [200, 300, 300], 30,
                ["Good up to 200 ms", "Poor over 500 ms"], "Slowest: a click on “Add to my list”.",
                live="6 interactions so far. Keep using the page to refine it.")
    s = section(p, "Other timings")
    c = card(s)
    line_row(c, "Time to first byte", "380 ms", first=True)
    line_row(c, "First Contentful Paint", "1.2 s")
    s = section(p, "Field data")
    banner(s, "neutral", "puzzle", "Data from real Chrome users (CrUX) needs a Google API key. "
                                   "It could come later as an opt-in plugin.")
    footer(p)
    return p


ROBOTS = ["User-agent: *", "Disallow: /cart/", "", "User-agent: GPTBot", "Disallow: /", "",
          "User-agent: ClaudeBot", "Allow: /", "", "User-agent: Google-Extended", "Disallow: /", "",
          "User-agent: CCBot", "Disallow: /"]

BOTS = [("GPTBot", "OpenAI", True, "Line 5: Disallow: /"),
        ("OAI-SearchBot", "OpenAI", False, "No group of its own, follows *"),
        ("ClaudeBot", "Anthropic", False, "Line 8: Allow: /"),
        ("Google-Extended", "Google", True, "Line 11: Disallow: /"),
        ("PerplexityBot", "Perplexity", False, "No group of its own, follows *"),
        ("CCBot", "Common Crawl", True, "Line 14: Disallow: /")]


def ai_crawlers(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "AI crawlers and llms.txt", lambda h: chip(h, "Info", "info", ic="info", weight=700))
    lede(p, "Who may crawl this site for AI, according to robots.txt. Blocking or allowing them is "
            "your choice, so there is no score.")
    s = section(p, "robots.txt", note=f"{HOST}/robots.txt, 200, 1.2 kB")
    c = card(s)
    for k, (bot, owner, blocked, rule) in enumerate(BOTS):
        r = row_frame(c, f"bot/{bot}", k == 0, layout="vertical", gap=4)
        top = hstack(r, "top", gap=8)
        icon(top, "bot", 16, "ink2")
        text(top, bot, 14, 700, "ink", fill=False)
        text(top, owner, 12, 400, "ink3")
        chip(top, "Blocked" if blocked else "Allowed", "neutral", ic="lock" if blocked else "check")
        rule_row = hstack(r, "rule", pad=[0, 0, 0, 24])
        text(rule_row, rule, 12, 400, "ink2", family=MONO if rule.startswith("Line") else UI)
    code(s, ROBOTS, marks={3: "marker", 4: "marker", 9: "marker", 10: "marker", 12: "marker", 13: "marker"},
         numbers=list(range(1, len(ROBOTS) + 1)))

    s = section(p, "llms.txt")
    c = card(s)
    line_row(c, "/llms.txt", "Found, 2.4 kB", first=True, status="pass")
    line_row(c, "Title (H1)", "Brewlab", status="pass")
    line_row(c, "Summary (blockquote)", "Present", status="pass")
    line_row(c, "Links", "14 in 3 sections", status="pass")
    line_row(c, "/llms-full.txt", "Not found", status="info", value_tone="ink2")
    note(s, "llms.txt is a community proposal (llmstxt.org), not a web standard.")
    footer(p)
    return p


def json_ld(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "JSON-LD", score_badge("warn", "80"))
    lede(p, "2 blocks found. Article can show as a rich result; one recommended field is missing.")

    s = section(p, "Article")
    c = card(s)
    head = row_frame(c, "block head", True, fill="sunken")
    icon(head, "braces", 16, "ink2")
    text(head, "Article", 14, 700, "ink")
    chip(head, "Added by JavaScript", "neutral", size=11)
    fields = [("pass", "headline", "Cold brew at home: the 12-hour method"), ("pass", "image", "3 images"),
              ("pass", "datePublished", "2026-10-04"), ("warn", "dateModified", "Recommended, missing"),
              ("pass", "author", "Person, Sam Rivera")]
    for status, key, value in fields:
        r = row_frame(c, f"field/{key}", False, pad=[9, 12, 9, 12], fill="warnBg" if status == "warn" else None)
        status_icon(r, status, 14)
        text(r, key, 12, 400, "ink", family=MONO, fill=False)
        text(r, value, 12, 400, "warn" if status == "warn" else "ink3", max_lines=1, align="right")

    s = section(p, "BreadcrumbList")
    c = card(s)
    head = row_frame(c, "block head", True, fill="sunken")
    icon(head, "braces", 16, "ink2")
    text(head, "BreadcrumbList", 14, 700, "ink")
    chip(head, "Valid", "pass", ic="circle-check", size=11)
    r = row_frame(c, "field/itemListElement", False, pad=[9, 12, 9, 12])
    status_icon(r, "pass", 14)
    text(r, "itemListElement", 12, 400, "ink", family=MONO, fill=False)
    text(r, "Home, Guides, Cold brew", 12, 400, "ink3", max_lines=1, align="right")

    s = section(p, "Suggested fix")
    code(s, ['{', '  "@type": "Article",', '  "headline": "Cold brew at home…",', '  "datePublished": "2026-10-04",',
             '  "dateModified": "2026-11-20",', '  "author": {"@type": "Person", …}', '}'], marks={4: "marker"})
    row = hstack(s, "actions", gap=8)
    button(row, "Copy JSON-LD", "secondary", ic="copy", small=True)
    note(s, "Checked here against Google's rich result rules. Google's Rich Results Test has the final word.")
    footer(p)
    return p


def hreflang(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "hreflang", score_badge("fail", "50"))
    lede(p, "5 alternates declared. One returns 404 and one needs your permission to be checked.")
    s = section(p, "Alternates")
    c = card(s)
    alts = [("en", URL, "pass", "This page, refers to itself"),
            ("fr", f"{HOST}/fr/guides/cold-brew", "pass", "Links back"),
            ("de", "de.brewlab.example/anleitungen/cold-brew", "lock", "Not checked: needs access to de.brewlab.example"),
            ("es-MX", f"{HOST}/mx/guias/cold-brew", "fail", "Returns 404"),
            ("x-default", URL, "pass", "Same page as en")]
    for k, (lang, url, status, verdict) in enumerate(alts):
        r = row_frame(c, f"alternate/{lang}", k == 0, layout="vertical", gap=5,
                      fill="failBg" if status == "fail" else None)
        top = hstack(r, "top", gap=8)
        chip(top, lang, "neutral", weight=700)
        text(top, url, 13, 400, "ink2", max_lines=1)
        v = hstack(r, "verdict", gap=6)
        status_icon(v, status, 14)
        text(v, verdict, 12, 500, {"pass": "pass", "fail": "fail", "lock": "ink2"}[status])

    s = section(p, "Permission needed")
    c = card(s, pad=14, gap=10, stroke="ink", sweight=1.5)
    head = hstack(c, "title", gap=8)
    icon(head, "lock", 18, "ink")
    text(head, "Check de.brewlab.example too?", 15, 700, "ink")
    text(c, "To see whether de.brewlab.example links back to this page, SEOLens needs to read that site. "
            "Your browser asks you first. You can remove this access in Settings.", 13, 400, "ink2")
    row = hstack(c, "actions", gap=8)
    button(row, "Allow de.brewlab.example", "primary", small=True)
    button(row, "Skip", "ghost", small=True)

    s = section(p, "Tags on this page")
    code(s, ['<link rel="alternate" hreflang="en" …>', '<link rel="alternate" hreflang="fr" …>',
             '<link rel="alternate" hreflang="de" …>', '<link rel="alternate" hreflang="es-MX" …>',
             '<link rel="alternate" hreflang="x-default" …>'], marks={3: "fail"})
    footer(p)
    return p


def serp(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "SERP preview", score_badge("warn", "70"))
    box = vstack(p, "device", pad=[16, 16, 0, 16])
    segmented(box, ["Desktop", "Mobile"], "Desktop")

    s = section(p, "How it may look")
    c = card(s, pad=16, gap=6)
    site = hstack(c, "site", gap=10)
    fav = frame(site, "favicon", layout="horizontal", w=26, h=26, sw="fixed", sv="fixed", radius=13,
                fill="sunken", main="center", cross="center")
    text(fav, "B", 13, 800, "ink", family=SITE, fill=False)
    col = vstack(site, "names", gap=0)
    text(col, "Brewlab", 13, 500, "ink")
    text(col, "https://www.brewlab.example › guides › cold-brew", 12, 400, "ink3", max_lines=1)
    text(c, TITLE, 18, 400, "info")
    cut = DESCRIPTION[:-len("in the fridge.")].rstrip() + " …"  # the 14 characters past 920 px
    text(c, cut, 13, 400, "ink2")
    text(s, "Lines wrap to fit the panel. Widths below are measured at desktop size.", 12, 400, "ink3")

    s = section(p, "Widths")
    c = card(s, pad=14, gap=14)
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

    s = section(p, "Try another version")
    new_title = "Cold brew at home: 12 hours, 3 steps | Brewlab"
    new_desc = "Smooth cold brew at home with our 12-hour method: grind, ratio, filtering and how long it keeps."
    field(s, "Title", new_title, f"{len(new_title)} chars, 398 px", focused=True, meta_tone="pass")
    field(s, "Description", new_desc, f"{len(new_desc)} chars, 610 px", meta_tone="pass")
    row = hstack(s, "actions", gap=8)
    button(row, "Copy both", "secondary", ic="copy", small=True)
    button(row, "Reset", "ghost", small=True)
    note(s, "A preview only. Search engines may rewrite titles and descriptions.")
    footer(p)
    return p


LINKS = [("this burr grinder", "amzn.example/dp/B0C7", ["sponsored", "nofollow"], True),
         ("cold brew ratio calculator", "/tools/ratio", [], False),
         ("Specialty Coffee Association", "sca.example/brewing", [], False),
         ("nicebeans.example", "nicebeans.example", ["ugc", "nofollow"], False),
         ("Buy the 1 L jar", "shop.example/jar", ["sponsored"], False),
         ("Brewlab newsletter", "/newsletter", [], False)]


def links(parent, name, w=360, h=None):
    p = panel(parent, name, w, h)
    detail_header(p, "Links", score_badge("pass", "92"))
    lede(p, "64 links. 9 of them carry nofollow, sponsored or ugc.")
    s = section(p, "On the page")
    c = card(s)
    r = row_frame(c, "highlight", True)
    icon(r, "highlighter", 18, "ink")
    col = vstack(r, "text", gap=1)
    text(col, "Highlight links on the page", 14, 500, "ink")
    text(col, "Press Esc on the page to stop.", 12, 400, "ink3")
    toggle(r, True)
    legend = row_frame(c, "legend", False, gap=12, pad=[10, 12, 12, 12])
    legend_frame = frame(legend, "legend items", layout="horizontal", gap=12, sw="fill", sv="hug", wrap=True,
                         extra={"crossGap": 8})
    for rel, count in (("follow", 55), ("nofollow", 6), ("sponsored", 2), ("ugc", 3)):
        item = hstack(legend_frame, f"legend/{rel}", gap=6, sw="hug")
        rel_chip(item, rel)
        text(item, str(count), 13, 700, "ink", fill=False, tnum=True)

    s = section(p, "Links", action=lambda hh: text(hh, "47 internal, 17 external", 12, 400, "ink3", fill=False))
    segmented(s, ["All", "Internal", "External", "With rel"], "All")
    c = card(s)
    for k, (anchor, url, rels, selected) in enumerate(LINKS):
        r = row_frame(c, f"link/{anchor}", k == 0, cross="min", fill="markerSoft" if selected else None)
        icon(r, "external-link" if not url.startswith("/") else "link", 16, "ink3")
        col = vstack(r, "text", gap=3)
        text(col, anchor, 14, 500, "ink", max_lines=1)
        text(col, url, 12, 400, "ink3", max_lines=1)
        if rels:
            chips = hstack(col, "rels", gap=4, pad=[2, 0, 0, 0])
            for rel in rels:
                rel_chip(chips, rel)
        if selected:
            icon_button(r, "eye", "ink", active=False)
    row = hstack(s, "actions", gap=8)
    button(row, "Check status codes", "secondary", small=True)
    note(s, "Same-site links are checked right away. Other sites need your permission.")
    footer(p)
    return p


def contrast_row(c, fg, bg, ratio, needs, count, first, large=False):
    r = row_frame(c, f"pair/{fg} on {bg}", first)
    sample = frame(r, "sample", layout="horizontal", w=44, h=36, sw="fixed", sv="fixed", radius=6, fill=bg,
                   stroke="line", main="center", cross="center")
    text(sample, "Aa", 18 if large else 15, 700, fg, fill=False)
    col = vstack(r, "text", gap=2)
    text(col, f"{ratio:.1f}:1, needs {needs}:1", 14, 700, "ink")
    text(col, f"{fg} on {bg}", 12, 400, "ink2", family=MONO)
    text(col, count + (", large text" if large else ""), 12, 400, "ink3")
    status_icon(r, "fail", 16)


def _lum(h: str) -> float:
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def ratio(a: str, b: str) -> float:
    hi, lo = sorted((_lum(a), _lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def quality(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "Page quality")
    box = vstack(p, "notice", pad=[16, 16, 0, 16])
    banner(box, "info", "info", "Google doesn't use readability or contrast to rank pages. "
                                "They show how easy this page is to read and use.", title="Quality, not ranking")
    s = section(p, "Readability")
    c = card(s, pad=14, gap=10)
    top = hstack(c, "score", gap=8, cross="baseline")
    text(top, "64", 32, 700, "ink", fill=False, tnum=True)
    text(top, "Flesch reading ease", 13, 500, "ink2")
    chip(top, "Plain English", "pass")
    scale_bar(c, [50, 10, 40], 64, ["0, very hard", "100, very easy"], tones=("fail", "warn", "pass"))
    c2 = card(s)
    line_row(c2, "Average sentence", "17 words", first=True)
    r = line_row(c2, "Sentences over 25 words", "6", status="warn")
    line_row(c2, "Language", "English")
    s = section(p, "Text contrast", note="WCAG 2.2 level AA: 4.5:1 for body text, 3:1 for large text.")
    c = card(s)
    pairs = [("#9AA3AD", "#FFFFFF", 4.5, "12 elements", False), ("#FFFFFF", "#F2A33A", 3, "2 elements", True),
             ("#7C8794", "#F4F4F4", 4.5, "5 elements", False)]
    for k, (fg, bg, needs, count, large) in enumerate(pairs):
        contrast_row(c, fg, bg, ratio(fg, bg), needs, count, k == 0, large)
    r = row_frame(c, "passing", False)
    status_icon(r, "pass", 16)
    text(r, "41 other colour pairs pass", 14, 400, "ink")
    row = hstack(s, "actions", gap=8)
    button(row, "Show failures on page", "secondary", ic="eye", small=True)
    footer(p)
    return p


# --- Settings and export ----------------------------------------------------------------

def setting_row(c, title, sub, first, control=None):
    r = row_frame(c, f"setting/{title}", first, cross="min")
    col = vstack(r, "text", gap=2)
    text(col, title, 14, 500, "ink")
    if sub:
        text(col, sub, 12, 400, "ink3")
    if control:
        control(r)
    return r


def settings(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "Settings")
    s = section(p, "Calling SEOLens")
    c = card(s)
    r = row_frame(c, "setting/shortcut", True, layout="vertical", gap=8)
    top = hstack(r, "top", gap=8)
    text(top, "Keyboard shortcut", 14, 500, "ink")
    keys(top, ["Alt", "Shift", "S"])
    button(r, "Change in Chrome's shortcut settings", "secondary", ic="keyboard", small=True)
    text(r, "In Firefox you can change it right here.", 12, 400, "ink3")
    setting_row(c, "Right-click menu", "Inspect this page, a link or the selected text", False,
                lambda rr: toggle(rr, True))
    setting_row(c, "Toolbar icon", "Opens the panel and analyses the page", False)

    s = section(p, "Search results")
    c = card(s)
    setting_row(c, "Annotate search results", "Adds title width and description length under each result. "
                                              "Off by default.", True, lambda rr: toggle(rr, False))
    for k, (label, sub) in enumerate((("When I call SEOLens on a results page", "No extra permission"),
                                      ("Automatically on results pages", "Needs access to the search sites you pick"))):
        r = row_frame(c, f"mode/{label}", False, cross="min", pad=[10, 12, 10, 12])
        radio(r, k == 0, opacity=0.45)
        col = vstack(r, "text", gap=2, extra={"opacity": 0.45})
        text(col, label, 14, 400, "ink")
        text(col, sub, 12, 400, "ink3")

    s = section(p, "Site access", note="SEOLens asks for a site only when a check needs it.")
    c = card(s)
    access = [("This tab, when you call SEOLens", "Ends when you leave the page", None),
              ("de.brewlab.example", "Allowed 2 Dec, to check hreflang", "Remove"),
              (HOST, "Allowed so the panel can analyse it", "Remove")]
    for k, (site, sub, action) in enumerate(access):
        r = row_frame(c, f"access/{site}", k == 0, cross="center")
        icon(r, "globe" if action else "shield-check", 16, "ink2")
        col = vstack(r, "text", gap=2)
        text(col, site, 14, 500, "ink", max_lines=1)
        text(col, sub, 12, 400, "ink3")
        if action:
            button(r, action, "ghost", small=True)
        else:
            chip(r, "Always", "neutral")

    s = section(p, "Data")
    c = card(s, pad=14, gap=10)
    text(c, "Results stay in memory for each tab and are deleted when the tab closes. "
            "robots.txt and llms.txt are kept for 15 minutes.", 13, 400, "ink2")
    button(c, "Clear now", "secondary", ic="trash", small=True)

    s = section(p, "Appearance")
    segmented(s, ["System", "Light", "Dark"], "System")

    s = section(p, "Third-party metrics")
    c = card(s)
    r = row_frame(c, "providers", True, cross="min")
    icon(r, "puzzle", 18, "ink3")
    col = vstack(r, "text", gap=2)
    text(col, "No plugin installed", 14, 500, "ink2")
    text(col, "Semrush, Ahrefs or Moz may come later, each with your own API key and its own permission.",
         12, 400, "ink3")
    footer(p, "SEOLens 0.1.0. Open source, no account, no telemetry.", ic="info")
    return p


def export(parent, name, w=360):
    p = panel(parent, name, w)
    detail_header(p, "Export")
    s = section(p, "Format")
    c = card(s)
    formats = [("Markdown", "For notes, tickets and pull requests"), ("CSV", "One row per check, for spreadsheets"),
               ("JSON", "Everything, for scripts")]
    for k, (fmt, sub) in enumerate(formats):
        on = k == 0
        r = row_frame(c, f"format/{fmt}", k == 0, cross="min", fill="markerSoft" if on else None)
        radio(r, on)
        col = vstack(r, "text", gap=2)
        text(col, fmt, 14, 700 if on else 500, "ink")
        text(col, sub, 12, 400, "ink3")

    s = section(p, "Include")
    c = card(s)
    for k, (label, on) in enumerate((("Every check", True), ("Findings only", False), ("Page URL and time", True),
                                     ("Code excerpts", False))):
        r = row_frame(c, f"include/{label}", k == 0, pad=[10, 12, 10, 12])
        checkbox(r, on)
        text(r, label, 14, 400, "ink")

    s = section(p, "Preview")
    code(s, ["# SEOLens report", f"{URL}", "2 Dec 2026, 14:32", "", "## Fix first",
             "- [fail] Meta description added by JavaScript", "- [fail] es-MX alternate returns 404",
             "- [warn] Description cut at about 920 px", "", "## Scores", "| Check | Score |", "|---|---|",
             "| Meta and headings | 72 |", "| Raw HTML vs rendered | 58 |", "…"])
    row = hstack(s, "actions", gap=8, pad=[4, 0, 0, 0])
    button(row, "Copy Markdown", "primary", ic="copy", small=True)
    button(row, "Download .md", "secondary", ic="download", small=True)
    footer(p, "Exports stay on your device.")
    return p


SCREENS = [("Summary", summary), ("Idle tab", idle), ("Meta and headings", meta_headings),
           ("Raw HTML vs rendered", raw_rendered), ("Core Web Vitals", web_vitals),
           ("AI crawlers and llms.txt", ai_crawlers), ("JSON-LD", json_ld), ("hreflang", hreflang),
           ("SERP preview", serp), ("Links", links), ("Page quality", quality), ("Settings", settings),
           ("Export", export)]
