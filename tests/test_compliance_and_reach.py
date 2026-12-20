import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.audit_content import audit_file, check_corpus_similarity, read_image_dimensions
from scripts.instagram_optimizer import build_instagram_metadata, MAX_HASHTAGS
from scripts.track_performance import generate_report, load_rows


def _write_story(path: Path, frontmatter: str, body: str) -> Path:
    path.write_text(f"---\n{frontmatter}\n---\n\n{body}\n", encoding="utf-8")
    return path


def test_blocks_personality_profile_slogan_and_engagement_bait(tmp_path: Path):
    reg = tmp_path / "asset-register.csv"
    reg.write_text(
        "filename,asset_type,creator_or_rights_holder,original_source_url,licence_type,licence_documentation,permitted_commercial_use,permitted_social_media_use,attribution_requirements,verification_date,notes\n",
        encoding="utf-8",
    )
    story = _write_story(
        tmp_path / "bad.md",
        """title: "Meet the chef"
slug: bad-story
summary: "Belong anywhere with this guaranteed viral guide."
author: "KANNIVIA"
region: "South Asia"
country: "India"
reporting_label: "RESEARCH DESK"
status: "draft"
source_urls:
  - "https://kannivia.vercel.app"
fact_checked_on: "2026-12-20"
media_rights: "original"
disclosure: "none"
ai_assisted: true""",
        "An interview with a local chef. Like and share! KANNIVIA® promises guaranteed viral reach.",
    )
    errors, _notes = audit_file(story, register_path=reg, repo_root=tmp_path)
    joined = "\n".join(errors)
    assert "editorial policy violation" in joined
    assert "trademark slogan" in joined
    assert "engagement bait" in joined
    assert "guaranteed" in joined
    assert "®" in joined


def test_missing_media_asset_in_register_blocks_audit(tmp_path: Path):
    reg = tmp_path / "asset-register.csv"
    reg.write_text(
        "filename,asset_type,creator_or_rights_holder,original_source_url,licence_type,licence_documentation,permitted_commercial_use,permitted_social_media_use,attribution_requirements,verification_date,notes\n",
        encoding="utf-8",
    )
    story = _write_story(
        tmp_path / "media.md",
        """title: "Quiet stone steps"
slug: quiet-stone-steps
summary: "Laterite steps after monsoon rain."
author: "KANNIVIA"
region: "South Asia"
country: "India"
reporting_label: "RESEARCH DESK"
status: "audit_passed"
source_urls:
  - "https://kannivia.vercel.app"
fact_checked_on: "2026-12-20"
media_rights: "original"
disclosure: "none"
media_files:
  - "assets/posts/unregistered.jpg\"""",
        "Stone steps shaped by rain and coastal air over decades.",
    )
    errors, _ = audit_file(story, register_path=reg, repo_root=tmp_path)
    assert any("missing from rights/asset-register.csv" in e for e in errors)


def test_approved_status_requires_human_approver(tmp_path: Path):
    reg = tmp_path / "asset-register.csv"
    reg.write_text(
        "filename,asset_type,creator_or_rights_holder,original_source_url,licence_type,licence_documentation,permitted_commercial_use,permitted_social_media_use,attribution_requirements,verification_date,notes\n",
        encoding="utf-8",
    )
    story = _write_story(
        tmp_path / "no-approver.md",
        """title: "Laterite walls"
slug: laterite-walls
summary: "Light across stone walls in Goa."
author: "KANNIVIA"
region: "South Asia"
country: "India"
reporting_label: "RESEARCH DESK"
status: "approved"
source_urls:
  - "https://kannivia.vercel.app"
fact_checked_on: "2026-12-20"
media_rights: "original"
disclosure: "none"
publish_channels:
  - "instagram"
alt_text: "Sunlit laterite wall in Goa with no people.\"""",
        "A quiet study of red laterite walls and roof geometry.",
    )
    errors, _ = audit_file(story, register_path=reg, repo_root=tmp_path)
    assert any("human_approved_by" in e for e in errors)


def test_corpus_similarity_flags_duplicate_passage(tmp_path: Path):
    shared = "morning sunlight moves quietly across textured lime washed coastal walls every single season"
    a = _write_story(tmp_path / "a.md", 'title: "A"\nstatus: "draft"', shared)
    b = _write_story(tmp_path / "b.md", 'title: "B"\nstatus: "draft"', shared)
    msgs = check_corpus_similarity([a, b])
    assert any("shared 7+ word phrase" in m for m in msgs)
    assert any("high textual similarity" in m for m in msgs)


def test_read_image_dimensions_on_watermark_png():
    watermark = ROOT / "assets" / "brand" / "kannivia-youtube-watermark-150x150.png"
    assert read_image_dimensions(watermark) == (150, 150)


def test_instagram_optimizer_respects_hashtag_cap_and_variants():
    meta = {
        "title": "Places, observed more closely",
        "summary": "Place-led travel and cultural geography from Goa.",
        "location": "Goa",
        "country": "India",
        "region": "South Asia",
        "story_type": "manifesto",
        "media_files": ["assets/posts/arrival-kannivia.jpg"],
        "alt_text": "Sunlit Goa wall with palm shadows, no people.",
    }
    ig = build_instagram_metadata(meta)
    assert len(ig["hashtags"]) <= MAX_HASHTAGS
    assert ig["recommended_format"] == "portrait_image_1080x1350"
    assert ig["location_tag"] == "Goa, India"
    assert set(ig["caption_variants"].keys()) == {"editorial_hook", "place_detail", "short_dispatch"}
    assert "never guaranteed" in ig["reach_note"].lower()


def test_performance_tracker_empty_and_partial_rows(tmp_path: Path):
    empty_csv = tmp_path / "empty.csv"
    empty_csv.write_text(
        "post_id,publication_date,format,topic,reach,non_follower_reach,views,avg_watch_seconds,likes,comments,saves,shares,profile_visits,follower_conversions,website_clicks,hashtags,caption_variant,notes\n",
        encoding="utf-8",
    )
    empty_report = generate_report(load_rows(empty_csv))
    assert "No published post performance rows recorded yet" in empty_report

    partial_csv = tmp_path / "partial.csv"
    partial_csv.write_text(
        "post_id,publication_date,format,topic,reach,non_follower_reach,views,avg_watch_seconds,likes,comments,saves,shares,profile_visits,follower_conversions,website_clicks,hashtags,caption_variant,notes\n"
        "p1,2026-12-21,portrait_image_1080x1350,architecture,1000,,1200,,40,2,15,5,,1,8,#Kannivia,editorial_hook,\n",
        encoding="utf-8",
    )
    report = generate_report(load_rows(partial_csv))
    assert "architecture" in report
    assert "2.0%" in report
