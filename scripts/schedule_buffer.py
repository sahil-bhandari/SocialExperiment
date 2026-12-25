#!/usr/bin/env python3
"""Queue approved social posts in Buffer after explicit human confirmation.

Dry-run is the default. This script never publishes drafts or stories whose status
is not exactly 'approved'. It appends successful Buffer post IDs to a local ledger
so repeated runs do not queue the same story/channel twice.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

try:
    from scripts.buffer_api import (
        BufferAPIError, create_post, get_channels, get_organizations,
        media_kind, upload_asset,
    )
except ModuleNotFoundError:
    from buffer_api import (
        BufferAPIError, create_post, get_channels, get_organizations,
        media_kind, upload_asset,
    )

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "reports" / "social-pack" / "social-pack.json"
LEDGER = ROOT / "data" / "buffer-scheduled.jsonl"


def load_ledger(path: Path) -> set[tuple[str, str]]:
    seen: set[tuple[str, str]] = set()
    if not path.exists():
        return seen
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            row = json.loads(line)
            seen.add((str(row.get("slug", "")), str(row.get("channel_id", ""))))
        except json.JSONDecodeError:
            continue
    return seen


def choose_organization(organizations: list[dict[str, Any]], requested: str | None) -> dict[str, Any]:
    if requested:
        matches = [x for x in organizations if x.get("id") == requested]
        if not matches:
            raise BufferAPIError(f"BUFFER_ORGANIZATION_ID {requested!r} was not returned by Buffer.")
        return matches[0]
    if len(organizations) == 1:
        return organizations[0]
    if not organizations:
        raise BufferAPIError("No Buffer organizations are available for this API key.")
    raise BufferAPIError("Multiple Buffer organizations found. Set BUFFER_ORGANIZATION_ID explicitly.")


def channel_for_service(channels: list[dict[str, Any]], service: str) -> dict[str, Any]:
    candidates = [ch for ch in channels if str(ch.get("service", "")).lower() == service.lower()]
    if not candidates:
        raise BufferAPIError(f"No Buffer channel connected for requested service {service!r}.")
    if len(candidates) > 1:
        names = ", ".join(f"{c.get('name') or c.get('displayName')} ({c['id']})" for c in candidates)
        raise BufferAPIError(f"More than one {service} channel exists. Add an explicit channel mapping; candidates: {names}")
    return candidates[0]


MAX_MEDIA_FILES = 4


def pick_assets(post: dict[str, Any]) -> list[dict[str, str]]:
    files = post.get("media_files") or []
    if len(files) > MAX_MEDIA_FILES:
        raise BufferAPIError(
            f"Post {post.get('slug')} has {len(files)} media_files; maximum supported per post is {MAX_MEDIA_FILES}."
        )
    resolved: list[dict[str, str]] = []
    for entry in files:
        path = (ROOT / str(entry)).resolve()
        if ROOT not in path.parents:
            raise BufferAPIError(f"Media path must stay inside the repository: {entry}")
        resolved.append({"path": str(path), "kind": media_kind(path)})
    return resolved


def pick_asset(post: dict[str, Any]) -> dict[str, str] | None:
    items = pick_assets(post)
    return items[0] if items else None


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", default=str(PACK))
    parser.add_argument("--ledger", default=str(LEDGER))
    parser.add_argument("--confirm", action="store_true", help="Actually upload media and add posts to Buffer queues")
    parser.add_argument("--force", action="store_true", help="Allow duplicate queue attempts; use carefully")
    parser.add_argument(
        "--notification",
        action="store_true",
        help="Send as Buffer mobile reminder notification (use when adding Instagram native audio in-app)",
    )
    args = parser.parse_args()

    pack_path = Path(args.pack)
    if not pack_path.exists():
        print(f"Social pack not found: {pack_path}. Run build_social_pack.py first.", file=sys.stderr)
        return 2
    pack = json.loads(pack_path.read_text(encoding="utf-8"))
    posts = pack.get("posts", [])
    if not posts:
        print("No approved posts found in the social pack.")
        return 0

    for post in posts:
        if post.get("status") != "approved_for_human_scheduling":
            raise SystemExit(f"Refusing non-approved social pack entry: {post.get('slug')}")

    if not args.confirm:
        print("DRY RUN - no Buffer API calls and no posts scheduled. Planned queue entries:")
        for post in posts:
            channels = post.get("publish_channels") or []
            media = post.get("media_files") or []
            for service in channels:
                print(f"  {post.get('slug')} -> {service} | media={media or 'none'} | {post.get('title')}")
        print("Review the pack, then rerun with --confirm to queue approved content.")
        return 0

    organizations = get_organizations()
    org = choose_organization(organizations, os.getenv("BUFFER_ORGANIZATION_ID"))
    channels = get_channels(org["id"])
    seen = load_ledger(Path(args.ledger))
    ledger_path = Path(args.ledger)
    ledger_path.parent.mkdir(parents=True, exist_ok=True)

    created = 0
    for post in posts:
        slug = str(post.get("slug", "")).strip()
        caption = str(post.get("caption", "")).strip()
        if not slug or not caption:
            print(f"Skipping entry with missing slug/caption: {post}", file=sys.stderr)
            continue
        for service in post.get("publish_channels") or []:
            channel = channel_for_service(channels, str(service))
            key = (slug, channel["id"])
            if key in seen and not args.force:
                print(f"SKIP duplicate: {slug} -> {service} ({channel['id']})")
                continue
            scheduling_type = "notification" if args.notification else "automatic"
            if str(channel.get("service", "")).lower() == "instagram" and str(channel.get("type", "")).lower() == "profile":
                scheduling_type = "notification"
            if post.get("audio_mode") == "instagram_native":
                scheduling_type = "notification"
            media_items = pick_assets(post)
            uploaded_assets: list[dict[str, str]] = []
            for media in media_items:
                asset = upload_asset(Path(media["path"]), org["id"])
                uploaded_assets.append({"kind": media["kind"], "id": asset["id"]})
            result = create_post(
                text=caption,
                channel_id=channel["id"],
                scheduling_type=scheduling_type,
                assets=uploaded_assets or None,
                service=str(service),
            )
            ledger_row = {
                "slug": slug,
                "channel_id": channel["id"],
                "service": service,
                "post_id": result.get("id"),
                "due_at": result.get("dueAt"),
                "created_at_utc": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(),
            }
            with ledger_path.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(ledger_row, ensure_ascii=False) + "\n")
            seen.add(key)
            created += 1
            print(f"QUEUED: {slug} -> {service}; Buffer post {result.get('id')}; due {result.get('dueAt')}")
    print(f"Finished. Successfully queued {created} post/channel item(s). Check Buffer and each social platform.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except BufferAPIError as exc:
        print(f"Buffer error: {exc}", file=sys.stderr)
        raise SystemExit(1)
