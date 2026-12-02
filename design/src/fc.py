"""Low-level FigCraft script builder: steps, aliases, theme variables, icons.

Every helper appends one or more `figcraft-cli run` steps and returns the alias
of the layer it made, so callers can nest layers with `parent=<alias>`.
"""

from __future__ import annotations

import math
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ICONS = HERE / "icons"

UI = "Atkinson Hyperlegible Next"
MONO = "Atkinson Hyperlegible Mono"
SITE = "Literata"  # the sample website only, never SEOLens itself

# Theme colours: name -> (light, dark). Bound as variables of the "Theme" collection.
THEME: dict[str, tuple[str, str]] = {
    "canvas": ("#F5F6FA", "#111936"),
    "surface": ("#FFFFFF", "#19224A"),
    "sunken": ("#ECEEF5", "#0C1230"),
    "ink": ("#1A2550", "#EDF0FA"),
    "ink2": ("#44507A", "#BAC2DE"),
    "ink3": ("#5F6A90", "#939DC2"),
    "line": ("#DCE0EB", "#2B3663"),
    "marker": ("#FFE14D", "#FFE14D"),
    "markerSoft": ("#FFF4B8", "#38331A"),
    "markerInk": ("#1A2550", "#1A2550"),
    "pass": ("#17734A", "#5ED69A"),
    "passBg": ("#E3F4EA", "#173B37"),
    "warn": ("#8F5400", "#F4B64A"),
    "warnBg": ("#FDF0D9", "#3E321C"),
    "fail": ("#B8322A", "#FF8A7E"),
    "failBg": ("#FCEAE7", "#432232"),
    "info": ("#2F4FB0", "#93A9FF"),
    "infoBg": ("#EAEEFB", "#233063"),
    "chromeBg": ("#DFE3EC", "#0A0F24"),
    "chromeBar": ("#FFFFFF", "#1A2147"),
    "chromeText": ("#2A3352", "#D5DAEC"),
}

# Highlighter colours drawn on the page for link types (page layer, not themed).
REL = {
    "nofollow": "#FF9ACB",
    "sponsored": "#FFB862",
    "ugc": "#8EE6AE",
    "follow": "#4C6FFF",
}

LINE_HEIGHT = {10: 13, 11: 15, 12: 16, 13: 18, 14: 20, 15: 21, 16: 22, 17: 26, 18: 24,
               20: 26, 24: 30, 28: 34, 32: 38, 36: 42, 40: 46, 48: 54, 64: 70}

steps: list[dict] = []
_count = 0


def new(prefix: str = "n") -> str:
    global _count
    _count += 1
    return f"{prefix}{_count}"


def add(command: str, params: dict, alias: str | None = None) -> str | None:
    step = {"command": command, "params": params}
    if alias:
        step["as"] = alias
    steps.append(step)
    return alias


def ref(alias: str) -> dict:
    return {"$ref": alias}


def paint(colour: str | None, key: str = "fill") -> dict:
    """A theme variable by name, a literal hex colour, or no paint."""
    if colour is None:
        return {key + "s": []}
    if colour.startswith("#"):
        return {key + "s": [colour]}
    return {key: {"$var": colour}}


def theme_variables() -> None:
    add("variable.createCollection", {"name": "Theme", "modes": ["Light", "Dark"]})
    for name, (light, dark) in THEME.items():
        add("variable.create", {"collection": "Theme", "name": name, "type": "color",
                                "values": {"Light": light, "Dark": dark}})


def set_mode(alias: str, mode: str) -> None:
    add("variable.setMode", {"ids": [ref(alias)], "collection": "Theme", "mode": mode})


