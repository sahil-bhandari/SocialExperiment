#!/usr/bin/env python3
"""Deterministic pre-publication checks for KANNIVIA story Markdown files."""
from __future__ import annotations

import argparse
import re
import sys
from datetime import date
from pathlib import Path
from typing import Any

import yaml
try:
    from scripts.frontmatter_io import load_markdown
except ModuleNotFoundError:
    from frontmatter_io import load_markdown

PUBLISHABLE_STATES = {"approved", "scheduled", "published"}
VALID_STATES = {"idea", "research", "draft", "review", "approved", "scheduled", "published"}
VALID_RIGHTS = {"original", "licensed", "permission_granted"}
VALID_DISCLOSURES = {"none", "sponsored", "gifted", "affiliate", "mixed"}


def issue(level: str, path: Path, message: str) -> str:
    return f"{level}: {path}: {message}"


def audit_file(path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    notes: list[str] = []
    try:
        meta, body = load_markdown(path)
    except Exception as exc:  # malformed YAML/frontmatter
        return [issue("ERROR", path, f"could not parse frontmatter: {exc}")], notes

    status = str(meta.get("status", "draft")).lower()
    if status not in VALID_STATES:
        errors.append(issue("ERROR", path, f"unknown status '{status}'"))
        return errors, notes

    if status == "idea":
        notes.append(issue("INFO", path, "idea record skipped by publish-readiness checks"))
        return errors, notes

    required = ["title", "slug", "summary", "author", "region", "country", "reporting_label"]
    for key in required:
        if not str(meta.get(key, "")).strip():
            errors.append(issue("ERROR", path, f"missing required field: {key}"))

    title = str(meta.get("title", ""))
    if title and len(title) > 90:
        notes.append(issue("WARN", path, f"title is long ({len(title)} characters); consider <= 70-90"))

    summary = str(meta.get("summary", ""))
    if summary and len(summary) > 180:
        notes.append(issue("WARN", path, "summary is over 180 characters; shorten for a concise search snippet"))

    sources = meta.get("source_urls", [])
    if not isinstance(sources, list) or not sources:
        errors.append(issue("ERROR", path, "source_urls must be a non-empty list before review"))
    else:
        for url in sources:
            if not isinstance(url, str) or not re.match(r"^https?://", url.strip()):
                errors.append(issue("ERROR", path, f"source URL is not an http(s) URL: {url!r}"))

    checked = meta.get("fact_checked_on")
    if not checked:
        errors.append(issue("ERROR", path, "fact_checked_on is required for reviewed/publishable stories"))
    else:
        try:
            checked_date = date.fromisoformat(str(checked))
            if checked_date > date.today():
                errors.append(issue("ERROR", path, "fact_checked_on cannot be in the future"))
        except ValueError:
            errors.append(issue("ERROR", path, "fact_checked_on must use YYYY-MM-DD"))

    rights = str(meta.get("media_rights", ""))
    if rights not in VALID_RIGHTS:
        errors.append(issue("ERROR", path, f"media_rights must be one of {sorted(VALID_RIGHTS)}"))

    disclosure = str(meta.get("disclosure", ""))
    if disclosure not in VALID_DISCLOSURES:
        errors.append(issue("ERROR", path, f"disclosure must be one of {sorted(VALID_DISCLOSURES)}"))

    body = body.strip()
    if len(body.split()) < 250:
        notes.append(issue("WARN", path, "story body is under 250 words; ensure it is complete for its format"))
    if re.search(r"\b(TODO|TBD|INSERT SOURCE|PLACEHOLDER)\b", body, re.IGNORECASE):
        errors.append(issue("ERROR", path, "draft contains unresolved placeholder text"))

    if meta.get("reporting_label") == "ON THE GROUND" and not meta.get("reporter_visit_date"):
        errors.append(issue("ERROR", path, "ON THE GROUND requires reporter_visit_date (YYYY-MM-DD)"))

    if status in PUBLISHABLE_STATES:
        if not meta.get("alt_text"):
            errors.append(issue("ERROR", path, "alt_text is required before publishing"))
        channels = meta.get("publish_channels", [])
        if not isinstance(channels, list) or not channels:
            errors.append(issue("ERROR", path, "publish_channels must list at least one destination"))
        if disclosure != "none" and not meta.get("disclosure_text"):
            errors.append(issue("ERROR", path, "disclosure_text is required for sponsored/gifted/affiliate content"))

    words = re.findall(r"\b[\w-]+\b", body)
    sentences = [x for x in re.split(r"[.!?]+", body) if x.strip()]
    if words and sentences:
        avg_words = len(words) / len(sentences)
        notes.append(issue("INFO", path, f"Average sentence length: {avg_words:.1f} words (rough readability signal, not an editorial grade)"))

    return errors, notes


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--content", default="content/stories", help="Directory of Markdown stories")
    parser.add_argument("--report", default="reports/editorial-audit.md", help="Markdown report path")
    args = parser.parse_args()
    root = Path(args.content)
    files = sorted(root.rglob("*.md")) if root.exists() else []
    if not files:
        print(f"No Markdown stories found in {root}; nothing to audit.")
        return 0

    all_errors: list[str] = []
    all_notes: list[str] = []
    for path in files:
        errors, notes = audit_file(path)
        all_errors.extend(errors)
        all_notes.extend(notes)

    report_path = Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    lines = ["# KANNIVIA Editorial Audit", "", f"Files checked: {len(files)}", f"Errors: {len(all_errors)}", f"Notes: {len(all_notes)}", "", "## Errors"]
    lines += [f"- {x}" for x in all_errors] or ["- None"]
    lines += ["", "## Notes"]
    lines += [f"- {x}" for x in all_notes] or ["- None"]
    lines += ["", "Human editorial review is mandatory. This report does not establish factual truth."]
    report_path.write_text("\n".join(lines), encoding="utf-8")

    print("\n".join(lines))
    return 1 if all_errors else 0


if __name__ == "__main__":
    sys.exit(main())
