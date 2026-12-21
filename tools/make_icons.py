# -*- coding: utf-8 -*-
"""Generate PWA icons for a question bank.

Default: writes the 充装 bank icons to site/icons.
New bank example:
  python tools/make_icons.py --out site/exams/new-exam/icons --glyph 新
"""
import argparse
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = r"C:\Windows\Fonts\msyhbd.ttc"
S = 1024

parser = argparse.ArgumentParser()
parser.add_argument("--out", default=str(ROOT / "site" / "icons"))
parser.add_argument("--glyph", default="充")
parser.add_argument("--c1", default="188f80", help="top gradient color, hex like 188f80")
parser.add_argument("--c2", default="073a35", help="bottom gradient color, hex like 073a35")
args = parser.parse_args()

OUT = args.out
os.makedirs(OUT, exist_ok=True)
GLYPH = (args.glyph or "题")[0]


def hex_color(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


C1 = np.array(hex_color(args.c1), dtype=float)
C2 = np.array(hex_color(args.c2), dtype=float)


def base_bg():
    y = np.linspace(0, 1, S)[:, None]
    x = np.linspace(0, 1, S)[None, :]
    t = np.clip(x * 0.38 + y * 0.62, 0, 1)
    arr = (C1[None, None, :] * (1 - t[..., None]) + C2[None, None, :] * t[..., None]).astype("uint8")
    img = Image.fromarray(arr, "RGB").convert("RGBA")

    # soft light bloom in the top-left corner
    yy, xx = np.mgrid[0:S, 0:S].astype(float)
    d = np.sqrt((xx - 180) ** 2 + (yy - 140) ** 2) / 720.0
    a = np.clip(1 - d, 0, 1) ** 2 * 0.30
    bloom = np.zeros((S, S, 4), dtype="uint8")
    bloom[..., 0:3] = [125, 235, 213]
    bloom[..., 3] = (a * 255).astype("uint8")
    img = Image.alpha_composite(img, Image.fromarray(bloom, "RGBA"))
    return img


def draw_decor(img):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # thin concentric rings, top-right
    for r, alpha in ((330, 26), (430, 18), (530, 12)):
        d.ellipse((S - 110 - r, -120 - r, S - 110 + r, -120 + r), outline=(255, 255, 255, alpha), width=4)
    return Image.alpha_composite(img, layer)


def draw_main(img, badge=True, glyph_scale=1.0):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    font = ImageFont.truetype(FONT, int(520 * glyph_scale))
    # nudge up a touch so the glyph looks optically centred
    cy = 470 if badge else 512
    d.text((512, cy), GLYPH, font=font, fill=(255, 255, 255, 255), anchor="mm")
    if badge:
        cx, cy2 = 790, 790
        d.ellipse((cx - 146, cy2 - 146, cx + 146, cy2 + 146), fill=(255, 255, 255, 255))
        d.ellipse((cx - 128, cy2 - 128, cx + 128, cy2 + 128), fill=(125, 231, 209, 255))
        pts = [(cx - 62, cy2 + 2), (cx - 16, cy2 + 50), (cx + 72, cy2 - 52)]
        d.line(pts, fill=(10, 79, 71, 255), width=36, joint="curve")
        for px, py in pts:
            r = 18
            d.ellipse((px - r, py - r, px + r, py + r), fill=(10, 79, 71, 255))
    return Image.alpha_composite(img, layer)


def rounded(img, radius=224):
    mask = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle((0, 0, S - 1, S - 1), radius=radius, fill=255)
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def save(img, name, size):
    img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), "PNG")


base = draw_decor(base_bg())

rounded_icon = draw_main(base.copy(), badge=True)
rounded_icon = rounded(rounded_icon)
save(rounded_icon, "icon-512.png", 512)
save(rounded_icon, "icon-192.png", 192)
save(rounded_icon, "favicon-32.png", 32)

maskable = draw_main(base.copy(), badge=False, glyph_scale=0.86)
save(maskable, "icon-maskable-512.png", 512)
save(maskable, "icon-maskable-192.png", 192)

apple = draw_main(base.copy(), badge=True)
save(apple, "apple-touch-icon.png", 180)

print("icons written to", OUT)
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)))
