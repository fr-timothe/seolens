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
SCREENS = ["Summary", "Idle tab", "Meta and headings", "Raw HTML vs rendered", "Core Web Vitals",
           "AI crawlers and llms.txt", "JSON-LD", "hreflang", "SERP preview", "Links", "Page quality",
           "Settings", "Export"]
COLS, THUMB, GAP, MARGIN = 7, 240, 24, 48
BG, INK, INK3 = (216, 220, 230), (26, 37, 80), (68, 80, 122)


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


def fit(path: Path, width: int) -> Image.Image:
    im = Image.open(path).convert("RGB")
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def main() -> None:
    width = MARGIN * 2 + COLS * THUMB + (COLS - 1) * GAP
    title, label, small = font("Bold", 40), font("Bold", 24), font("Regular", 15)
    blocks: list[tuple[str, list[tuple[str, Image.Image]], int]] = []

    half = (width - 2 * MARGIN - GAP) // 2
    blocks.append(("Link highlighting on the page", [
        ("Light", fit(EXPORTS / "light-link-highlighting.png", half)),
        ("Dark", fit(EXPORTS / "dark-link-highlighting.png", half))], 2))
    for mode in ("Light", "Dark"):
        thumbs = [(s, fit(EXPORTS / f"{slug(mode + ' ' + s)}.png", THUMB)) for s in SCREENS]
        blocks.append((f"{mode} theme, side panel at 360 px", thumbs, COLS))

    def rows(items, cols):
        return [items[k:k + cols] for k in range(0, len(items), cols)]

    height = MARGIN + 56 + 30
    for _, items, cols in blocks:
        height += 44
        for row in rows(items, cols):
            height += 26 + max(im.height for _, im in row) + GAP
        height += 24
    sheet = Image.new("RGB", (width, height + MARGIN), BG)
    draw = ImageDraw.Draw(sheet)
    y = MARGIN
    draw.text((MARGIN, y), "SEOLens, design v0.1", font=title, fill=INK)
    y += 56
    draw.text((MARGIN, y), "Made in FigCraft with auto layout. Full-size PNGs in design/exports/.",
              font=small, fill=INK3)
    y += 30
    for heading, items, cols in blocks:
        y += 16
        draw.text((MARGIN, y), heading, font=label, fill=INK)
        y += 28
        for row in rows(items, cols):
            cell = (width - 2 * MARGIN - (cols - 1) * GAP) // cols
            x = MARGIN
            for name, im in row:
                draw.text((x, y), name, font=small, fill=INK3)
                sheet.paste(im, (x, y + 26))
                x += cell + GAP
            y += 26 + max(im.height for _, im in row) + GAP
        y += 24
    out = EXPORTS / "contact-sheet.png"
    sheet.save(out, optimize=True)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
