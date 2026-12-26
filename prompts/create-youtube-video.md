# VERAVIA — Reusable Prompt: YouTube Video / Short

Use this prompt to script, design, and package any **YouTube long-form video** (`1920 × 1080` px, 16:9) or **YouTube Short** (`1080 × 1920` px, 9:16) for **VERAVIA**.

---

## Copy-Paste Prompt Template

```text
Create a [YouTube video (3–8 min, 16:9) / YouTube Short (15–60 sec, 9:16)] script, visual plan, thumbnail brief, and SEO metadata package for VERAVIA about [TOPIC / PLACE].

Format & Technical Specs:
- Long-form: 1920 × 1080 px (16:9), MP4 (H.264), clean voiceover/ambient stereo audio.
- Short: 1080 × 1920 px (9:16), MP4 (H.264), center safe-zone titles.
- Thumbnail (long-form): 1280 × 720 px (16:9), minimal, high-contrast, maximum 4–6 words in Georgia serif (never cluttered clickbait).
- Pacing: Deliberate, atmospheric editing — lingering shots (3–6 seconds on long-form, 2.5–4 seconds on Shorts) with room for sound and light to breathe.

Brand System (60–30–10 Rule):
- 60% Warm Alabaster title/chapter cards & thumbnail background: #F6F3EE
- 30% Deep Charcoal Ink typography & negative space: #232426
- 10% Accents (muted saturation, never neon):
  - Muted Forest Sage: #5E7161 (chapter eyebrows, subtle lines, contour graphics)
  - Brushed Terracotta / Warm Sand: #B88B6A (route lines, thin divider rules, progress accents)

Typography:
- Titles, chapter headings & editorial quotes: Georgia (serif; Georgia Italic for descriptors).
- Chapter labels, timestamps & wordmark metadata: Arial (sans-serif, bold uppercase).

Logo & Watermark:
- Video player corner watermark (channel setting): Transparent circular `V` monogram (`assets/brand/veravia-youtube-watermark-150x150.png`, 150×150 PNG, set to "Entire video").
- Intro / outro title card: Transparent rectangular logo lockup (`assets/brand/veravia-logo-rect-transparent.png`, 960×200 RGBA) on Warm Alabaster (`#F6F3EE`) with subtle outer hairline frame.
- Channel banner consistency: matches `assets/brand/veravia-youtube-banner.jpg` (2560×1440).

Editorial Voice & Rules:
- Brand positioning: VERAVIA is an independent travel & cultural story journal (not newsroom/reporters — avoid "journalism" or "reporters").
- Places, not people: Focus on architecture, terrain, streets, coastlines, light, seasons, materials, and spatial history. No personality profiles, street interviews, or identifiable faces without explicit consent.
- Do NOT print "Places, not people" on thumbnails, title cards, or descriptions.
- NO issue numbers unless explicitly requested.
- Include a location label ONLY when the video is specifically about that place.
- NO volatile details baked into graphics, narration, or evergreen copy (no prices, opening hours, schedules, or temporary URLs). Keep any journal link strictly in the channel Links panel or replaceable description block.
- Avoid dashes (—) where clean phrasing works; calm, international storytelling tone. Do not imitate existing travel brand slogans or use ® with VERAVIA prior to trademark registration.

YouTube Metadata & Discoverability:
- Title: clear, evocative, <= 65 characters, natural search keywords (no ALL CAPS clickbait).
- Description: concise 2-paragraph editorial overview, chapter timestamps (long-form), primary source credits (for factual/historical claims), transparent AI/sponsorship disclosure if applicable, and 3–5 relevant hashtags.
- Tags: clean, specific place/architecture/history keywords (no stuffing).
- Never promise viral reach or guaranteed views.

Copyright, Audio & Publishing Safeguards:
- Log every video clip, photo, thumbnail, map, graphic, font, and music/ambient audio track in `rights/asset-register.csv` with creator, source URL, licence type, commercial/social permissions, attribution, and verification date.
- Use ONLY original audio or licensed music cleared for YouTube monetization/commercial use (keep licence receipts).
- Mark AI-generated/assisted visuals or voiceover with `ai_generated: true` (or `ai_assisted: true`) and require `human_editor_reviewed_on`.
- Zero similarity matches do NOT mean legal copyright clearance.
- Cite primary `source_urls` for all factual and historical claims.
- Keep `status: "draft"` until explicit owner approval.

Deliverables:
1. Full script with visual cues & chapter timestamps.
2. Thumbnail brief (1280×720) matching VERAVIA Warm Alabaster `60–30–10` palette.
3. Title, description, chapter markers, tags, and source attribution block.
4. `content/stories/<slug>.md` + updated `rights/asset-register.csv`.
```

---

## Pre-Publish Checklist
- [ ] Exported `1920 × 1080` (16:9) or `1080 × 1920` (9:16) with clean audio levels
- [ ] Matching `1280 × 720` thumbnail (long-form) with `<= 6` words
- [ ] Transparent `V` watermark active in YouTube Studio (`Entire video`) + rectangular logo on intro/outro
- [ ] Warm Alabaster `60–30–10` palette & Georgia/Arial fonts consistent across cards
- [ ] All clips, graphics & music tracks logged in `rights/asset-register.csv`
- [ ] Primary `source_urls` cited, `audit_content.py` returns `0` errors, and owner gave explicit approval
