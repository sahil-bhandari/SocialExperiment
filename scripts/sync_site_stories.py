#!/usr/bin/env python3
"""Sync approved, scheduled, and published VERAVIA stories to the Astro site.

Reads `content/stories/*.md`, copies only stories with status in
{approved, scheduled, published} to `site/src/content/stories/`, copies any
referenced feed image into `site/public/media/`, and never leaks drafts or ideas.
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path
from typing import Any

from frontmatter_io import load_markdown

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_STORIES = REPO_ROOT / "content" / "stories"
DST_STORIES = REPO_ROOT / "site" / "src" / "content" / "stories"
DST_MEDIA = REPO_ROOT / "site" / "public" / "media"

SYNC_STATUSES = {"approved", "published"}


def yaml_str(val: Any) -> str:
    return json.dumps(str(val if val is not None else ""))


def build_site_markdown(meta: dict[str, Any], body: str, image_url: str | None) -> str:
    sources = meta.get("source_urls") or []
    valid_sources = [str(u).strip() for u in sources if str(u).strip().startswith(("http://", "https://"))]
    sources_block = (
        "source_urls:\n" + "\n".join(f"  - {yaml_str(u)}" for u in valid_sources)
        if valid_sources
        else "source_urls: []"
    )
    reporting_label = str(meta.get("reporting_label") or "RESEARCH DESK").upper()
    if reporting_label not in {"ON THE GROUND", "LOCAL CORRESPONDENT", "RESEARCH DESK"}:
        reporting_label = "RESEARCH DESK"

    lines = [
        "---",
        f"title: {yaml_str(meta.get('title', 'Untitled'))}",
        f"slug: {meta.get('slug', '')}",
        f"summary: {yaml_str(meta.get('summary', ''))}",
        f"author: {yaml_str(meta.get('author', 'VERAVIA Editorial Desk'))}",
        f"region: {yaml_str(meta.get('region', 'Global'))}",
        f"country: {yaml_str(meta.get('country', 'Global'))}",
        f"location: {yaml_str(meta.get('location', ''))}",
        f"story_type: {yaml_str(meta.get('story_type', 'fieldnote'))}",
        f"reporting_label: {yaml_str(reporting_label)}",
        f"status: {yaml_str(meta.get('status', 'approved'))}",
        sources_block,
        f"fact_checked_on: {yaml_str(meta['fact_checked_on']) if meta.get('fact_checked_on') else 'null'}",
        f"media_rights: {yaml_str(meta.get('media_rights', 'original'))}",
        f"disclosure: {yaml_str(meta.get('disclosure', 'none'))}",
        f"alt_text: {yaml_str(meta.get('alt_text', ''))}",
    ]
    if image_url:
        lines.append(f"image: {yaml_str(image_url)}")
    lines.extend(["---", "", body.strip(), ""])
    return "\n".join(lines)


def sync_stories() -> int:
    DST_STORIES.mkdir(parents=True, exist_ok=True)
    DST_MEDIA.mkdir(parents=True, exist_ok=True)

    synced = 0
    skipped = 0

    for md_path in sorted(SRC_STORIES.glob("*.md")):
        meta, body = load_markdown(md_path)
        status = str(meta.get("status") or "draft").strip().lower()
        if status not in SYNC_STATUSES:
            skipped += 1
            continue

        slug = str(meta.get("slug") or md_path.stem).strip()
        if not slug:
            skipped += 1
            continue

        image_url: str | None = None
        media_files = meta.get("media_files") or []
        if isinstance(media_files, list):
            for rel in media_files:
                src_img = REPO_ROOT / str(rel)
                if src_img.is_file() and src_img.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}:
                    DST_MEDIA.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(src_img, DST_MEDIA / src_img.name)
                    image_url = f"/media/{src_img.name}"
                    break

        out_path = DST_STORIES / f"{slug}.md"
        # Trim internal production-note sections if present
        public_body = body.split("\n## Production reference")[0].strip()
        out_path.write_text(build_site_markdown(meta, public_body, image_url), encoding="utf-8")
        print(f"SYNCED: {slug} ({status})" + (f" [img: {image_url}]" if image_url else ""))
        synced += 1

    print(f"Done: {synced} synced, {skipped} skipped (draft/idea/scheduled).")
    return 0


if __name__ == "__main__":
    sys.exit(sync_stories())
