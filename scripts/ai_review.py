#!/usr/bin/env python3
"""Optional local Ollama review. Suggestions are advisory and never auto-publish."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

try:
    from scripts.frontmatter_io import load_markdown
except ModuleNotFoundError:
    from frontmatter_io import load_markdown
from pydantic import BaseModel, Field
from ollama import chat


class EditorialReview(BaseModel):
    headline_score: int = Field(ge=1, le=5)
    clarity_score: int = Field(ge=1, le=5)
    audience_fit_score: int = Field(ge=1, le=5)
    strong_points: list[str]
    unsupported_or_time_sensitive_claims_to_check: list[str]
    missing_context_or_stereotype_risks: list[str]
    headline_alternatives: list[str]
    practical_revisions: list[str]
    publish_blockers: list[str]
    human_editor_decision: str = "REVIEW_REQUIRED"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("story", help="Markdown story with YAML frontmatter")
    parser.add_argument("--out", default="reports/ai-review.json")
    args = parser.parse_args()

    path = Path(args.story)
    metadata, body = load_markdown(path)
    model = os.getenv("KANNIVIA_OLLAMA_MODEL", "gemma3:1b")
    source_notes = "\n".join(str(x) for x in metadata.get("source_urls", []))
    prompt_path = Path("prompts/ai_editor_review.txt")
    base_instructions = prompt_path.read_text(encoding="utf-8") if prompt_path.exists() else "Review cautiously; do not invent facts or sources."
    prompt = (
        f"{base_instructions}\n\nMETADATA:\n{json.dumps(metadata, ensure_ascii=False)}"
        f"\n\nSOURCE URLS PROVIDED (not opened by this script):\n{source_notes}"
        f"\n\nDRAFT BODY:\n{body}"
    )
    response = chat(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        format=EditorialReview.model_json_schema(),
        options={"temperature": 0.1},
    )
    review = EditorialReview.model_validate_json(response.message.content)
    output = Path(args.out)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(review.model_dump_json(indent=2), encoding="utf-8")
    print(review.model_dump_json(indent=2))
    print("\nAI review completed. Human fact-checking and approval remain mandatory.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
