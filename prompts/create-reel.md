# VERAVIA — Reusable Prompt: Instagram Reel

Use this prompt to script, storyboard, and package any **Instagram Reel** (`1080 × 1920` px, 9:16 vertical) for **VERAVIA** (also suitable for cross-posting as a YouTube Short).

---

## Copy-Paste Prompt Template

```text
Create a [10–30 second] Instagram Reel script, shot list, and metadata package for VERAVIA about [TOPIC / PLACE].

Format & Technical Specs:
- 1080 × 1920 px (9:16 vertical), MP4 (H.264), 24/30 fps, crisp audio or subtle ambient sound.
- Keep key titles & captions inside the center safe zone (avoid top 15% and bottom 20% UI overlays).
- Length: 8–20 seconds for quiet visual place loops, or 20–45 seconds for narrated architectural/spatial notes.
- Pacing: Slow, steady shots (2.5–4 seconds each), minimal cuts, natural ambient audio or licensed calm acoustic track.

Brand System (60–30–10 Rule):
- 60% Warm Alabaster title cards / overlays: #F6F3EE
- 30% Deep Charcoal Ink text / negative space: #232426
- 10% Accents (muted saturation, never neon):
  - Muted Forest Sage: #5E7161 (subtle subtitles, eyebrow labels, hairline borders)
  - Brushed Terracotta / Warm Sand: #B88B6A (thin divider bars, subtle lower-third rule)

Typography:
- On-screen titles & quotes: Georgia (serif; Georgia Italic for secondary lines).
- Labels, place eyebrows & end-card metadata: Arial (sans-serif, bold uppercase).

Logo & Watermark:
- Intro / title frame (optional): Transparent rectangular logo (`assets/brand/veravia-logo-rect-transparent.png`, 960×200 RGBA).
- Closing frame or corner bug: Transparent circular `V` monogram watermark (`assets/brand/veravia-youtube-watermark-150x150.png`) at subtle opacity (~75%), bottom-right safe area.
- Consistent outer hairline frame (`1–2px`) on static title/end cards.

Editorial Voice & Rules:
- Brand positioning: VERAVIA is an independent travel & cultural story journal (not newsroom/reporters — avoid "journalism" or "reporters").
- Places, not people: Film architecture, walls, light, shadows, tiled roofs, coastlines, terrain, narrow lanes, stonework, rain, and seasonal textures. No personality profiles, vlogging-to-camera, or identifiable people without explicit consent.
- Do NOT print "Places, not people" on video frames or captions.
- NO issue numbers unless explicitly requested.
- Show a place label ONLY when the Reel is specifically about that place.
- NO volatile details on video frames or captions (no URLs/domains, prices, opening hours, or schedules — direct viewers to the link in bio).
- Avoid dashes (—) where clean phrasing works; calm, international, understated narration. No borrowed travel slogans or ® with VERAVIA prior to trademark registration.

Hook, Caption & Metadata:
- First 2 seconds: visual stillness + a restrained 4–7 word Georgia serif hook on screen (no loud clickbait).
- Caption: concise summary + natural-language search keywords + calm save/share CTA.
- Maximum 5 relevant hashtags (no stuffing, no irrelevant trending tags).
- Descriptive cover-frame alt text + location tag only when place-specific.
- Cover frame: export a matching 1080×1350 crop using `scripts/apply_photo_frame.py` so the profile grid stays cohesive.
- Never promise viral reach or guaranteed engagement.

Copyright, Music & Publishing Safeguards:
- Log every video clip, cover image, music track, and sound effect in `rights/asset-register.csv` with creator, source URL, licence type, commercial/social permissions, attribution, and verification date.
- Use ONLY original ambient audio or properly licensed/royalty-free music with social commercial rights.
- Mark AI-generated/assisted clips or narration with `ai_generated: true` (or `ai_assisted: true`) and require `human_editor_reviewed_on`.
- Zero similarity matches do NOT mean legal copyright clearance.
- Cite primary `source_urls` for all factual and historical claims.
- Keep `status: "draft"` until explicit human approval.

Deliverables:
1. Timestamped shot list & on-screen text (0–3s hook, middle beats, calm end card).
2. Optional voiceover script (short, restrained, zero hype).
3. Instagram caption (<= 5 hashtags), cover alt text, and music/audio licensing note.
4. `content/stories/<slug>.md` + updated `rights/asset-register.csv`.
```

---

## Pre-Publish Checklist
- [ ] Exported `1080 × 1920` (9:16), text within safe zone
- [ ] Matching `1080 × 1350` framed cover image created for the Instagram grid
- [ ] Correct Warm Alabaster `60–30–10` palette, Georgia/Arial fonts, `V` watermark & logo
- [ ] Every clip & audio track registered in `rights/asset-register.csv`
- [ ] No people/profiles, no issue number, no URL, no engagement bait, `<= 5` hashtags
- [ ] `audit_content.py` returns `0` errors and owner gave explicit approval
