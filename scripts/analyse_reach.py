#!/usr/bin/env python3
"""Analyse anonymised, aggregate platform metrics by country and topic."""
from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from pathlib import Path


def as_int(row: dict[str, str], key: str) -> int:
    try:
        return max(0, int(float(row.get(key, "0") or 0)))
    except (TypeError, ValueError):
        return 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("csv_file", nargs="?", default="data_analytics_sample.csv")
    parser.add_argument("--out", default="reports/reach-review.md")
    args = parser.parse_args()
    path = Path(args.csv_file)
    if not path.exists():
        print(f"Analytics file not found: {path}")
        return 2

    groups: dict[tuple[str, str], dict[str, float]] = defaultdict(lambda: defaultdict(float))
    with path.open(newline="", encoding="utf-8-sig") as fh:
        for row in csv.DictReader(fh):
            key = ((row.get("country") or "unknown").strip(), (row.get("topic") or "unknown").strip())
            g = groups[key]
            for metric in ("views", "impressions", "saves", "shares", "profile_visits", "website_clicks"):
                g[metric] += as_int(row, metric)
            try:
                g["avg_watch_seconds_weighted"] += float(row.get("avg_watch_seconds") or 0) * as_int(row, "views")
            except ValueError:
                pass

    ranked = []
    for (country, topic), m in groups.items():
        views = m["views"]
        engagement = (m["saves"] + m["shares"]) / views if views else 0
        click_rate = m["website_clicks"] / views if views else 0
        avg_watch = m["avg_watch_seconds_weighted"] / views if views else 0
        ranked.append((country, topic, views, engagement, click_rate, avg_watch))
    ranked.sort(key=lambda x: (x[3], x[4], x[2]), reverse=True)

    lines = [
        "# KANNIVIA Aggregate Audience Review", "",
        "This report uses aggregate country/topic rows only. It does not identify or profile individual viewers.",
        "A high rate from a small sample is not proof of a stable audience preference.", "",
        "| Country | Topic | Views | Saves + shares / views | Site clicks / views | Avg watch (s) |",
        "|---|---|---:|---:|---:|---:|",
    ]
    for country, topic, views, engagement, click_rate, avg_watch in ranked:
        lines.append(f"| {country} | {topic} | {views:.0f} | {engagement:.1%} | {click_rate:.1%} | {avg_watch:.1f} |")
    lines += ["", "## Editorial interpretation", "- Compare results across at least 4-8 weeks before changing the editorial mix.", "- Balance reach with source quality, local relevance and editorial purpose.", "- Do not choose stories solely because they produce high views.", "- Use platform-native aggregate analytics and respect each platform's data terms."]
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