def frame(parent: str | None, name: str, *, layout: str | None = "vertical", gap: float = 0,
          pad=0, fill: str | None = None, w: float | None = None, h: float | None = None,
          sw: str = "fill", sv: str = "hug", main: str | None = None, cross: str | None = None,
          radius=None, stroke: str | None = None, sweight: float = 1, sides=None,
          clip: bool = False, wrap: bool = False, x: float | None = None, y: float | None = None,
          extra: dict | None = None) -> str:
    props: dict = {"clip": clip, **paint(fill)}
    if layout:
        props.update({"layout": layout, "gap": gap, "padding": pad})
    props["sizingH"] = sw
    props["sizingV"] = sv
    if main:
        props["mainAlign"] = main
    if cross:
        props["crossAlign"] = cross
    if radius is not None:
        props["cornerRadius"] = radius
        props["cornerSmoothing"] = 0
    if stroke:
        props.update(paint(stroke, "stroke"))
        props["strokeAlign"] = "inside"
        if sides:
            top, right, bottom, left = sides
            props.update({"strokeTopWeight": top, "strokeRightWeight": right,
                          "strokeBottomWeight": bottom, "strokeLeftWeight": left})
        else:
            props["strokeWeight"] = sweight
    if wrap:
        props["wrap"] = True
    if extra:
        props.update(extra)
    params: dict = {"name": name, "props": props}
    if parent:
        params["parent"] = ref(parent)
    if w is not None:
        params["width"] = w
    if h is not None:
        params["height"] = h
    if x is not None:
        params["x"] = x
        params["y"] = y or 0
    alias = new("f")
    add("frame.create", params, alias)
    return alias


def text(parent: str, value: str, size: int = 14, weight: int = 400, colour: str = "ink", *,
         family: str = UI, fill: bool = True, max_lines: int | None = None,
         align: str | None = None, name: str | None = None, tnum: bool = False,
         line_height: float | None = None, extra: dict | None = None) -> str:
    props: dict = {"fontFamily": family, "fontWeight": weight, "fontSize": size,
                   "lineHeight": line_height or LINE_HEIGHT.get(size, round(size * 1.35)),
                   **paint(colour)}
    if fill:
        props["sizingH"] = "fill"
        props["textAutoResize"] = "height"
    else:
        props["textAutoResize"] = "widthAndHeight"
    if max_lines:
        props["maxLines"] = max_lines
    if align:
        props["textAlign"] = align
    if tnum:
        props["features"] = {"tnum": True}
    if extra:
        props.update(extra)
    params = {"parent": ref(parent), "text": value or " ", "props": props}
    if name:
        params["name"] = name
    alias = new("t")
    add("text.create", params, alias)
    return alias


def spacer(parent: str) -> str:
    return frame(parent, "spacer", layout=None, h=1, sw="fill", sv="fixed")


# --- SVG paths -----------------------------------------------------------------

_NUM = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
_ARGS = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4, "T": 2, "A": 7, "Z": 0}


def _fmt(v: float) -> str:
    s = f"{v:.3f}".rstrip("0").rstrip(".")
    return s if s not in ("-0", "") else "0"


def _arc_to_cubics(x1: float, y1: float, rx: float, ry: float, rot: float, large: bool,
                   sweep: bool, x2: float, y2: float) -> list[tuple[float, ...]]:
    """An SVG elliptical arc as cubic Bezier segments of at most 90 degrees each."""
    if (x1, y1) == (x2, y2):
        return []
    rx, ry = abs(rx), abs(ry)
    if rx == 0 or ry == 0:
        return [(x1, y1, x2, y2, x2, y2)]
    phi = math.radians(rot)
    cp, sp = math.cos(phi), math.sin(phi)
    hx, hy = (x1 - x2) / 2, (y1 - y2) / 2
    x1p, y1p = cp * hx + sp * hy, -sp * hx + cp * hy
    lam = x1p ** 2 / rx ** 2 + y1p ** 2 / ry ** 2
    if lam > 1:
        rx, ry = rx * math.sqrt(lam), ry * math.sqrt(lam)
    num = rx ** 2 * ry ** 2 - rx ** 2 * y1p ** 2 - ry ** 2 * x1p ** 2
    den = rx ** 2 * y1p ** 2 + ry ** 2 * x1p ** 2
    coef = math.sqrt(max(0.0, num / den)) if den else 0.0
    if large == sweep:
        coef = -coef
    cxp, cyp = coef * rx * y1p / ry, -coef * ry * x1p / rx
    cx = cp * cxp - sp * cyp + (x1 + x2) / 2
    cy = sp * cxp + cp * cyp + (y1 + y2) / 2

    def angle(ux: float, uy: float, vx: float, vy: float) -> float:
        return math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)

    ux, uy = (x1p - cxp) / rx, (y1p - cyp) / ry
    vx, vy = (-x1p - cxp) / rx, (-y1p - cyp) / ry
    start, delta = angle(1, 0, ux, uy), angle(ux, uy, vx, vy)
    if not sweep and delta > 0:
        delta -= 2 * math.pi
    elif sweep and delta < 0:
        delta += 2 * math.pi
    count = max(1, math.ceil(abs(delta) / (math.pi / 2) - 1e-9))
    step = delta / count
    t = 4 / 3 * math.tan(step / 4)

    def point(ex: float, ey: float) -> tuple[float, float]:
        return cx + rx * ex * cp - ry * ey * sp, cy + rx * ex * sp + ry * ey * cp

    out = []
    for k in range(count):
        a1, a2 = start + k * step, start + (k + 1) * step
        c1 = point(math.cos(a1) - t * math.sin(a1), math.sin(a1) + t * math.cos(a1))
        c2 = point(math.cos(a2) + t * math.sin(a2), math.sin(a2) - t * math.cos(a2))
        end = (x2, y2) if k == count - 1 else point(math.cos(a2), math.sin(a2))
        out.append((*c1, *c2, *end))
    return out


