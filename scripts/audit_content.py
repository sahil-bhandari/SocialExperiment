#!/usr/bin/env python3
"""Deterministic copyright, editorial, rights, and pre-publication checks for KANNIVIA.

Zero similarity matches in this tool do NOT constitute legal copyright clearance.
Human editorial and rights review is mandatory before any file can be approved.
"""
from __future__ import annotations

import argparse
import csv
import re
import struct
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from typing import Any

try:
    from scripts.frontmatter_io import load_markdown
except ModuleNotFoundError:
    from frontmatter_io import load_markdown

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_REGISTER = ROOT / "rights" / "asset-register.csv"

WORKFLOW_ORDER = [
    "draft",
    "audit_passed",
    "awaiting_approval",
    "approved",
    "scheduled",
    "published",
]
PUBLISHABLE_STATES = {"approved", "scheduled", "published"}
GATE_STATES = {"audit_passed", "awaiting_approval", "approved", "scheduled", "published"}
VALID_STATES = {
    "idea",
    "research",
    "draft",
    "review",
    "audit_passed",
    "awaiting_approval",
    "approved",
    "scheduled",
    "published",
}
VALID_RIGHTS = {"original", "licensed", "permission_granted", "ai_generated_review_required"}
VALID_DISCLOSURES = {"none", "sponsored", "gifted", "affiliate", "mixed"}

PROHIBITED_SLOGANS = [
    "belong anywhere",
    "live there",
    "don't leave home without it",
    "dont leave home without it",
    "incredible india",
    "just do it",
    "your world awaits",
    "the world is yours",
    "travel more worry less",
]

PERSONALITY_PROFILE_PATTERNS = [
    r"\binterview with\b",
    r"\bin conversation with\b",
    r"\bmeet the (founder|owner|chef|artist|guide|vendor|local)\b",
    r"\bprofile of [A-Z][a-z]+ [A-Z][a-z]+",
    r"\bbiography of\b",
    r"\bq&a with\b",
]

ENGAGEMENT_BAIT_PATTERNS = [
    r"\blike and share\b",
    r"\btag a friend\b",
    r"\bdouble tap\b",
    r"\bcomment below if you agree\b",
    r"\bdrop a .+ in the comments\b",
    r"\bfollow for more\b",
]

VIRAL_GUARANTEE_PATTERNS = [
    r"\bguaranteed viral\b",
    r"\bwill go viral\b",
    r"\bguaranteed reach\b",
    r"\bguaranteed engagement\b",
    r"\b100% viral\b",
]

COMMON_TYPOS = {
    "teh": "the",
    "recieve": "receive",
    "seperate": "separate",
    "occured": "occurred",
    "definately": "definitely",
    "accomodation": "accommodation",
    "travelling": "traveling (check house style consistency)",
    "qbout": "about",
}

LEGAL_CLEARANCE_DISCLAIMER = (
    "IMPORTANT: Zero matches in similarity/plagiarism checks do NOT mean content is "
    "legally copyright-cleared. Human editorial and legal/rights review is mandatory."
)


def issue(level: str, path: Path, message: str) -> str:
    return f"{level}: {path}: {message}"


def normalize_words(text: str) -> list[str]:
    clean = re.sub(r"https?://\S+", " ", text.lower())
    clean = re.sub(r"[#*_`>\[\]()\"'.,;:!?/\\—–-]", " ", clean)
    return [w for w in clean.split() if len(w) > 0]


def make_ngrams(words: list[str], n: int = 7) -> set[tuple[str, ...]]:
    if len(words) < n:
        return set()
    return {tuple(words[i : i + n]) for i in range(len(words) - n + 1)}


def load_asset_register(register_path: Path | None = None) -> dict[str, dict[str, str]]:
    path = register_path or DEFAULT_REGISTER
    records: dict[str, dict[str, str]] = {}
    if not path.exists():
        return records
    with path.open(newline="", encoding="utf-8-sig") as fh:
        for row in csv.DictReader(fh):
            key = (row.get("filename") or "").strip().replace("\\", "/")
            if key:
                records[key] = {k.strip(): (v or "").strip() for k, v in row.items()}
    return records


