#!/usr/bin/env python3
"""Generate weekly performance reports from actual Instagram Insights logs.

Never invents missing metrics. Blank or missing values are ignored in sums
and shown as N/A rather than assumed zero when absent.
"""
from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from pathlib import Path

REQUIRED_COLUMNS = [
    "post_id",
    "publication_date",
    "format",
    "topic",
    "reach",
    "non_follower_reach",
    "views",
    "avg_watch_seconds",
    "likes",
    "comments",
    "saves",
    "shares",
    "profile_visits",
    "follower_conversions",
    "website_clicks",
    "hashtags",
    "caption_variant",
]

NUMERIC_FIELDS = [
    "reach",
    "non_follower_reach",
    "views",
    "avg_watch_seconds",
    "likes",
    "comments",
    "saves",
    "shares",
    "profile_visits",
    "follower_conversions",
    "website_clicks",
]


def parse_optional_float(raw: str | None) -> float | None:
    if raw is None:
        return None
    val = str(raw).strip()
    if not val:
        return None
    try:
        num = float(val)
        return max(0.0, num)
    except ValueError:
        return None


def load_rows(csv_path: Path) -> list[dict[str, str]]:
    if not csv_path.exists():
        return []
    with csv_path.open(newline="", encoding="utf-8-sig") as fh:
        return list(csv.DictReader(fh))


def _aggregate_by(rows: list[dict[str, str]], key_field: str) -> list[dict[str, float | int | str]]:
    buckets: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    counts: dict[str, int] = defaultdict(int)
    for row in rows:
        label = (row.get(key_field) or "unspecified").strip() or "unspecified"
        counts[label] += 1
        for metric in ("reach", "non_follower_reach", "views", "saves", "shares", "website_clicks", "follower_conversions"):
            val = parse_optional_float(row.get(metric))
            if val is not None:
                buckets[label][metric] += val
    summary: list[dict[str, float | int | str]] = []
    for label, m in buckets.items():
        reach = m.get("reach", 0.0)
        save_share_rate = ((m.get("saves", 0.0) + m.get("shares", 0.0)) / reach) if reach > 0 else None
        summary.append({
            "label": label,
            "posts": counts[label],
            "reach": m.get("reach", 0.0),
            "saves": m.get("saves", 0.0),
            "shares": m.get("shares", 0.0),
            "website_clicks": m.get("website_clicks", 0.0),
            "save_share_rate": save_share_rate if save_share_rate is not None else -1.0,
        })
    summary.sort(key=lambda r: (float(r["save_share_rate"]), float(r["reach"])), reverse=True)
    return summary


def generate_report(rows: list[dict[str, str]]) -> str:
    lines = [
        "# KANNIVIA Weekly Performance Report",
        "",
        "Uses actual recorded platform Insights rows only. Missing metrics are never invented.",
        "",
    ]
    if not rows:
        lines += [
            "No published post performance rows recorded yet in `data/post-performance.csv`.",
            "",
            "Populate rows from actual Instagram Insights exports after posts go live.",
        ]
        return "\n".join(lines) + "\n"

    lines += [f"Posts analysed: {len(rows)}", ""]
    for heading, field in (
        ("By topic", "topic"),
        ("By format", "format"),
        ("By caption variant", "caption_variant"),
    ):
        lines += [
            f"## {heading}",
            "",
            f"| {heading.replace('By ', '').title()} | Posts | Reach | Saves | Shares | Site clicks | (Saves+Shares)/Reach |",
            "|---|---:|---:|---:|---:|---:|---:|",
        ]
        for row in _aggregate_by(rows, field):
            rate = row["save_share_rate"]
            rate_str = f"{rate:.1%}" if float(rate) >= 0 else "N/A"
            lines.append(
                f"| {row['label']} | {row['posts']} | {row['reach']:.0f} | "
                f"{row['saves']:.0f} | {row['shares']:.0f} | {row['website_clicks']:.0f} | {rate_str} |"
            )
        lines.append("")

    lines += [
        "## Interpretation note",
        "- Review at least 4-8 weeks of actual data before shifting editorial direction.",
        "- Small sample sizes do not establish reliable audience preference.",
        "- Never promise or optimize for guaranteed viral reach.",
    ]
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_file", nargs="?", default="data/post-performance.csv")
    parser.add_argument("--out", default="reports/weekly-performance.md")
    args = parser.parse_args()

    rows = load_rows(Path(args.csv_file))
    report = generate_report(rows)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(report, encoding="utf-8")
    print(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