def scale_path(d: str, s: float, dx: float = 0, dy: float = 0) -> str:
    """Scale SVG path data by s, shift it by (dx, dy), and rewrite it with M, L, C and Z only.

    FigCraft 0.19 draws arcs wrongly or not at all, so arcs, quadratics and the
    shorthand commands all become absolute cubic Beziers. Arc flags are read one
    character each, so compact forms like `a5 5 0 018 0` parse.
    """
    out: list[str] = []
    i, n, cmd = 0, len(d), None
    x = y = sx = sy = 0.0          # current point and subpath start, source units
    last_c = last_q = None         # reflected control points for S and T

    def skip() -> None:
        nonlocal i
        while i < n and d[i] in " ,\t\r\n":
            i += 1

    def num() -> float:
        nonlocal i
        skip()
        m = _NUM.match(d, i)
        if not m:
            raise ValueError(f"bad path near {d[i:i + 12]!r}")
        i = m.end()
        return float(m.group())

    def flag() -> bool:
        nonlocal i
        skip()
        c = d[i]
        i += 1
        return c == "1"

    def emit(letter: str, *pts: float) -> None:
        out.append(letter + " ".join(_fmt(v * s + (dx if k % 2 == 0 else dy)) for k, v in enumerate(pts)))

    while True:
        skip()
        if i >= n:
            break
        if d[i].isalpha():
            cmd = d[i]
            i += 1
            if cmd in "Zz":
                out.append("Z")
                x, y = sx, sy
                last_c = last_q = None
                continue
        elif cmd is None:
            raise ValueError("path data must start with a command")
        up, rel = cmd.upper(), cmd.islower()
        ox, oy = (x, y) if rel else (0.0, 0.0)
        c_now = q_now = None
        if up == "M":
            x, y = num() + ox, num() + oy
            sx, sy = x, y
            emit("M", x, y)
            cmd = "l" if rel else "L"   # extra pairs after a moveto are linetos
        elif up in "LHV":
            if up == "L":
                x, y = num() + ox, num() + oy
            elif up == "H":
                x = num() + ox
            else:
                y = num() + oy
            emit("L", x, y)
        elif up in "CS":
            if up == "C":
                c1 = (num() + ox, num() + oy)
            else:
                c1 = (2 * x - last_c[0], 2 * y - last_c[1]) if last_c else (x, y)
            c2 = (num() + ox, num() + oy)
            x, y = num() + ox, num() + oy
            emit("C", *c1, *c2, x, y)
            c_now = c2
        elif up in "QT":
            if up == "Q":
                q = (num() + ox, num() + oy)
            else:
                q = (2 * x - last_q[0], 2 * y - last_q[1]) if last_q else (x, y)
            ex, ey = num() + ox, num() + oy
            emit("C", x + 2 / 3 * (q[0] - x), y + 2 / 3 * (q[1] - y),
                 ex + 2 / 3 * (q[0] - ex), ey + 2 / 3 * (q[1] - ey), ex, ey)
            x, y, q_now = ex, ey, q
        elif up == "A":
            rx, ry, rot = num(), num(), num()
            large, sweep = flag(), flag()
            ex, ey = num() + ox, num() + oy
            for seg in _arc_to_cubics(x, y, rx, ry, rot, large, sweep, ex, ey):
                emit("C", *seg)
            x, y = ex, ey
        else:
            raise ValueError(f"unknown path command {cmd!r}")
        last_c, last_q = c_now, q_now
    return " ".join(out)


def _attrs(tag: str) -> dict[str, str]:
    return dict(re.findall(r'([\w-]+)="([^"]*)"', tag))


