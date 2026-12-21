#!/usr/bin/env python3
"""Generate cohesive VERAVIA brand assets (watermark, avatar, YouTube banner)."""
from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BG_ALABASTER = (246, 243, 238)  # #F6F3EE Warm Alabaster
CHARCOAL = (35, 36, 38)         # #232426 Deep Charcoal Ink
SAGE = (94, 113, 97)            # #5E7161 Muted Forest Sage
SAGE_RING = (208, 215, 208)     # subtle contour line
TERRACOTTA = (184, 139, 106)    # #B88B6A Brushed Terracotta / Warm Sand
MUTED = (84, 88, 86)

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
    d.ellipse([pad, pad, S - pad, S - pad], outline=(35, 36, 38, 225), width=int(2.2 * scale))
    pts = _bezier((S * 0.24, S * 0.68), (S * 0.50, S * 0.44), (S * 0.78, S * 0.30))
    d.line(pts, fill=(184, 139, 106, 220), width=int(2.0 * scale))
    font = _font("georgia.ttf", int(S * 0.54))
    bbox = d.textbbox((0, 0), "V", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((S - tw) / 2 - bbox[0], (S - th) / 2 - bbox[1] - int(S * 0.02)), "V", fill=(35, 36, 38, 245), font=font)
    final = img.resize((size, size), Image.Resampling.LANCZOS)
    final.save(out_path, format="PNG", optimize=True)


def make_avatar(out_path: Path, size: int = 1024) -> None:
    scale = 2
    S = size * scale
    img = Image.new("RGB", (S, S), BG_ALABASTER)
    d = ImageDraw.Draw(img)
    cx, cy = S // 2, S // 2
    for r_frac, w in ((0.44, 3), (0.37, 2), (0.30, 2)):
        r = int(S * r_frac)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=SAGE_RING, width=w)
    pts = _bezier((S * 0.20, S * 0.70), (S * 0.50, S * 0.46), (S * 0.80, S * 0.28))
    d.line(pts, fill=TERRACOTTA, width=8)
    for frac, color, rad in ((0.22, SAGE, 12), (0.58, TERRACOTTA, 14), (0.86, SAGE, 11)):
        px, py = pts[int(frac * (len(pts) - 1))]
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=color)
    font = _font("georgia.ttf", int(S * 0.44))
    bbox = d.textbbox((0, 0), "V", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((S - tw) / 2 - bbox[0], (S - th) / 2 - bbox[1] - int(S * 0.02)), "V", fill=CHARCOAL, font=font)
    final = img.resize((size, size), Image.Resampling.LANCZOS)
    final.save(out_path, format="JPEG", quality=94, optimize=True)


def make_banner(out_path: Path, width: int = 2560, height: int = 1440) -> None:
    img = Image.new("RGB", (width, height), BG_ALABASTER)
    d = ImageDraw.Draw(img)
    cx, cy = int(width * 0.72), height // 2
    for r in (260, 400, 540, 680, 820):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=SAGE_RING, width=2)
    d.line([(0, cy), (width, cy)], fill=(224, 227, 222), width=2)
    pts = _bezier((width * 0.14, height * 0.36), (width * 0.50, height * 0.22), (width * 0.86, height * 0.14))
    d.line(pts, fill=TERRACOTTA, width=4)
    for frac, color, rad in ((0.22, SAGE, 9), (0.50, TERRACOTTA, 10), (0.78, SAGE, 8)):
        px, py = pts[int(frac * (len(pts) - 1))]
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=color)

    f_wm = _font("arialbd.ttf", 92)
    f_sub = _font("georgiai.ttf", 38)
    wm = "V  E  R  A  V  I  A"
    sub = "Independent travel & cultural journal"
    b1 = d.textbbox((0, 0), wm, font=f_wm)
    b2 = d.textbbox((0, 0), sub, font=f_sub)
    d.text(((width - (b1[2] - b1[0])) / 2, height / 2 - 74), wm, fill=CHARCOAL, font=f_wm)
    d.text(((width - (b2[2] - b2[0])) / 2, height / 2 + 44), sub, fill=SAGE, font=f_sub)
    img.save(out_path, format="JPEG", quality=93, optimize=True)


def make_rect_logo(out_path: Path, width: int = 960, height: int = 200) -> None:
    """Create a transparent rectangular VERAVIA wordmark lockup PNG."""
    scale = 2
    W, H = width * scale, height * scale
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Subtle vertical Brushed Terracotta accent bar
    bar_x = 18 * scale
    d.rectangle([bar_x, 34 * scale, bar_x + 8 * scale, H - 34 * scale], fill=(184, 139, 106, 240))

    f_wm = _font("arialbd.ttf", 74 * scale)
    f_sub = _font("georgiai.ttf", 34 * scale)
    tx = 52 * scale
    d.text((tx, 26 * scale), "V  E  R  A  V  I  A", fill=(35, 36, 38, 255), font=f_wm)
    d.text((tx + 2 * scale, 122 * scale), "Independent travel & cultural journal", fill=(94, 113, 97, 255), font=f_sub)

    final = img.resize((width, height), Image.Resampling.LANCZOS)
    final.save(out_path, format="PNG", optimize=True)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    make_watermark(OUT / "veravia-youtube-watermark-150x150.png")
    make_rect_logo(OUT / "veravia-logo-rect-transparent.png")
    make_avatar(OUT / "veravia-avatar.jpg")
    make_banner(OUT / "veravia-youtube-banner.jpg")
    print("Generated Veravia brand assets in assets/brand/")


if __name__ == "__main__":
    main()
