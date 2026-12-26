#!/usr/bin/env python3
"""Generate crisp 1080x1350 (4:5) VERAVIA editorial typography cards locally.

Uses VERAVIA's approved palette (#18352E forest, #FAF8F4 linen, #A85432 terracotta)
and system fonts (Georgia / Arial). Outputs anti-aliased PNG via 2x supersampling.
"""
from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

# Approved VERAVIA 60-30-10 Editorial Palette
BG_FOREST = (246, 243, 238)    # #F6F3EE Warm Alabaster (60% primary background)
SAGE_RING = (211, 217, 211)    # subtle muted contour ring tint
SAGE_GRID = (224, 227, 222)    # subtle hairline grid
LINEN = (35, 36, 38)           # #232426 Deep Charcoal Ink (30% primary text)
MIST = (84, 88, 86)            # muted charcoal-sage secondary body copy
TERRACOTTA = (184, 139, 106)   # #B88B6A Brushed Terracotta / Warm Sand accent
SAND_GOLD = (94, 113, 97)      # #5E7161 Muted Forest Sage signature accent

WIN_FONTS = Path(r"C:\Windows\Fonts")


def _load_font(filename: str, size: int) -> ImageFont.FreeTypeFont:
    candidate = WIN_FONTS / filename
    if candidate.exists():
        return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def _wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        trial = f"{cur} {w}".strip()
        bbox = draw.textbbox((0, 0), trial, font=font)
        if bbox[2] - bbox[0] <= max_width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def _bezier_points(p0, p1, p2, steps: int = 80):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
        pts.append((x, y))
    return pts


