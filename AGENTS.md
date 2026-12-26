# VERAVIA — Editorial, Copyright & Publishing Rules

Always follow these rules when drafting, editing, auditing, or preparing any VERAVIA post or story. Full reference: [`docs/PUBLISHING_COMPLIANCE.md`](docs/PUBLISHING_COMPLIANCE.md).

## Editorial Positioning
- **Places, not people:** Focus strictly on architecture, landscapes, streets, terrain, light, seasons, and spatial history.
- **No personality profiles:** Do not write interviews, biographies, or individual-focused profiles.
- **Tone:** Original, restrained international travel & story journal writing (not newsroom/hard-reporting language; avoid calling VERAVIA "reporters" or "journalism"). Do not imitate existing travel brand slogans or use `®` with `VERAVIA` prior to trademark registration.
- Do not modify approved brand positioning without explicit owner approval.

## Visual & Copy Consistency
- **Consistent frames, UI & fonts:** Use `scripts/generate_editorial_card.py` tokens across typographic cards following the **60–30–10 rule** (60% Warm Alabaster `#F6F3EE` background, 30% Deep Charcoal Ink `#232426` text/negative space, 10% Muted Forest Sage `#5E7161` & Brushed Terracotta/Warm Sand `#B88B6A` accents; muted saturation, never neon; Georgia serif headlines, Arial sans-serif labels/metadata).
- **Saved photo watermark & frame:** Use `scripts/apply_photo_frame.py` on every future photo/illustration post (`dark` theme for photos, `light` theme for alabaster/linen backgrounds) — outer hairline frame, optional top-left place/date eyebrow (only when place-specific), bottom-left `V E R A V I A` wordmark + descriptor, and bottom-right transparent `V` monogram watermark (`assets/brand/veravia-youtube-watermark-150x150.png`).
- **No issue numbers** on posts or graphics unless explicitly requested.
- **Location only when place-specific:** Only include a city/country/region label when the post is specifically about that place; omit location labels on general journal announcements.
- **Do not print "Places, not people":** Keep places-not-people as an internal editorial standard, not visible slogan text on graphics or posts.
- **No volatile details on graphics or captions:** Do not print URLs/domains, prices, opening hours, schedules, or other details that may change in future inside graphics or evergreen captions (direct readers to the link in bio instead).
- **Reel duration limit:** Keep every Instagram Reel / YouTube Short at **30 seconds or shorter** (`<= 30s`).
- **No reused stock media across posts:** Check [`rights/asset-register.csv`](rights/asset-register.csv) and never reuse stock video clips or photos already used in an earlier post.

## Copyright, Licensing & Originality
- Register **every** media asset (image, video, graphic, vector, font, music, illustration) in [`rights/asset-register.csv`](rights/asset-register.csv) with creator/rights holder, source URL, licence type, documentation, commercial/social permissions, attribution, and verification date.
- Never claim content is legally copyright-cleared solely because automated similarity checks find zero matches.
- Mark AI-generated/assisted content with `ai_generated: true` or `ai_assisted: true` and require `human_editor_reviewed_on` (`YYYY-MM-DD`) before approval.
- Cite primary `source_urls` for all factual, historical, and quoted claims.

## Instagram Metadata & Reach Optimisation
- Use `scripts/instagram_optimizer.py` (via `scripts/build_social_pack.py`) for every approved post:
  - Strong, restrained opening hook + natural-language search keywords
  - **≤ 5** relevant hashtags; no keyword stuffing or irrelevant tags
  - Location tag when appropriate + descriptive image alt text
  - Format recommendation (`portrait_image_1080x1350`, `carousel_1080x1350`, or `reel_1080x1920`)
  - Natural save/share CTA (no engagement bait; never promise viral reach or guaranteed engagement)
  - Separate caption variants (`editorial_hook`, `place_detail`, `short_dispatch`) for testing

## Performance Tracking
- Record actual Instagram Insights data in [`data/post-performance.csv`](data/post-performance.csv) — never invent missing metrics.
- Generate weekly reports with `scripts/track_performance.py`.

## Publishing Safeguards
- Follow the lifecycle: `draft` → `audit_passed` → `awaiting_approval` → `approved` → `scheduled` → `published`.
- Run `scripts/audit_content.py` and `pytest -q` before proposing approval.
- Any copyright, licensing, asset-register, editorial, or factual failure blocks approval.
- **Human approval is mandatory** (`human_approved_by` required). Never automatically approve, schedule in Buffer, or publish any post.