def read_image_dimensions(path: Path) -> tuple[int, int] | None:
    """Read PNG or JPEG pixel dimensions using stdlib only."""
    try:
        data = path.read_bytes()
    except OSError:
        return None
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 24:
        width, height = struct.unpack(">II", data[16:24])
        return width, height
    if data.startswith(b"\xff\xd8"):
        idx = 2
        while idx < len(data) - 9:
            if data[idx] != 0xFF:
                idx += 1
                continue
            marker = data[idx + 1]
            if marker in (0xC0, 0xC1, 0xC2):
                height, width = struct.unpack(">HH", data[idx + 5 : idx + 9])
                return width, height
            if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
                idx += 2
                continue
            seg_len = struct.unpack(">H", data[idx + 2 : idx + 4])[0]
            idx += 2 + seg_len
    return None


def validate_media_entry(
    media_rel: str,
    path: Path,
    register: dict[str, dict[str, str]],
    status: str,
    root: Path = ROOT,
) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    notes: list[str] = []
    norm = media_rel.strip().replace("\\", "/")
    entry = register.get(norm)
    if not entry:
        msg = f"media asset '{norm}' is missing from rights/asset-register.csv"
        if status in GATE_STATES or status == "draft":
            errors.append(issue("ERROR", path, msg))
        else:
            notes.append(issue("WARN", path, msg))
        return errors, notes

    for req_col in (
        "asset_type",
        "creator_or_rights_holder",
        "original_source_url",
        "licence_type",
        "licence_documentation",
        "permitted_commercial_use",
        "permitted_social_media_use",
        "verification_date",
    ):
        if not entry.get(req_col):
            errors.append(issue("ERROR", path, f"asset register entry '{norm}' missing required field '{req_col}'"))

    comm = entry.get("permitted_commercial_use", "").lower()
    social = entry.get("permitted_social_media_use", "").lower()
    if comm == "no":
        errors.append(issue("ERROR", path, f"asset '{norm}' is NOT permitted for commercial use"))
    if social == "no":
        errors.append(issue("ERROR", path, f"asset '{norm}' is NOT permitted for social media use"))
    if "pending" in comm or "pending" in social:
        msg = f"asset '{norm}' has pending owner/legal rights review in asset register"
        if status in PUBLISHABLE_STATES:
            errors.append(issue("ERROR", path, msg))
        else:
            notes.append(issue("WARN", path, msg))

    abs_media = (root / norm).resolve()
    if abs_media.exists():
        suffix = abs_media.suffix.lower()
        if suffix in {".png", ".jpg", ".jpeg"}:
            dims = read_image_dimensions(abs_media)
            if dims:
                w, h = dims
                ratio = w / h if h else 0
                if abs(ratio - (1080 / 1350)) <= 0.03:
                    notes.append(issue("INFO", path, f"image '{norm}' matches 4:5 portrait feed ratio ({w}x{h})"))
                else:
                    notes.append(issue("WARN", path, f"image '{norm}' is {w}x{h}; recommended Instagram feed portrait is 1080x1350 (4:5)"))
        elif suffix in {".mp4", ".mov"}:
            notes.append(issue("INFO", path, f"video '{norm}' present; confirm 1080x1920 vertical (9:16) export before Reel publishing"))
    else:
        msg = f"referenced media file does not exist yet: '{norm}'"
        if status in GATE_STATES:
            errors.append(issue("ERROR", path, msg))
        else:
            notes.append(issue("WARN", path, msg))
    return errors, notes


