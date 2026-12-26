#!/usr/bin/env python3
"""Render a VERAVIA vertical Reel (1080x1920 H.264 + AAC MP4) from a JSON recipe.

Usage:
  python scripts/render_reel.py --recipe path/to/recipe.json

Features:
- Scales & center-crops each clip cleanly to target dimensions (default 1080x1920)
- Enforces VERAVIA's <= 30 second Reel/Short duration cap
- Renders razor-sharp Georgia serif overlays via Pillow with optional translucent charcoal card
- Composites the official unmodified V monogram watermark PNG bottom-right
- Applies optional color grade presets (natural, warm_film, coastal_mute, bw)
- Supports optional ambient audio track with smooth fade-out
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = REPO_ROOT / "assets" / "posts"
WATERMARK_PATH = REPO_ROOT / "assets" / "brand" / "veravia-youtube-watermark-150x150.png"
MAX_DURATION_SECONDS = 30.0

FILTER_PRESETS: dict[str, str] = {
    "natural": "eq=contrast=1.02:brightness=0.00:saturation=1.00",
    "warm_film": "eq=contrast=1.04:brightness=0.01:saturation=0.88,colorbalance=rs=0.05:gs=0.02:bs=-0.04",
    "coastal_mute": "eq=contrast=0.98:brightness=0.02:saturation=0.78,colorbalance=rs=0.02:gs=0.03:bs=0.03",
    "bw": "hue=s=0,eq=contrast=1.10:brightness=0.02",
}


def safe_slug(raw: str) -> str:
    cleaned = re.sub(r"[^a-z0-9-]+", "-", raw.lower()).strip("-")
    return cleaned[:64] or "veravia-reel"


def resolve_repo_file(raw_path: str) -> Path:
    candidate = Path(raw_path)
    if not candidate.is_absolute():
        candidate = (REPO_ROOT / candidate).resolve()
    else:
        candidate = candidate.resolve()
    if REPO_ROOT.resolve() not in candidate.parents and candidate != REPO_ROOT.resolve():
        raise ValueError(f"Path outside repository is not allowed: {raw_path}")
    if not candidate.is_file():
        raise FileNotFoundError(f"Media file not found: {raw_path}")
    return candidate


def load_georgia_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path("C:/Windows/Fonts/georgia.ttf"),
        Path("C:/Windows/Fonts/times.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"),
    ]
    for p in candidates:
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def load_arial_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf"),
        Path("C:/Windows/Fonts/arial.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ]
    for p in candidates:
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: Any, max_width: int) -> list[str]:
    words = text.split()
    if not words:
        return []
    lines: list[str] = []
    cur = words[0]
    for w in words[1:]:
        trial = f"{cur} {w}"
        box = draw.textbbox((0, 0), trial, font=font)
        if (box[2] - box[0]) <= max_width:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def build_overlay_png(
    out_path: Path,
    width: int,
    height: int,
    text: str,
    eyebrow: str,
    show_card: bool,
    show_watermark: bool,
) -> None:
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    if text.strip():
        font = load_georgia_font(54)
        eye_font = load_arial_font(22)
        max_w = int(width * 0.78)
        lines = wrap_text(draw, text.strip(), font, max_w)
        line_h = 68
        text_h = len(lines) * line_h
        eye_h = 38 if eyebrow.strip() else 0
        total_h = eye_h + text_h

        center_y = int(height * 0.64)
        top_y = center_y - total_h // 2

        if show_card:
            pad_x, pad_y = 42, 28
            card_box = (
                int(width * 0.08),
                top_y - pad_y,
                int(width * 0.92),
                top_y + total_h + pad_y,
            )
            draw.rounded_rectangle(
                card_box,
                radius=20,
                fill=(35, 36, 38, 138),
                outline=(246, 243, 238, 48),
                width=2,
            )

        y = top_y
        if eyebrow.strip():
            eye = eyebrow.strip().upper()
            bbox = draw.textbbox((0, 0), eye, font=eye_font)
            ew = bbox[2] - bbox[0]
            draw.text(((width - ew) // 2, y), eye, font=eye_font, fill=(215, 196, 176, 245))
            y += eye_h

        for line in lines:
            bbox = draw.textbbox((0, 0), line, font=font)
            lw = bbox[2] - bbox[0]
            draw.text(((width - lw) // 2, y), line, font=font, fill=(246, 243, 238, 255))
            y += line_h

    if show_watermark and WATERMARK_PATH.exists():
        wm = Image.open(WATERMARK_PATH).convert("RGBA")
        wm_size = 92
        wm = wm.resize((wm_size, wm_size), Image.Resampling.LANCZOS)
        # Apply ~78% opacity preserving transparency
        alpha = wm.getchannel("A").point(lambda a: int(a * 0.78))
        wm.putalpha(alpha)
        x_pos = width - wm_size - 48
        y_pos = height - wm_size - 210  # above IG caption safe zone
        canvas.alpha_composite(wm, (x_pos, y_pos))

    canvas.save(out_path, "PNG")


def render_recipe(recipe: dict[str, Any]) -> dict[str, Any]:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    slug = safe_slug(str(recipe.get("slug") or recipe.get("title") or "veravia-reel"))
    width = int(recipe.get("width") or 1080)
    height = int(recipe.get("height") or 1920)
    fps = int(recipe.get("fps") or 24)
    preset_key = str(recipe.get("filter_preset") or "warm_film")
    grade_filter = FILTER_PRESETS.get(preset_key, FILTER_PRESETS["natural"])
    show_card = bool(recipe.get("show_overlay_card", True))
    show_wm = bool(recipe.get("show_watermark", True))
    eyebrow = str(recipe.get("location_label") or "")

    clips = recipe.get("clips") or []
    if not clips:
        raise ValueError("Recipe must include at least one clip.")

    POSTS_DIR.mkdir(parents=True, exist_ok=True)
    output_path = POSTS_DIR / f"{slug}.mp4"

    total_duration = 0.0
    normalized_clips: list[dict[str, Any]] = []
    for c in clips:
        dur = float(c.get("duration_sec") or 4.0)
        if dur <= 0:
            continue
        remaining = MAX_DURATION_SECONDS - total_duration
        if remaining <= 0.05:
            break
        dur = min(dur, remaining)
        total_duration += dur
        normalized_clips.append(
            {
                "path": resolve_repo_file(str(c["path"])),
                "start_sec": max(0.0, float(c.get("start_sec") or 0.0)),
                "duration_sec": dur,
                "overlay_text": str(c.get("overlay_text") or ""),
            }
        )

    if not normalized_clips:
        raise ValueError("No valid clip durations found.")

    with tempfile.TemporaryDirectory(prefix="veravia-reel-") as tmpdir:
        tmp = Path(tmpdir)
        segment_paths: list[Path] = []

        for idx, clip in enumerate(normalized_clips):
            overlay_png = tmp / f"overlay_{idx}.png"
            build_overlay_png(
                overlay_png,
                width,
                height,
                clip["overlay_text"],
                eyebrow if idx == 0 else "",
                show_card,
                show_wm,
            )

            seg_out = tmp / f"seg_{idx}.mp4"
            vf = (
                f"[0:v]scale={width}:{height}:force_original_aspect_ratio=increase,"
                f"crop={width}:{height},fps={fps},format=yuv420p,{grade_filter}[bg];"
                f"[bg][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
            )
            cmd = [
                ffmpeg,
                "-y",
                "-ss",
                f"{clip['start_sec']:.3f}",
                "-t",
                f"{clip['duration_sec']:.3f}",
                "-i",
                str(clip["path"]),
                "-loop",
                "1",
                "-t",
                f"{clip['duration_sec']:.3f}",
                "-i",
                str(overlay_png),
                "-filter_complex",
                vf,
                "-map",
                "[v]",
                "-an",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "22",
                "-movflags",
                "+faststart",
                str(seg_out),
            ]
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            segment_paths.append(seg_out)

        concat_file = tmp / "concat.txt"
        concat_lines = [f"file '{p.as_posix()}'" for p in segment_paths]
        concat_file.write_text("\n".join(concat_lines), encoding="utf-8")

        audio_raw = str(recipe.get("audio_path") or "").strip()
        if audio_raw:
            audio_file = resolve_repo_file(audio_raw)
            fade_start = max(0.0, total_duration - 1.5)
            cmd = [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_file),
                "-i",
                str(audio_file),
                "-t",
                f"{total_duration:.3f}",
                "-af",
                f"afade=t=out:st={fade_start:.2f}:d=1.5",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "160k",
                "-shortest",
                "-movflags",
                "+faststart",
                str(output_path),
            ]
        else:
            cmd = [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_file),
                "-c:v",
                "copy",
                "-movflags",
                "+faststart",
                str(output_path),
            ]

        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    return {
        "ok": True,
        "outputFile": output_path.name,
        "outputPath": f"assets/posts/{output_path.name}",
        "durationSec": round(total_duration, 2),
        "bytes": output_path.stat().st_size,
        "clipsUsed": len(normalized_clips),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Render a VERAVIA MP4 Reel from a JSON recipe.")
    parser.add_argument("--recipe", required=True, help="Path to JSON recipe file")
    args = parser.parse_args()

    try:
        recipe_path = Path(args.recipe)
        recipe = json.loads(recipe_path.read_text(encoding="utf-8"))
        result = render_recipe(recipe)
        print(json.dumps(result))
        return 0
    except subprocess.CalledProcessError as exc:
        err = (exc.stderr or b"").decode("utf-8", errors="replace")[-500:]
        print(json.dumps({"ok": False, "error": f"FFmpeg failed: {err}"}))
        return 1
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        return 1


if __name__ == "__main__":
    sys.exit(main())