def svg_paths(markup: str) -> list[str]:
    """The shapes of a Lucide icon (24 x 24 grid) as path data, one string per shape."""
    parts: list[str] = []
    for kind, body in re.findall(r"<(path|circle|line|rect|polyline|polygon|ellipse)\b([^>]*)/?>", markup):
        a = _attrs(body)
        f = {k: float(v) for k, v in a.items() if _NUM.fullmatch(v or "")}
        if kind == "path":
            parts.append(a["d"])
        elif kind == "circle":
            cx, cy, r = f["cx"], f["cy"], f["r"]
            parts.append(f"M{cx - r} {cy}A{r} {r} 0 1 0 {cx + r} {cy}A{r} {r} 0 1 0 {cx - r} {cy}Z")
        elif kind == "ellipse":
            cx, cy, rx, ry = f["cx"], f["cy"], f["rx"], f["ry"]
            parts.append(f"M{cx - rx} {cy}A{rx} {ry} 0 1 0 {cx + rx} {cy}A{rx} {ry} 0 1 0 {cx - rx} {cy}Z")
        elif kind == "line":
            parts.append(f"M{f['x1']} {f['y1']}L{f['x2']} {f['y2']}")
        elif kind in ("polyline", "polygon"):
            pts = _NUM.findall(a["points"])
            pairs = [f"{pts[k]} {pts[k + 1]}" for k in range(0, len(pts), 2)]
            parts.append("M" + "L".join(pairs) + ("Z" if kind == "polygon" else ""))
        elif kind == "rect":
            x, y, w, h = f.get("x", 0), f.get("y", 0), f["width"], f["height"]
            r = min(f.get("rx", f.get("ry", 0)), w / 2, h / 2)
            if r:
                parts.append(f"M{x + r} {y}H{x + w - r}A{r} {r} 0 0 1 {x + w} {y + r}V{y + h - r}"
                             f"A{r} {r} 0 0 1 {x + w - r} {y + h}H{x + r}A{r} {r} 0 0 1 {x} {y + h - r}"
                             f"V{y + r}A{r} {r} 0 0 1 {x + r} {y}Z")
            else:
                parts.append(f"M{x} {y}H{x + w}V{y + h}H{x}Z")
    return parts


_icon_cache: dict[str, str] = {}


def icon(parent: str, name: str, size: int = 16, colour: str = "ink2") -> str:
    """A Lucide icon as one stroked vector inside a fixed square frame."""
    if name not in _icon_cache:
        _icon_cache[name] = (ICONS / f"{name}.svg").read_text(encoding="utf-8")
    s = size / 24
    box = frame(parent, f"icon/{name}", layout=None, w=size, h=size, sw="fixed", sv="fixed")
    add("vector.create", {"parent": ref(box), "path": " ".join(scale_path(d, s) for d in svg_paths(_icon_cache[name])), "x": 0, "y": 0,
                          "name": name,
                          "props": {"fills": [], **paint(colour, "stroke"),
                                    "strokeWeight": round(max(1.3, 2 * s), 2),
                                    "strokeCap": "round", "strokeJoin": "round"}})
    return box


def logo(parent: str, size: int = 24, name: str = "logo") -> str:
    """Provisional mark: a lens ring crossed by a highlighter stroke."""
    s = size / 24
    box = frame(parent, name, layout=None, w=size, h=size, sw="fixed", sv="fixed")
    swipe = "M2.2 14.1 L21.4 10.6 L22.6 16.6 L3.4 20.1 Z"
    add("vector.create", {"parent": ref(box), "path": scale_path(swipe, s), "x": 0, "y": 0,
                          "name": "highlight", "props": {**paint("marker"), "strokes": []}})
    ring = "M4.2 11 A7.8 7.8 0 1 0 19.8 11 A7.8 7.8 0 1 0 4.2 11 Z"
    add("vector.create", {"parent": ref(box), "path": scale_path(ring, s), "x": 0, "y": 0,
                          "name": "lens", "props": {"fills": [], **paint("ink", "stroke"),
                                                    "strokeWeight": round(2.6 * s, 2)}})
    return box


def vector(parent: str, d: str, name: str, colour: str, extra: dict | None = None) -> None:
    add("vector.create", {"parent": ref(parent), "path": d, "x": 0, "y": 0, "name": name,
                          "props": {**paint(colour), "strokes": [], **(extra or {})}})
