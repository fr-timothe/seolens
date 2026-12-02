"""SEOLens interface components, built from the primitives in fc.py."""

from __future__ import annotations

from fc import MONO, REL, SITE, UI, add, frame, icon, logo, paint, ref, spacer, text, vector

STATUS_ICON = {"pass": "circle-check", "warn": "triangle-alert", "fail": "octagon-x",
               "info": "info", "lock": "lock"}
STATUS_COLOUR = {"pass": "pass", "warn": "warn", "fail": "fail", "info": "info", "lock": "ink2"}
TONES = {"pass": ("pass", "passBg"), "warn": ("warn", "warnBg"), "fail": ("fail", "failBg"),
         "info": ("info", "infoBg"), "neutral": ("ink2", "sunken"), "marker": ("markerInk", "marker"),
         "lock": ("ink2", "sunken")}
CODE_MARKS = {"marker": "markerSoft", "fail": "failBg", "pass": "passBg", "warn": "warnBg"}

PANEL_MIN_HEIGHT = 760


def hstack(parent, name="row", gap=8, pad=0, cross="center", **kw):
    return frame(parent, name, layout="horizontal", gap=gap, pad=pad, cross=cross, **kw)


def vstack(parent, name="column", gap=0, pad=0, **kw):
    return frame(parent, name, layout="vertical", gap=gap, pad=pad, **kw)


def status_icon(parent, status, size=16):
    return icon(parent, STATUS_ICON[status], size, STATUS_COLOUR[status])


def chip(parent, label, tone="neutral", ic=None, size=12, dot=False, weight=500):
    fg, bg = TONES[tone]
    c = frame(parent, f"chip/{label}", layout="horizontal", gap=4,
              pad=[2, 8, 2, 6 if (ic or dot) else 8], fill=bg, radius=999, sw="hug", sv="hug",
              cross="center")
    if dot:
        frame(c, "live dot", layout=None, w=7, h=7, sw="fixed", sv="fixed", fill=fg, radius=4)
    if ic:
        icon(c, ic, 12, fg)
    text(c, label, size, weight, fg, fill=False)
    return c


def rel_chip(parent, rel):
    c = frame(parent, f"rel/{rel}", layout="horizontal", pad=[1, 7, 1, 7], radius=4, sw="hug", sv="hug",
              fill=None if rel == "follow" else REL[rel], stroke=REL[rel] if rel == "follow" else None,
              sweight=1.5, cross="center")
    text(c, rel, 11, 700, "markerInk" if rel != "follow" else "ink2", fill=False)
    return c


def button(parent, label, kind="secondary", ic=None, small=False, full=False, opacity=None):
    pad = [6, 12, 6, 12] if small else [9, 16, 9, 16]
    fill = {"primary": "marker", "secondary": "surface", "ghost": None}[kind]
    colour = {"primary": "markerInk", "secondary": "ink", "ghost": "ink2"}[kind]
    b = frame(parent, f"button/{label}", layout="horizontal", gap=6, pad=pad, fill=fill, radius=8,
              stroke="line" if kind == "secondary" else None, sw="fill" if full else "hug", sv="hug",
              cross="center", main="center", extra={"opacity": opacity} if opacity else None)
    if ic:
        icon(b, ic, 14 if small else 16, colour)
    text(b, label, 13 if small else 14, 700 if kind == "primary" else 500, colour, fill=False)
    return b


def icon_button(parent, name, colour="ink2", opacity=None, active=False):
    b = frame(parent, f"icon-button/{name}", layout="horizontal", w=32, h=32, sw="fixed", sv="fixed",
              radius=8, main="center", cross="center", fill="markerSoft" if active else None,
              extra={"opacity": opacity} if opacity else None)
    icon(b, name, 18, colour)
    return b


def toggle(parent, on):
    t = frame(parent, "toggle " + ("on" if on else "off"), layout=None, w=36, h=20, sw="fixed", sv="fixed",
              fill="marker" if on else "line", radius=10)
    frame(t, "knob", layout=None, w=16, h=16, x=18 if on else 2, y=2, sw="fixed", sv="fixed",
          fill="markerInk" if on else "ink3", radius=8)
    return t


def radio(parent, on, opacity=None):
    r = frame(parent, "radio " + ("on" if on else "off"), layout="horizontal", w=18, h=18, sw="fixed",
              sv="fixed", radius=9, stroke="ink" if on else "ink3", sweight=1.5, main="center",
              cross="center", extra={"opacity": opacity} if opacity else None)
    if on:
        frame(r, "dot", layout=None, w=8, h=8, sw="fixed", sv="fixed", fill="ink", radius=4)
    return r


def checkbox(parent, on):
    c = frame(parent, "checkbox " + ("on" if on else "off"), layout="horizontal", w=18, h=18, sw="fixed",
              sv="fixed", radius=4, fill="ink" if on else "surface", stroke=None if on else "ink3",
              sweight=1.5, main="center", cross="center")
    if on:
        icon(c, "check", 14, "canvas")
    return c