def check_editorial_and_originality(path: Path, meta: dict[str, Any], body: str, status: str) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    notes: list[str] = []
    combined = f"{meta.get('title', '')}\n{meta.get('summary', '')}\n{body}"
    low = combined.lower()

    # 1. Repeated 4-word phrases within the same document
    words = normalize_words(body)
    if len(words) >= 20:
        fourgrams = Counter(tuple(words[i : i + 4]) for i in range(len(words) - 3))
        repeated = [" ".join(k) for k, v in fourgrams.items() if v >= 3]
        if repeated:
            sample = ", ".join(repeated[:3])
            notes.append(issue("WARN", path, f"repeated internal wording detected (>=3x): {sample}"))

    # 2. Trademark-like slogans & confusing brand references
    for slogan in PROHIBITED_SLOGANS:
        if slogan in low:
            errors.append(issue("ERROR", path, f"potential third-party/trademark slogan detected: '{slogan}'"))
    if "kannivia®" in low or "kannivia ®" in low:
        errors.append(issue("ERROR", path, "do not use ® with KANNIVIA until trademark registration is complete"))

    # 3. Places-not-people editorial compliance
    for pat in PERSONALITY_PROFILE_PATTERNS:
        if re.search(pat, combined, re.IGNORECASE):
            errors.append(issue("ERROR", path, f"editorial policy violation (places, not people): matched '{pat}'"))

    # 4. Engagement bait & viral guarantees
    for pat in ENGAGEMENT_BAIT_PATTERNS:
        if re.search(pat, combined, re.IGNORECASE):
            errors.append(issue("ERROR", path, f"engagement bait detected: matched '{pat}'"))
    for pat in VIRAL_GUARANTEE_PATTERNS:
        if re.search(pat, combined, re.IGNORECASE):
            errors.append(issue("ERROR", path, f"unsupported viral/reach guarantee detected: matched '{pat}'"))

    # 5. Unverified quotations (>=6 words inside quotes)
    quotes = re.findall(r'["“]([^"”]{25,})["”]', body)
    if quotes:
        notes.append(issue("WARN", path, f"found {len(quotes)} quoted passage(s); verify exact attribution and primary source before approval"))

    # 6. Historical/factual claims requiring sources
    years = re.findall(r"\b(1[0-9]{3}|20[0-2][0-9])\b", body)
    numeric_claims = re.findall(r"\b\d+(?:\.\d+)?%|\₹\s?\d+|\$\s?\d+", body)
    sources = meta.get("source_urls", [])
    if (years or numeric_claims) and not sources:
        errors.append(issue("ERROR", path, "historical/factual claims found without source_urls attribution"))

    # 7. AI-generated content human review gate
    if meta.get("ai_generated") or meta.get("ai_assisted"):
        if not meta.get("human_editor_reviewed_on"):
            msg = "AI-generated/assisted content requires human_editor_reviewed_on (YYYY-MM-DD) before approval"
            if status in GATE_STATES:
                errors.append(issue("ERROR", path, msg))
            else:
                notes.append(issue("WARN", path, msg))

    # 8. Font/music/illustration optional licence fields
    for lic_key in ("font_rights", "music_rights", "illustration_rights"):
        val = meta.get(lic_key)
        if val is not None and str(val).lower() not in {"original", "licensed", "permission_granted", "none", "system_fonts"}:
            errors.append(issue("ERROR", path, f"unverified {lic_key} value: {val!r}"))

    # 9. Spelling quick check
    body_word_set = set(re.findall(r"\b[a-z]+\b", low))
    for bad, hint in COMMON_TYPOS.items():
        if bad in body_word_set:
            notes.append(issue("WARN", path, f"possible typo '{bad}' -> consider '{hint}'"))

    # 10. Readability signal
    sentences = [x for x in re.split(r"[.!?]+", body.strip()) if x.strip()]
    if words and sentences:
        avg_words = len(words) / len(sentences)
        if avg_words > 26:
            notes.append(issue("WARN", path, f"Average sentence length is high ({avg_words:.1f} words); tighten for editorial clarity"))
        else:
            notes.append(issue("INFO", path, f"Average sentence length: {avg_words:.1f} words (rough readability signal, not an editorial grade)"))

    return errors, notes


