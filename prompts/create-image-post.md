# VERAVIA — Reusable Prompt: Instagram Photo / Carousel Post

Use this prompt to draft any **1-slide photo post** or **2–4 slide carousel** (`1080 × 1350` px, 4:5 portrait) for **VERAVIA**.

---

## Copy-Paste Prompt Template

```text
Create a [1-slide photo post / 2–4 slide carousel] for VERAVIA about [TOPIC / PLACE].

Format & Dimensions:
- 1080 × 1350 px (4:5 portrait), PNG for typographic cards, JPEG (quality >= 92) for photos/illustrations.
- Maximum 4 media files per post (compatible with scripts/schedule_buffer.py).
- Use scripts/generate_editorial_card.py for typographic cards and scripts/apply_photo_frame.py for photos/illustrations (`dark` theme for photos, `light` theme for alabaster/linen backgrounds).

Brand System (60–30–10 Rule):
- 60% Warm Alabaster background: #F6F3EE
- 30% Deep Charcoal Ink text & negative space: #232426
- 10% Accents (muted saturation, never neon):
  - Muted Forest Sage: #5E7161 (labels, hairline frame, contour rings)
  - Brushed Terracotta / Warm Sand: #B88B6A (route arc, thin dividers, index numbers)

Typography:
- Headlines & editorial body: Georgia (serif; Georgia Italic for subcopy & numbered indices 01, 02, 03).
- Labels, eyebrows & wordmark metadata: Arial (sans-serif, bold uppercase for labels).

Logo & Watermark:
- Typographic cards: Top-left transparent rectangular logo lockup (`assets/brand/veravia-logo-rect-transparent.png`, 960×200 RGBA).
- Photo/illustration posts: Outer hairline frame, optional top-left place/date eyebrow, bottom-left `V E R A V I A` wordmark + descriptor, and bottom-right transparent `V` monogram watermark (`assets/brand/veravia-youtube-watermark-150x150.png`).

Editorial Voice & Rules:
- Brand positioning: VERAVIA is an independent travel & cultural story journal (not newsroom/reporters — avoid "journalism" or "reporters").
- Focus strictly on places: architecture, landscapes, streets, terrain, light, seasons, materials, and spatial history. No personality profiles or identifiable crowds/portraits.
- Do NOT print "Places, not people" as visible text on graphics or captions.
- NO issue numbers unless explicitly requested.
- Include a location label ONLY if the post is specifically about that place; omit it for general posts.
- NO volatile details on graphics or evergreen captions (no URLs/domains, prices, opening hours, or schedules — direct readers to the link in bio).
- Avoid dashes (—) where clean phrasing works naturally; restrained, calm, international tone. Do not imitate existing travel brand slogans or use ® with VERAVIA prior to trademark registration.

Instagram Caption & Metadata (via scripts/instagram_optimizer.py):
- Strong, calm opening hook + natural-language search keywords.
- Maximum 5 relevant hashtags (no keyword stuffing, no #Global).
- Location tag only when place-specific.
- Descriptive image alt text accurately matching the Warm Alabaster palette and visible content.
- Natural save/share CTA (no engagement bait; never promise viral reach or guaranteed engagement).
- Provide 3 caption variants: editorial_hook, place_detail, short_dispatch.

Copyright & Publishing Safeguards:
- Every asset must be registered in `rights/asset-register.csv` with creator, source URL, licence, commercial/social permissions, attribution, and verification date.
- Reference images shared in `assets/references/` are for visual direction only — never repost directly without a licence.
- Mark AI-generated/assisted images with `ai_generated: true` (or `ai_assisted: true`) and require `human_editor_reviewed_on` before approval.
- Zero similarity matches do NOT mean content is legally copyright-cleared.
- Cite primary `source_urls` for all factual and historical claims.
- Keep `status: "draft"` until owner approves (`draft -> audit_passed -> awaiting_approval -> approved -> scheduled -> published`).

Deliverables:
1. Final 1080×1350 visual(s) saved in `assets/posts/`.
2. Story Markdown file in `content/stories/<slug>.md`.
3. Updated `rights/asset-register.csv`.
4. Passing `scripts/audit_content.py` and `pytest -q` output.
```

---

## Pre-Publish Checklist
- [ ] Dimensions verified `1080 × 1350` (4:5)
- [ ] Correct Warm Alabaster `60–30–10` palette, Georgia/Arial fonts, logo & watermark applied
- [ ] No people/profiles, no issue number, no URL, no `"Places, not people"` printed text
- [ ] `<= 5` relevant hashtags + accurate alt text + primary `source_urls`
- [ ] All media logged in `rights/asset-register.csv`
- [ ] `audit_content.py` returns `0` errors and owner gave explicit approval
