#!/usr/bin/env python3
"""Apply VERAVIA's saved photographic watermark and editorial hairline frame.

Produces a crisp 1080x1350 (4:5) JPEG with:
- Delicate outer hairline frame
- Subtle edge gradient for legibility (optional, dark theme for photos)
- Optional top-left place/date eyebrow (only when post is place-specific)
- Bottom-left VERAVIA wordmark + descriptor
- Bottom-right transparent circular V monogram watermark
"""
from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_WATERMARK = ROOT / "assets" / "brand" / "veravia-youtube-watermark-150x150.png"
WIN_FONTS = Path(r"C:\Windows\Fonts")


def _font(name: str, size: int) -> ImageFont.FreeTypeFont:
    path = WIN_FONTS / name
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def apply_frame(
    src_path: Path,
    out_path: Path,
    *,
    eyebrow: str = "",
    theme: str = "dark",
    width: int = 1080,
    height: int = 1350,
    watermark_path: Path = DEFAULT_WATERMARK,
    centering: tuple[float, float] = (0.5, 0.5),
) -> Path:
    W, H = width, height
    base = ImageOps.fit(
        Image.open(src_path).convert("RGBA"),
        (W, H),
        method=Image.Resampling.LANCZOS,
        centering=centering,
    )
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    pad = 42
    if theme == "light":
        frame_color = (94, 113, 97, 95)      # #5E7161 muted sage hairline on alabaster
        dash_color = (184, 139, 106, 230)    # #B88B6A brushed terracotta accent
        ink_primary = (35, 36, 38, 240)      # #232426 deep charcoal ink
        ink_muted = (94, 113, 97, 220)       # #5E7161 muted forest sage
        wm_color = (35, 36, 38)
    else:
        for y in range(220):
            alpha = int(68 * (1 - y / 220) ** 1.6)
            od.line([(0, y), (W, y)], fill=(35, 36, 38, alpha))
        for y in range(H - 280, H):
            t = (y - (H - 280)) / 280
            alpha = int(130 * (t ** 1.5))
            od.line([(0, y), (W, y)], fill=(35, 36, 38, alpha))
        frame_color = (246, 243, 238, 125)   # #F6F3EE warm alabaster hairline
        dash_color = (184, 139, 106, 235)    # #B88B6A brushed terracotta accent
        ink_primary = (246, 243, 238, 240)   # #F6F3EE warm alabaster
        ink_muted = (218, 222, 217, 215)
        wm_color = (246, 243, 238)

    od.rectangle([pad, pad, W - pad, H - pad], outline=frame_color, width=2)

    font_top = _font("arialbd.ttf", 19)
    font_wm = _font("arialbd.ttf", 22)
    font_sub = _font("arial.ttf", 16)

    if eyebrow.strip():
        od.line([(pad + 26, pad + 32), (pad + 58, pad + 32)], fill=dash_color, width=3)
        od.text((pad + 70, pad + 21), eyebrow.strip().upper(), fill=ink_primary, font=font_top)

    od.text((pad + 26, H - pad - 62), "V  E  R  A  V  I  A", fill=ink_primary, font=font_wm)
    od.text((pad + 26, H - pad - 33), "Independent travel & cultural journal", fill=ink_muted, font=font_sub)

    if watermark_path.exists():
        wm = Image.open(watermark_path).convert("RGBA").resize((68, 68), Image.Resampling.LANCZOS)
        _r, _g, _b, a = wm.split()
        a = a.point(lambda p: int(p * 0.80))
        wm = Image.merge("RGBA", (
            Image.new("L", wm.size, wm_color[0]),
            Image.new("L", wm.size, wm_color[1]),
            Image.new("L", wm.size, wm_color[2]),
            a,
        ))
        overlay.alpha_composite(wm, (W - pad - 24 - 68, H - pad - 18 - 68))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    final = Image.alpha_composite(base, overlay).convert("RGB")
    final.save(out_path, format="JPEG", quality=94, optimize=True)
    return out_path


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("src", help="Source image path")
    parser.add_argument("out", help="Output 1080x1350 JPEG path")
    parser.add_argument("--eyebrow", default="", help="Optional place/date label")
    parser.add_argument("--theme", choices=["dark", "light"], default="dark")
    args = parser.parse_args()
    saved = apply_frame(Path(args.src), Path(args.out), eyebrow=args.eyebrow, theme=args.theme)
    print(f"Saved framed image: {saved} (1080x1350)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
