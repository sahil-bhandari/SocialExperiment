#!/usr/bin/env python3
"""Create platform-neutral post drafts for stories explicitly marked approved."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

try:
    from scripts.frontmatter_io import load_markdown
except ModuleNotFoundError:
    from frontmatter_io import load_markdown


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--content", default="content/stories")
    parser.add_argument("--out", default="reports/social-pack")
    args = parser.parse_args()

    source_dir = Path(args.content)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    packages = []

    for path in sorted(source_dir.rglob("*.md")):
        meta, body = load_markdown(path)
        if str(meta.get("status", "")).lower() != "approved":
            continue
        title = str(meta.get("title", "")).strip()
        summary = str(meta.get("summary", "")).strip()
        slug = str(meta.get("slug", path.stem)).strip()
        country = str(meta.get("country", "")).strip()
        region = str(meta.get("region", "")).strip()
        disclosure = str(meta.get("disclosure_text", "")).strip()
        caption = f"{title}\n\n{summary}\n\nRead the full story in KANNIVIA Journal."
        if disclosure:
            caption += f"\n\n{disclosure}"
        packages.append({
            "slug": slug,
            "title": title,
            "country": country,
            "region": region,
            "caption": caption,
            "alt_text": meta.get("alt_text", ""),
            "media_files": meta.get("media_files", []),
            "publish_channels": meta.get("publish_channels", []),
            "status": "approved_for_human_scheduling",
            "source_file": str(path),
        })

    payload = {"brand": "KANNIVIA", "human_approval_required": True, "posts": packages}
    (out_dir / "social-pack.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    for item in packages:
        safe = "".join(ch if ch.isalnum() or ch in "-_" else "-" for ch in item["slug"])
        (out_dir / f"{safe}.txt").write_text(item["caption"] + "\n", encoding="utf-8")
    print(f"Created {len(packages)} approved post package(s) in {out_dir}. No content was published.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