def check_corpus_similarity(files: list[Path]) -> list[str]:
    """Detect exact duplicated 7-word passages across KANNIVIA articles."""
    warnings: list[str] = []
    shingles: dict[Path, set[tuple[str, ...]]] = {}
    for path in files:
        try:
            meta, body = load_markdown(path)
        except Exception:
            continue
        if str(meta.get("status", "draft")).lower() == "idea":
            continue
        shingles[path] = make_ngrams(normalize_words(body), n=7)

    paths = sorted(shingles.keys())
    for i in range(len(paths)):
        for j in range(i + 1, len(paths)):
            a, b = paths[i], paths[j]
            sa, sb = shingles[a], shingles[b]
            if not sa or not sb:
                continue
            overlap = sa & sb
            union = sa | sb
            jaccard = len(overlap) / len(union) if union else 0.0
            if overlap:
                sample = " ".join(sorted(overlap)[0])
                warnings.append(
                    issue(
                        "WARN",
                        a,
                        f"shared 7+ word phrase with {b.name} (jaccard={jaccard:.2f}): '{sample}'",
                    )
                )
            if jaccard >= 0.35:
                warnings.append(
                    issue(
                        "ERROR",
                        a,
                        f"high textual similarity with {b.name} (jaccard={jaccard:.2f}); rewrite for originality",
                    )
                )
    return warnings


def audit_file(
    path: Path,
    register_path: Path | None = None,
    repo_root: Path | None = None,
) -> tuple[list[str], list[str]]:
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

    # Media asset register & dimensions check
    register = load_asset_register(register_path)
    root = repo_root or ROOT
    media_files = meta.get("media_files") or []
    if isinstance(media_files, list):
        for media_rel in media_files:
            m_errs, m_notes = validate_media_entry(str(media_rel), path, register, status, root=root)
            errors.extend(m_errs)
            notes.extend(m_notes)

    # Editorial, originality, brand, copyright, spelling & readability checks
    e_errs, e_notes = check_editorial_and_originality(path, meta, body, status)
    errors.extend(e_errs)
    notes.extend(e_notes)

    if status in PUBLISHABLE_STATES:
        if not meta.get("alt_text"):
            errors.append(issue("ERROR", path, "alt_text is required before publishing"))
        channels = meta.get("publish_channels", [])
        if not isinstance(channels, list) or not channels:
            errors.append(issue("ERROR", path, "publish_channels must list at least one destination"))
        if disclosure != "none" and not meta.get("disclosure_text"):
            errors.append(issue("ERROR", path, "disclosure_text is required for sponsored/gifted/affiliate content"))
        if not meta.get("human_approved_by"):
            errors.append(issue("ERROR", path, "human_approved_by is required for approved/scheduled/published status"))

    return errors, notes


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--content", default="content/stories", help="Directory of Markdown stories")
    parser.add_argument("--report", default="reports/editorial-audit.md", help="Markdown report path")
    parser.add_argument("--register", default=str(DEFAULT_REGISTER), help="Path to asset-register.csv")
    args = parser.parse_args()
    root = Path(args.content)
    files = sorted(root.rglob("*.md")) if root.exists() else []
    if not files:
        print(f"No Markdown stories found in {root}; nothing to audit.")
        return 0

    all_errors: list[str] = []
    all_notes: list[str] = []
    reg_path = Path(args.register)
    for path in files:
        errors, notes = audit_file(path, register_path=reg_path)
        all_errors.extend(errors)
        all_notes.extend(notes)

    for msg in check_corpus_similarity(files):
        if msg.startswith("ERROR:"):
            all_errors.append(msg)
        else:
            all_notes.append(msg)

    report_path = Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "# KANNIVIA Editorial & Copyright Audit",
        "",
        f"Files checked: {len(files)}",
        f"Errors: {len(all_errors)}",
        f"Notes: {len(all_notes)}",
        "",
        f"> {LEGAL_CLEARANCE_DISCLAIMER}",
        "",
        "## Errors",
    ]
    lines += [f"- {x}" for x in all_errors] or ["- None"]
    lines += ["", "## Notes"]
    lines += [f"- {x}" for x in all_notes] or ["- None"]
    lines += [
        "",
        "Workflow lifecycle: `draft -> audit_passed -> awaiting_approval -> approved -> scheduled -> published`.",
        "Human editorial review is mandatory. This report does not establish factual truth or legal clearance.",
    ]
    report_path.write_text("\n".join(lines), encoding="utf-8")

    print("\n".join(lines))
    return 1 if all_errors else 0


if __name__ == "__main__":
    sys.exit(main())
