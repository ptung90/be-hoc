"""Draws public/favicon-48.png and public/apple-touch-icon.png (180 px) to match public/favicon.svg.

Run with `python scripts/make-icons.py` (needs Pillow). Shapes are in a 100x100 box like the SVG.
"""
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORANGE, WHITE, YELLOW = "#ff7a45", "#ffffff", "#ffd23f"


def draw(size: int, full_bleed: bool) -> Image.Image:
    big = size * 4  # draw large, then shrink for smooth edges
    s = big / 100
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if full_bleed:  # iOS rounds the corners itself
        d.rectangle([0, 0, big, big], fill=ORANGE)
    else:
        d.rounded_rectangle([4 * s, 4 * s, 96 * s, 96 * s], radius=24 * s, fill=ORANGE)
    d.rounded_rectangle([44 * s, 22 * s, 56 * s, 78 * s], radius=6 * s, fill=WHITE)
    d.rounded_rectangle([22 * s, 44 * s, 78 * s, 56 * s], radius=6 * s, fill=WHITE)
    for cx, cy in ((24, 24), (76, 76)):
        d.ellipse([(cx - 8) * s, (cy - 8) * s, (cx + 8) * s, (cy + 8) * s], fill=YELLOW)
    return img.resize((size, size), Image.LANCZOS)


draw(48, False).save(ROOT / "public" / "favicon-48.png")
draw(180, True).save(ROOT / "public" / "apple-touch-icon.png")
print("icons written")