def keys(parent, combo):
    row = hstack(parent, "shortcut", gap=4, sw="hug")
    for k in combo:
        kc = frame(row, f"key/{k}", layout="horizontal", pad=[2, 7, 3, 7], fill="surface", radius=5,
                   stroke="line", sides=(1, 1, 2, 1), sw="hug", sv="hug", cross="center")
        text(kc, k, 12, 700, "ink", fill=False)
    return row


def segmented(parent, options, selected, full=True):
    s = frame(parent, "segmented", layout="horizontal", gap=2, pad=3, fill="sunken", radius=9,
              sw="fill" if full else "hug", sv="hug")
    for o in options:
        on = o == selected
        item = frame(s, f"segment/{o}", layout="horizontal", pad=[6, 12, 6, 12], radius=6,
                     fill="surface" if on else None, stroke="line" if on else None,
                     sw="fill" if full else "hug", sv="hug", main="center", cross="center")
        text(item, o, 13, 700 if on else 500, "ink" if on else "ink2", fill=False)
    return s


def meter(parent, value, total=100, colour="marker", track="line", h=6, over=0):
    """A bar whose fill scales with its parent: grid tracks in fr units."""
    tracks = [f"{max(value, 0.01)}fr", f"{max(total - value, 0.01)}fr"]
    if over:
        tracks = [f"{total}fr", f"{over}fr"]
    m = frame(parent, "meter", layout="grid", h=h, sw="fill", sv="fixed", fill=track, radius=h / 2, clip=True,
              extra={"columnTracks": tracks, "rowTracks": ["1fr"], "gap": 0})
    frame(m, "value", layout=None, sw="fill", sv="fill", fill=colour,
          extra={"gridColumn": 0, "gridRow": 0})
    if over:
        frame(m, "over", layout=None, sw="fill", sv="fill", fill="fail", extra={"gridColumn": 1, "gridRow": 0})
    return m


def scale_bar(parent, zones, pos, labels=None, tones=("pass", "warn", "fail")):
    """Good / needs improvement / poor zones with a caret at pos (0-100)."""
    box = vstack(parent, "scale", gap=3)
    ptr = frame(box, "pointer", layout="grid", sv="hug",
                extra={"columnTracks": [f"{max(pos, 0.01)}fr", "auto", f"{max(100 - pos, 0.01)}fr"],
                       "rowTracks": ["auto"], "gap": 0})
    caret = frame(ptr, "caret", layout=None, w=10, h=6, sw="fixed", sv="fixed",
                  extra={"gridColumn": 1, "gridRow": 0})
    vector(caret, "M0 0 L10 0 L5 6 Z", "caret", "ink")
    z = frame(box, "zones", layout="grid", h=6, sw="fill", sv="fixed",
              extra={"columnTracks": [f"{v}fr" for v in zones], "rowTracks": ["1fr"], "gap": 2})
    for k, colour in enumerate(tones[:len(zones)]):
        frame(z, "zone", layout=None, sw="fill", sv="fill", fill=colour, radius=3,
              extra={"gridColumn": k, "gridRow": 0})
    if labels:
        lab = hstack(box, "labels", gap=8)
        for k, l in enumerate(labels):
            text(lab, l, 11, 400, "ink3", fill=k == 0, align="right" if k else None)
    return box


def code(parent, lines, marks=None, numbers=None):
    c = vstack(parent, "code", gap=0, pad=[8, 4, 8, 4], fill="sunken", radius=8, clip=True)
    for k, line in enumerate(lines):
        tone = (marks or {}).get(k)
        row = hstack(c, "line", gap=8, pad=[1, 8, 1, 8], fill=CODE_MARKS.get(tone), radius=4)
        if numbers:
            text(row, str(numbers[k]), 12, 400, "ink3", family=MONO, fill=False, tnum=True)
        text(row, line or " ", 12, 400, "ink", family=MONO, max_lines=1)
    return c


def card(parent, name="card", pad=0, gap=0, fill="surface", stroke="line", sweight=1):
    return vstack(parent, name, gap=gap, pad=pad, fill=fill, radius=12, stroke=stroke, sweight=sweight,
                  clip=True)


def row_frame(parent, name, first, layout="horizontal", gap=10, pad=None, cross="center", fill=None):
    pad = pad if pad is not None else [12, 12, 12, 12]
    return frame(parent, name, layout=layout, gap=gap, pad=pad, cross=cross if layout == "horizontal" else None,
                 fill=fill, stroke=None if first else "line", sides=None if first else (1, 0, 0, 0))


def panel(parent, name, w=360, h=None):
    return vstack(parent, name, gap=0, fill="canvas", w=w, h=h, sw="fixed", sv="fixed" if h else "hug",
                  clip=True, extra=None if h else {"minHeight": PANEL_MIN_HEIGHT})


def main_header(p, idle=False):
    h = hstack(p, "header", gap=4, pad=[10, 8, 10, 14], stroke="line", sides=(0, 0, 1, 0))
    logo(h, 22)
    frame(h, "gap", layout=None, w=4, h=1, sw="fixed", sv="fixed")
    text(h, "seolens", 17, 800, "ink", fill=False, extra={"letterSpacing": -0.2})
    spacer(h)
    op = 0.4 if idle else None
    icon_button(h, "rotate-cw", opacity=op)
    icon_button(h, "download", opacity=op)
    icon_button(h, "settings")
    return h