def render_card(
    out_path: Path,
    eyebrow: str,
    headline: str,
    subcopy: str,
    footer: str = "",
    footer_left: str = "VERAVIA JOURNAL",
    width: int = 1080,
    height: int = 1350,
) -> Path:
    scale = 2
    W, H = width * scale, height * scale
    img = Image.new("RGB", (W, H), BG_FOREST)
    draw = ImageDraw.Draw(img)

    # Outer editorial hairline frame
    pad = 96 * scale
    draw.rectangle([pad // 2, pad // 2, W - pad // 2, H - pad // 2], outline=SAGE_RING, width=2)

    # Concentric topographic contour motif (upper-right quadrant, matching site SVG)
    cx, cy = int(W * 0.78), int(H * 0.24)
    for r in (180, 290, 400, 510, 620):
        rr = r * scale // 2 * 2
        draw.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=SAGE_RING, width=2)
    draw.line([(cx - 640 * scale // 2 * 2, cy), (W - pad // 2, cy)], fill=SAGE_GRID, width=2)
    draw.line([(cx, pad // 2), (cx, cy + 640 * scale // 2 * 2)], fill=SAGE_GRID, width=2)

    # Subtle route arc + waypoint dots (warm terracotta & sand)
    pts = _bezier_points(
        (int(W * 0.14), int(H * 0.34)),
        (int(W * 0.50), int(H * 0.20)),
        (int(W * 0.86), int(H * 0.14)),
    )
    draw.line(pts, fill=TERRACOTTA, width=5)
    for frac, color, radius in ((0.22, SAND_GOLD, 9), (0.55, TERRACOTTA, 10), (0.88, SAND_GOLD, 8), (1.0, TERRACOTTA, 12)):
        px, py = pts[int(frac * (len(pts) - 1))]
        draw.ellipse([px - radius, py - radius, px + radius, py + radius], fill=color)

    # Typography
    font_wordmark = _load_font("arialbd.ttf", 34 * scale)
    font_descriptor = _load_font("arial.ttf", 22 * scale)
    font_eyebrow = _load_font("arialbd.ttf", 23 * scale)
    font_headline = _load_font("georgia.ttf", 78 * scale)
    font_sub = _load_font("georgiai.ttf", 34 * scale)
    font_footer = _load_font("arial.ttf", 24 * scale)

    left = 110 * scale
    max_w = W - 2 * left

    # Top transparent rectangular VERAVIA logo lockup
    logo_path = Path("assets/brand/veravia-logo-rect-transparent.png")
    if logo_path.exists():
        logo = Image.open(logo_path).convert("RGBA")
        target_w = 430 * scale
        target_h = int(logo.height * (target_w / logo.width))
        logo = logo.resize((target_w, target_h), Image.Resampling.LANCZOS)
        img_rgba = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        img_rgba.alpha_composite(logo, (left, 102 * scale))
        img.paste(img_rgba, (0, 0), img_rgba)
    else:
        wordmark = "V  E  R  A  V  I  A"
        draw.text((left, 112 * scale), wordmark, fill=LINEN, font=font_wordmark)
        draw.text((left, 160 * scale), "Independent travel & cultural journal", fill=MIST, font=font_descriptor)

    # Bottom-weighted editorial block (calm magazine composition)
    y_eyebrow = int(H * 0.50)
    draw.line([(left, y_eyebrow - 28 * scale), (left + 64 * scale, y_eyebrow - 28 * scale)], fill=TERRACOTTA, width=6)
    draw.text((left, y_eyebrow), eyebrow.upper(), fill=SAND_GOLD, font=font_eyebrow)

    # Headline
    y_cur = y_eyebrow + 56 * scale
    for line in _wrap_text(draw, headline, font_headline, max_w):
        draw.text((left, y_cur), line, fill=LINEN, font=font_headline)
        y_cur += 98 * scale

    # Subcopy
    y_cur += 36 * scale
    for line in _wrap_text(draw, subcopy, font_sub, int(max_w * 0.92)):
        draw.text((left, y_cur), line, fill=MIST, font=font_sub)
        y_cur += 52 * scale

    # Footer rule + metadata
    y_foot = H - 150 * scale
    draw.line([(left, y_foot - 28 * scale), (W - left, y_foot - 28 * scale)], fill=SAGE_RING, width=2)
    if footer_left:
        draw.text((left, y_foot), footer_left.upper(), fill=SAND_GOLD, font=font_eyebrow)
    if footer:
        fbox = draw.textbbox((0, 0), footer, font=font_footer)
        draw.text((W - left - (fbox[2] - fbox[0]), y_foot), footer, fill=MIST, font=font_footer)

    # Downscale to exact crisp output dimensions
    final = img.resize((width, height), resample=Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    final.save(out_path, format="PNG", optimize=True)
    return out_path


def _draw_chrome(draw: ImageDraw.ImageDraw, W: int, H: int, scale: int, footer: str, footer_left: str):
    """Draw consistent VERAVIA outer frame, contour motif, wordmark, and footer."""
    pad = 96 * scale
    draw.rectangle([pad // 2, pad // 2, W - pad // 2, H - pad // 2], outline=SAGE_RING, width=2)

    cx, cy = int(W * 0.78), int(H * 0.24)
    for r in (180, 290, 400, 510, 620):
        rr = r * scale // 2 * 2
        draw.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=SAGE_RING, width=2)
    draw.line([(cx - 640 * scale // 2 * 2, cy), (W - pad // 2, cy)], fill=SAGE_GRID, width=2)
    draw.line([(cx, pad // 2), (cx, cy + 640 * scale // 2 * 2)], fill=SAGE_GRID, width=2)

    pts = _bezier_points(
        (int(W * 0.14), int(H * 0.34)),
        (int(W * 0.50), int(H * 0.20)),
        (int(W * 0.86), int(H * 0.14)),
    )
    draw.line(pts, fill=TERRACOTTA, width=5)
    for frac, color, radius in ((0.22, SAND_GOLD, 9), (0.55, TERRACOTTA, 10), (0.88, SAND_GOLD, 8), (1.0, TERRACOTTA, 12)):
        px, py = pts[int(frac * (len(pts) - 1))]
        draw.ellipse([px - radius, py - radius, px + radius, py + radius], fill=color)

    font_wordmark = _load_font("arialbd.ttf", 34 * scale)
    font_descriptor = _load_font("arial.ttf", 22 * scale)
    font_eyebrow = _load_font("arialbd.ttf", 23 * scale)
    font_footer = _load_font("arial.ttf", 24 * scale)

    left = 110 * scale
    logo_path = Path("assets/brand/veravia-logo-rect-transparent.png")
    if logo_path.exists():
        logo = Image.open(logo_path).convert("RGBA")
        target_w = 430 * scale
        target_h = int(logo.height * (target_w / logo.width))
        logo = logo.resize((target_w, target_h), Image.Resampling.LANCZOS)
        img_rgba = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        img_rgba.alpha_composite(logo, (left, 102 * scale))
        draw._image.paste(img_rgba, (0, 0), img_rgba)
    else:
        draw.text((left, 112 * scale), "V  E  R  A  V  I  A", fill=LINEN, font=font_wordmark)
        draw.text((left, 160 * scale), "Independent travel & cultural journal", fill=MIST, font=font_descriptor)

    y_foot = H - 150 * scale
    draw.line([(left, y_foot - 28 * scale), (W - left, y_foot - 28 * scale)], fill=SAGE_RING, width=2)
    if footer_left:
        draw.text((left, y_foot), footer_left.upper(), fill=SAND_GOLD, font=font_eyebrow)
    if footer:
        fbox = draw.textbbox((0, 0), footer, font=font_footer)
        draw.text((W - left - (fbox[2] - fbox[0]), y_foot), footer, fill=MIST, font=font_footer)


def render_about_card(
    out_path: Path,
    eyebrow: str = "About",
    headline: str = "What we publish.",
    items: list[tuple[str, str]] | None = None,
    footer: str = "",
    footer_left: str = "VERAVIA JOURNAL",
    width: int = 1080,
    height: int = 1350,
) -> Path:
    scale = 2
    W, H = width * scale, height * scale
    img = Image.new("RGB", (W, H), BG_FOREST)
    draw = ImageDraw.Draw(img)
    _draw_chrome(draw, W, H, scale, footer, footer_left)

    font_eyebrow = _load_font("arialbd.ttf", 22 * scale)
    font_headline = _load_font("georgia.ttf", 70 * scale)
    font_num = _load_font("georgiai.ttf", 38 * scale)
    font_label = _load_font("arialbd.ttf", 22 * scale)
    font_body = _load_font("georgia.ttf", 28 * scale)

    left = 110 * scale
    right = W - left
    max_w = right - left

    y_eyebrow = int(H * 0.37)
    draw.line([(left, y_eyebrow - 26 * scale), (left + 64 * scale, y_eyebrow - 26 * scale)], fill=TERRACOTTA, width=6)
    draw.text((left, y_eyebrow), eyebrow.upper(), fill=SAND_GOLD, font=font_eyebrow)

    y_cur = y_eyebrow + 48 * scale
    draw.text((left, y_cur), headline, fill=LINEN, font=font_headline)
    y_cur += 116 * scale

    rows = items or [
        ("Environment & form", "Essays and visual notes grounded in architecture, landscapes, streets, terrain, light, and spatial history."),
        ("Calm pacing", "Fewer stories, shared with patience, real detail, and lasting attention to place."),
        ("Global perspective", "Original travel stories across borders. Thoughtfully gathered, visually calm, and free from noise."),
    ]
    text_x = left + 92 * scale
    text_w = right - text_x
    for idx, (label, desc) in enumerate(rows, start=1):
        # Refined hairline divider above each row (Swiss / print-index layout)
        draw.line([(left, y_cur), (right, y_cur)], fill=SAGE_RING, width=2)
        draw.line([(left, y_cur), (left + 58 * scale, y_cur)], fill=TERRACOTTA, width=4)

        row_top = y_cur + 28 * scale
        draw.text((left, row_top + 2 * scale), f"0{idx}", fill=TERRACOTTA, font=font_num)
        draw.text((text_x, row_top), label.upper(), fill=SAND_GOLD, font=font_label)

        body_y = row_top + 38 * scale
        for line in _wrap_text(draw, desc, font_body, text_w):
            draw.text((text_x, body_y), line, fill=LINEN, font=font_body)
            body_y += 40 * scale
        y_cur = body_y + 34 * scale

    final = img.resize((width, height), resample=Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    final.save(out_path, format="PNG", optimize=True)
    return out_path


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--variant", choices=["cover", "about"], default="cover")
    parser.add_argument("--out", default="assets/posts/arrival-veravia.png")
    parser.add_argument("--eyebrow", default="Introduction")
    parser.add_argument("--headline", default="Places, observed more closely.")
    parser.add_argument(
        "--subcopy",
        default="Architecture, landscapes, streets, terrain, light, and spatial history.",
    )
    parser.add_argument("--footer", default="")
    parser.add_argument("--footer-left", default="VERAVIA JOURNAL")
    args = parser.parse_args()
    if args.variant == "about":
        saved = render_about_card(
            Path(args.out),
            footer=args.footer,
            footer_left=args.footer_left,
        )
    else:
        saved = render_card(
            Path(args.out),
            args.eyebrow,
            args.headline,
            args.subcopy,
            args.footer,
            footer_left=args.footer_left,
        )
    print(f"Generated {saved} (1080x1350 PNG)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
