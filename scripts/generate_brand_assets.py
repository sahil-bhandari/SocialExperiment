#!/usr/bin/env python3
"""Generate cohesive VERAVIA brand assets (watermark, avatar, YouTube banner)."""
from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BG_FOREST = (24, 53, 46)
SAGE_RING = (74, 110, 98)
LINEN = (250, 248, 244)
MIST = (206, 218, 210)
TERRACOTTA = (168, 84, 50)
SAND_GOLD = (218, 198, 166)

WIN_FONTS = Path(r"C:\Windows\Fonts")
OUT = Path("assets/brand")


def _font(name: str, size: int) -> ImageFont.FreeTypeFont:
    p = WIN_FONTS / name
    return ImageFont.truetype(str(p), size) if p.exists() else ImageFont.load_default()


def _bezier(p0, p1, p2, steps: int = 80):
    return [
        (
            (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1],
        )
        for i in range(steps + 1)
        for t in (i / steps,)
    ]


def make_watermark(out_path: Path, size: int = 150) -> None:
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = int(S * 0.08)
    d.ellipse([pad, pad, S - pad, S - pad], outline=(250, 248, 244, 235), width=int(2.2 * scale))
    # Subtle route arc inside ring
    pts = _bezier((S * 0.24, S * 0.68), (S * 0.50, S * 0.44), (S * 0.78, S * 0.30))
    d.line(pts, fill=(218, 198, 166, 220), width=int(2.0 * scale))
    # Centered crisp Georgia V monogram
    font = _font("georgia.ttf", int(S * 0.54))
    bbox = d.textbbox((0, 0), "V", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((S - tw) / 2 - bbox[0], (S - th) / 2 - bbox[1] - int(S * 0.02)), "V", fill=(250, 248, 244, 245), font=font)
    final = img.resize((size, size), Image.Resampling.LANCZOS)
    final.save(out_path, format="PNG", optimize=True)


def make_avatar(out_path: Path, size: int = 1024) -> None:
    scale = 2
    S = size * scale
    img = Image.new("RGB", (S, S), BG_FOREST)
    d = ImageDraw.Draw(img)
    cx, cy = S // 2, S // 2
    for r_frac, w in ((0.44, 3), (0.37, 2), (0.30, 2)):
        r = int(S * r_frac)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=SAGE_RING, width=w)
    pts = _bezier((S * 0.20, S * 0.70), (S * 0.50, S * 0.46), (S * 0.80, S * 0.28))
    d.line(pts, fill=TERRACOTTA, width=8)
    for frac, color, rad in ((0.22, SAND_GOLD, 12), (0.58, TERRACOTTA, 14), (0.86, SAND_GOLD, 11)):
        px, py = pts[int(frac * (len(pts) - 1))]
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=color)
    font = _font("georgia.ttf", int(S * 0.44))
    bbox = d.textbbox((0, 0), "V", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((S - tw) / 2 - bbox[0], (S - th) / 2 - bbox[1] - int(S * 0.02)), "V", fill=LINEN, font=font)
    final = img.resize((size, size), Image.Resampling.LANCZOS)
    final.save(out_path, format="JPEG", quality=94, optimize=True)


def make_banner(out_path: Path, width: int = 2560, height: int = 1440) -> None:
    img = Image.new("RGB", (width, height), BG_FOREST)
    d = ImageDraw.Draw(img)
    # Concentric topographic motif on right
    cx, cy = int(width * 0.72), height // 2
    for r in (260, 400, 540, 680, 820):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(48, 80, 70), width=2)
    d.line([(0, cy), (width, cy)], fill=(38, 66, 57), width=2)
    pts = _bezier((width * 0.14, height * 0.36), (width * 0.50, height * 0.22), (width * 0.86, height * 0.14))
    d.line(pts, fill=TERRACOTTA, width=4)
    for frac, color, rad in ((0.22, SAND_GOLD, 9), (0.50, TERRACOTTA, 10), (0.78, SAND_GOLD, 8)):
        px, py = pts[int(frac * (len(pts) - 1))]
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=color)

    # Safe-zone centered wordmark (1546x423 central band on 2560x1440)
    f_wm = _font("arialbd.ttf", 92)
    f_sub = _font("georgiai.ttf", 38)
    wm = "V  E  R  A  V  I  A"
    sub = "Independent travel & cultural journal"
    b1 = d.textbbox((0, 0), wm, font=f_wm)
    b2 = d.textbbox((0, 0), sub, font=f_sub)
    d.text(((width - (b1[2] - b1[0])) / 2, height / 2 - 74), wm, fill=LINEN, font=f_wm)
    d.text(((width - (b2[2] - b2[0])) / 2, height / 2 + 44), sub, fill=MIST, font=f_sub)
    img.save(out_path, format="JPEG", quality=93, optimize=True)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    make_watermark(OUT / "veravia-youtube-watermark-150x150.png")
    make_avatar(OUT / "veravia-avatar.jpg")
    make_banner(OUT / "veravia-youtube-banner.jpg")
    print("Generated Veravia brand assets in assets/brand/")


if __name__ == "__main__":
    main()
