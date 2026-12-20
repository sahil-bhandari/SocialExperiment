#!/usr/bin/env python3
"""Instagram metadata and reach optimisation generator for KANNIVIA.

Generates restrained, place-led editorial captions, <=5 relevant hashtags,
location tags, descriptive alt text, format recommendations, and caption
variants for testing. Never promises viral reach or guaranteed engagement.
"""
from __future__ import annotations

import re
from typing import Any

MAX_HASHTAGS = 5


def _clean_tag(raw: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9]", "", raw)
    return f"#{cleaned}" if cleaned else ""


def build_hashtags(meta: dict[str, Any], limit: int = MAX_HASHTAGS) -> list[str]:
    cap = min(max(1, limit), MAX_HASHTAGS)
    candidates = [
        "Kannivia",
        str(meta.get("location", "")),
        str(meta.get("country", "")),
        "TravelJournal",
        "CulturalGeography",
        "Architecture",
        "PlaceStories",
    ]
    tags: list[str] = []
    seen: set[str] = set()
    for item in candidates:
        if item.strip().lower() in {"global", "general", "unspecified"}:
            continue
        tag = _clean_tag(item)
        if tag and tag.lower() not in seen:
            seen.add(tag.lower())
            tags.append(tag)
        if len(tags) >= cap:
            break
    return tags


def recommend_format(meta: dict[str, Any]) -> str:
    story_type = str(meta.get("story_type", "")).lower()
    media = meta.get("media_files") or []
    if any(str(m).lower().endswith((".mp4", ".mov")) for m in media):
        return "reel_1080x1920"
    if len(media) > 1 or story_type in {"feature", "photo_essay", "guide"}:
        return "carousel_1080x1350"
    return "portrait_image_1080x1350"


def recommend_location_tag(meta: dict[str, Any]) -> str:
    location = str(meta.get("location", "")).strip()
    country = str(meta.get("country", "")).strip()
    if country.lower() in {"global", "general", "unspecified"}:
        country = ""
    if location.lower() in {"global", "general", "unspecified"}:
        location = ""
    if location and country and location.lower() != country.lower():
        return f"{location}, {country}"
    return location or country


def build_search_keywords(meta: dict[str, Any]) -> list[str]:
    location = str(meta.get("location", "")).strip()
    country = str(meta.get("country", "")).strip()
    region = str(meta.get("region", "")).strip()
    story_type = str(meta.get("story_type", "dispatch")).strip()
    raw = [
        f"{location} architecture and landscape" if location else "architecture and landscape",
        f"{country} travel journal" if country else "independent travel journal",
        f"{region} cultural geography" if region else "cultural geography",
        f"place-led {story_type}",
        "quiet places and spatial history",
    ]
    return [kw for kw in raw if kw.strip()]


def build_alt_text(meta: dict[str, Any]) -> str:
    existing = str(meta.get("alt_text", "")).strip()
    if existing:
        return existing
    loc = recommend_location_tag(meta)
    title = str(meta.get("title", "KANNIVIA dispatch")).strip()
    return f"Place-focused editorial visual for '{title}'" + (f" in {loc}." if loc else ".")


def build_caption_variants(meta: dict[str, Any], hashtags: list[str] | None = None) -> dict[str, str]:
    title = str(meta.get("title", "")).strip()
    summary = str(meta.get("summary", "")).strip()
    loc = recommend_location_tag(meta)
    disclosure = str(meta.get("disclosure_text", "")).strip()
    tags = " ".join((hashtags if hashtags is not None else build_hashtags(meta))[:MAX_HASHTAGS])
    cta = "Save this note for your reading list, or share it with someone who notices the details of a place."
    disclosure_block = f"\n\n{disclosure}" if disclosure else ""

    editorial_hook = (
        f"{title}\n\n"
        f"{summary}\n\n"
        f"{cta}\n\n"
        f"Read the full dispatch via the link in bio.{disclosure_block}\n\n"
        f"{tags}"
    ).strip()

    place_detail = (
        f"Every place holds details easy to miss on a hurried route"
        + (f" — starting here in {loc}." if loc else ".")
        + f"\n\n{summary}\n\n"
        f"Read the source-noted entry via the link in bio. Save for reference.{disclosure_block}\n\n"
        f"{tags}"
    ).strip()

    short_dispatch = (
        f"{title}\n\n"
        f"{summary}\n\n"
        f"Read more via the link in bio.{disclosure_block}\n\n"
        f"{tags}"
    ).strip()

    return {
        "editorial_hook": editorial_hook,
        "place_detail": place_detail,
        "short_dispatch": short_dispatch,
    }


def build_instagram_metadata(meta: dict[str, Any]) -> dict[str, Any]:
    hashtags = build_hashtags(meta, limit=MAX_HASHTAGS)
    variants = build_caption_variants(meta, hashtags=hashtags)
    return {
        "hook": str(meta.get("title", "")).strip(),
        "recommended_format": recommend_format(meta),
        "location_tag": recommend_location_tag(meta),
        "search_keywords": build_search_keywords(meta),
        "hashtags": hashtags,
        "hashtag_count": len(hashtags),
        "alt_text": build_alt_text(meta),
        "cta": "Save this note for your reading list, or share it with someone who notices the details of a place.",
        "caption_variants": variants,
        "default_caption": variants["editorial_hook"],
        "reach_note": "Metadata supports discoverability and clarity; reach and engagement are never guaranteed.",
    }