def detail_header(p, title, badge=None):
    h = hstack(p, "header", gap=6, pad=[10, 14, 10, 6], stroke="line", sides=(0, 0, 1, 0))
    icon_button(h, "chevron-left", "ink")
    text(h, title, 16, 700, "ink", max_lines=1)
    if badge:
        badge(h)
    return h


def score_badge(status, value):
    return lambda h: chip(h, value, status, ic=STATUS_ICON[status], weight=700)


def lede(p, value):
    box = vstack(p, "lede", pad=[16, 16, 0, 16])
    text(box, value, 14, 400, "ink2")
    return box


def section(p, title, note=None, action=None, pad=None):
    s = vstack(p, f"section/{title}", gap=8, pad=pad or [20, 16, 0, 16])
    head = hstack(s, "section head", gap=8)
    text(head, title, 13, 700, "ink2")
    if action:
        action(head)
    if note:
        text(s, note, 12, 400, "ink3")
    return s


def banner(parent, tone, ic, body, title=None):
    fg, bg = TONES[tone]
    b = hstack(parent, "banner", gap=10, pad=12, fill=bg, radius=10, cross="min")
    icon(b, ic, 18, fg)
    col = vstack(b, "text", gap=2)
    if title:
        text(col, title, 14, 700, "ink")
    text(col, body, 13, 400, "ink")
    return b


def note(parent, value, ic="info"):
    r = hstack(parent, "note", gap=8, cross="min")
    icon(r, ic, 14, "ink3")
    text(r, value, 12, 400, "ink3")
    return r


def footer(p, value="Everything ran in this browser. Nothing was sent.", ic="shield-check"):
    f = hstack(p, "footer", gap=8, pad=[22, 16, 24, 16], cross="min")
    icon(f, ic, 14, "ink3")
    text(f, value, 12, 400, "ink3")
    return f


def kv_row(c, label, value=None, status=None, meta=None, hint=None, first=False, mono=False,
           max_lines=None, hint_tone=None, fill=None):
    r = row_frame(c, f"row/{label}", first, layout="vertical", gap=4, fill=fill)
    top = hstack(r, "top", gap=8)
    if status:
        status_icon(top, status, 16)
    text(top, label, 13, 500, "ink2")
    if meta:
        text(top, meta, 12, 400, "ink3", fill=False)
    if value:
        text(r, value, 13 if mono else 14, 400, "ink", family=MONO if mono else UI, max_lines=max_lines)
    if hint:
        text(r, hint, 12, 500, STATUS_COLOUR.get(hint_tone or status, "ink3") if (hint_tone or status) else "ink3")
    return r


def line_row(c, label, value, first=False, status=None, value_tone="ink"):
    """One line: optional status, label on the left, value on the right."""
    r = row_frame(c, f"row/{label}", first, pad=[11, 12, 11, 12])
    if status:
        status_icon(r, status, 16)
    text(r, label, 14, 400, "ink")
    text(r, value, 14, 700, value_tone, fill=False, tnum=True)
    return r


def field(parent, label, value, meta, focused=False, meta_tone="ink3"):
    f = vstack(parent, f"field/{label}", gap=6)
    top = hstack(f, "label row", gap=8)
    text(top, label, 13, 500, "ink2")
    text(top, meta, 12, 500, meta_tone, fill=False)
    box = vstack(f, "input", pad=[9, 12, 9, 12], fill="surface", radius=8,
                 stroke="ink" if focused else "line", sweight=2 if focused else 1)
    text(box, value, 14, 400, "ink")
    return f


def link_mark(parent, label, rel=None, tags=(), selected=False, size=17):
    """A link on the sample page, as SEOLens highlights it."""
    colour = REL.get(rel or "follow")
    is_follow = rel in (None, "follow")
    wrap = hstack(parent, "link mark", gap=4, sw="hug")
    m = frame(wrap, f"mark/{label}", layout="horizontal", pad=[0, 3, 0, 3], radius=3, sw="hug", sv="hug",
              fill=None if is_follow else colour,
              stroke="#1A2550" if selected else (colour if is_follow else None),
              sweight=2 if selected else 1.5)
    text(m, label, size, 400, "#2A3FA0", family=SITE, fill=False,
         extra={"textDecoration": "underline"})
    for tag in tags:
        t = frame(wrap, f"tag/{tag}", layout="horizontal", pad=[1, 5, 1, 5], radius=3, fill="#1A2550",
                  sw="hug", sv="hug")
        text(t, tag, 10, 700, "#FFFFFF", family=UI, fill=False)
    return wrap


def site_text(parent, value, size=17, weight=400, colour="#3A3330", fill=False, lh=None):
    return text(parent, value, size, weight, colour, family=SITE, fill=fill, line_height=lh or round(size * 1.6))


__all__ = [n for n in dir() if not n.startswith("_")] + ["add", "ref", "paint", "logo", "icon", "frame",
                                                          "text", "spacer", "vector", "UI", "MONO"]
