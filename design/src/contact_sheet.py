"""Build design/exports/contact-sheet.png from the per-screen exports.

Run after exporting the screens (see design/README.md). Needs Pillow and the
Atkinson Hyperlegible Next font installed for the current user or system-wide.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
EXPORTS = ROOT / "exports"
PAGES = ["Overview", "Audit", "Indexability", "Raw HTML vs rendered", "hreflang", "AI crawlers and llms.txt",
         "Title and description", "Headings", "Structured data", "Links", "Core Web Vitals", "Readability",
         "Text contrast", "SERP preview", "Settings", "Export"]
SCENES = ["Quick view on the page", "Full report in its own tab", "Link highlighting"]
WIDTH, GAP, MARGIN, POPUP_H = 1920, 24, 48, 640
BG, INK, INK3 = (216, 220, 230), (26, 37, 80), (68, 80, 122)
Row = list[tuple[str, Image.Image]]


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    name = f"AtkinsonHyperlegibleNext-{weight}.ttf"
    for folder in (Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft/Windows/Fonts",
                   Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts", Path.home() / ".local/share/fonts"):
        if (folder / name).exists():
            return ImageFont.truetype(str(folder / name), size)
    sys.exit(f"font not found: {name}")


def slug(text: str) -> str:
    out = "".join(c if c.isalnum() else "-" for c in text.lower())
    while "--" in out:
        out = out.replace("--", "-")
    return out.strip("-")


def load(name: str) -> Image.Image:
    return Image.open(EXPORTS / f"{slug(name)}.png").convert("RGB")


def to_width(im: Image.Image, width: int) -> Image.Image:
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def to_height(im: Image.Image, height: int) -> Image.Image:
    return im.resize((round(im.width * height / im.height), height), Image.LANCZOS)


def grid(items: list[tuple[str, Image.Image]], cols: int) -> list[Row]:
    """Same width for every thumbnail, `cols` per row."""
    cell = (WIDTH - 2 * MARGIN - (cols - 1) * GAP) // cols
    thumbs = [(label, to_width(im, cell)) for label, im in items]
    return [thumbs[k:k + cols] for k in range(0, len(thumbs), cols)]


def main() -> None:
    title, heading, small = font("Bold", 40), font("Bold", 24), font("Regular", 15)
    blocks: list[tuple[str, list[Row]]] = [
        ("In the browser: the icon opens the quick view, then the full report opens in its own tab",
         grid([(s, load(s)) for s in SCENES], 3)),
        ("Quick view at 360 px, and the report at 1024 px",
         [[("Light", to_height(load("Light / Quick view"), POPUP_H)),
           ("Dark", to_height(load("Dark / Quick view"), POPUP_H)),
           ("Light, overview at 1024 px", to_height(load("Light / Overview at 1024 px"), POPUP_H))]]),
    ]
    for mode in ("Light", "Dark"):
        blocks.append((f"{mode} theme, full report at 1440 px", grid([(p, load(f"{mode} / {p}")) for p in PAGES], 4)))

    def row_height(row: Row) -> int:
        return 26 + max(im.height for _, im in row) + GAP

    height = MARGIN + 56 + 30 + sum(44 + sum(row_height(r) for r in rows) + 24 for _, rows in blocks) + MARGIN
    sheet = Image.new("RGB", (WIDTH, height), BG)
    draw = ImageDraw.Draw(sheet)
    y = MARGIN
    draw.text((MARGIN, y), "SEOLens, design v0.2", font=title, fill=INK)
    y += 56
    draw.text((MARGIN, y), "Made in FigCraft with auto layout. Full-size PNGs in design/exports/.", font=small,
              fill=INK3)
    y += 30
    for text, rows in blocks:
        y += 16
        draw.text((MARGIN, y), text, font=heading, fill=INK)
        y += 28
        for row in rows:
            x = MARGIN
            for label, im in row:
                draw.text((x, y), label, font=small, fill=INK3)
                sheet.paste(im, (x, y + 26))
                x += im.width + GAP
            y += row_height(row)
        y += 24
    out = EXPORTS / "contact-sheet.png"
    sheet.save(out, optimize=True)
    print(out, sheet.size, f"{out.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main()
