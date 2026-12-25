# VERAVIA — Master Content SOP & Reusable Prompts

**Last Updated:** `2026-12-25`
**Scope:** Instagram Photo/Carousel Posts (`4:5`), Instagram Reels / YouTube Shorts (`9:16`, `<= 30s`), and YouTube Videos (`16:9`).
**Benchmarked Against:** VERAVIA Christmas Reel final draft (`20.0s`, `1080×1920`, zero snow, verified Pexels clips, animated Georgia text, official unmodified `V` watermark).

---

## 1. Brand Identity & Editorial Standard

- **Positioning:** VERAVIA is an independent English-language **travel and cultural story journal**. Do **not** use hard-reporting/newsroom wording (`journalism`, `reporters`).
- **Editorial lens:** **Places, not people** — focus on architecture, landscapes, streets, coastlines, terrain, light, seasons, materials, and spatial history.
- **No personality profiles:** No interviews, biographies, vlogging-to-camera, or identifiable faces/crowds without explicit consent and release.
- **Mandatory Copy Rules:**
  - Do **not** print `"Places, not people"` on graphics, video frames, or captions.
  - Do **not** include **issue numbers** unless explicitly requested.
  - Include a **location label** (`GOA, INDIA`, etc.) **only** when the post/footage is genuinely about that verified place.
  - Do **not** print **volatile details** (URLs/domains, prices, opening hours, schedules) inside graphics, video frames, or evergreen captions. Direct readers to the link in bio instead.
  - Avoid em-dashes (`—`) where cleaner sentence phrasing works.
  - Do **not** use `®` with `VERAVIA` prior to trademark registration.
  - Never promise viral reach or guaranteed engagement.

---

## 2. Visual System (60–30–10 Rule)

| Role | Colour | Hex | Usage |
|---|---|---|---|
| **60% Primary Background** | Warm Alabaster | `#F6F3EE` | Card backgrounds, title cards, end frames, website canvas |
| **30% Primary Ink** | Deep Charcoal Ink | `#232426` | Headlines, body prose, `V` monogram on light surfaces |
| **~7% Signature Accent** | Muted Forest Sage | `#5E7161` | Eyebrows, hairline frames, contour rings, subtle labels |
| **~3% Warm Accent** | Brushed Terracotta / Warm Sand | `#B88B6A` | Route arcs, thin divider bars, index numbers (`01`, `02`, `03`) |

- Keep saturation slightly muted; never neon.
- For photographic Reels and posts, preserve natural destination colour rather than slapping heavy colour panels over footage.

### Typography
- **Headlines & story lines:** `Georgia` (serif)
- **Subcopy, quotes & index numbers:** `Georgia Italic`
- **Labels, eyebrows & metadata:** `Arial Bold` (uppercase, tracked)

### Official Brand Assets
- **Transparent circular `V` monogram watermark:** `assets/brand/veravia-youtube-watermark-150x150.png` (`150×150` RGBA PNG)
  - Never redraw, stretch, crop, distort, or add glow/effects.
  - Scale cleanly (`68–84 px`), **`~75–80%` opacity**, bottom-right safe area.
  - On dark footage, tint cleanly to Warm Alabaster `#F6F3EE` only via alpha mask if contrast requires; on light alabaster backgrounds, use Deep Charcoal Ink `#232426`.
- **Transparent rectangular wordmark logo:** `assets/brand/veravia-logo-rect-transparent.png` (`960×200` RGBA PNG)
  - Used top-left on typographic cards and optional intro/closing frames.
- **Avatar:** `assets/brand/veravia-avatar.jpg` (`1024×1024`)
- **YouTube banner:** `assets/brand/veravia-youtube-banner.jpg` (`2560×1440`)

---

## 3. Standard Operating Procedure (SOP) — Every Post

1. **Choose format & duration**
   - Feed / Carousel: **`1080 × 1350`** (`4:5`), `1–4` slides (matches `scripts/schedule_buffer.py` dynamic cap of `4`).
   - Instagram Reel / YouTube Short: **`1080 × 1920`** (`9:16`), **`<= 30 seconds`** (target `16–24s`).
   - YouTube Long-form: **`1920 × 1080`** (`16:9`), thumbnail **`1280 × 720`**.
2. **Source rights-cleared media**
   - Prefer **original footage/photos** first.
   - Otherwise use free-licence libraries where **no attribution and no separate permission** are required:
     - **Pexels Videos:** https://www.pexels.com/videos/ ([License](https://www.pexels.com/license/))
     - **Pixabay Videos & Music:** https://pixabay.com/videos/ ([License Summary](https://pixabay.com/service/license-summary/))
     - **Mixkit Free Stock Video / SFX / Music:** https://mixkit.co/free-stock-video/ ([License](https://mixkit.co/license/)) — *free-license items only; skip Envato Elements paid items*.
     - **Coverr:** https://coverr.co/
   - **Important:** *"No attribution required"* does **not** mean *"no licence applies"*. Never rip from Instagram, TikTok, Pinterest, YouTube, or Google Images. Check every clip for identifiable people, trademarks, logos, or restricted locations.
3. **Register every asset** in `rights/asset-register.csv` (exact 11 columns: `filename`, `asset_type`, `creator_or_rights_holder`, `original_source_url`, `licence_type`, `licence_documentation`, `permitted_commercial_use`, `permitted_social_media_use`, `attribution_requirements`, `verification_date`, `notes`).
4. **Build visual / video**
   - Typographic cards: `scripts/generate_editorial_card.py`
   - Photo/illustration posts: `scripts/apply_photo_frame.py` (`--theme dark` or `--theme light`)
   - Video / Reels: **DaVinci Resolve Free** (zero editor watermark, `1080×1920`, `24/30 fps`, MP4 H.264) or Python + `imageio-ffmpeg`. Keep essential text outside the top **15%** and bottom **20%** UI zones.
   - Always generate a matching **`1080 × 1350`** cover frame for the Instagram profile grid.
5. **Audit & review**
   - Keep `status: "draft"` in `content/stories/<slug>.md`.
   - For AI-generated/assisted visuals or narration, set `ai_generated: true` / `ai_assisted: true` and require `human_editor_reviewed_on`.
   - Run:
     ```powershell
     .venv\Scripts\python.exe scripts\audit_content.py --content content\stories
     .venv\Scripts\python.exe -m pytest -q
     ```
   - Preview the actual image(s) or playable MP4 + caption + hashtags **before** approving.
6. **Human approval & publish**
   - Lifecycle: `draft` → `audit_passed` → `awaiting_approval` → `approved` → `scheduled` → `published`.
   - Never auto-approve or auto-publish. Only after explicit owner approval (`human_approved_by`), build pack (`scripts/build_social_pack.py`) and queue/publish via Buffer (`scripts/schedule_buffer.py --confirm`).
   - For **YouTube Shorts via Buffer**, verify category manually in YouTube Studio (Buffer previously defaulted to *Autos & Vehicles*; switch to *Travel & Events* or *People & Blogs*).
7. **Post-publish check & analytics**
   - Verify live post, pin evergreen introductions to profile grid, and log **real** Instagram Insights in `data/post-performance.csv`.
   - Generate weekly report:
     ```powershell
     .venv\Scripts\python.exe scripts\track_performance.py data\post-performance.csv --out reports\weekly-performance.md
     ```

---

## 4. Hashtag & Discoverability SOP (Verified Limit: Max 5)

- Instagram caps posts and Reels at **5 hashtags maximum** (caption + comments combined).
- Hashtags are **categorisation metadata**, not a reach guarantee. Focus on strong first frames, watch time, and DM shares/sends.
- Order: Brand (`#Veravia`) → Occasion/Topic → Format/Audience (`#SlowTravel`, `#TravelJournal`) → Verified Subject or Place (`#CoastalLight`, or `#Goa` **only** if all footage is verified Goa).
- Never use `#reels`, `#explore`, `#foryou`, `#Global`, or keyword stuffing.

---

## 5. Lessons Captured from the Christmas Reel Final Draft

- Real Pexels vertical/stock footage (`5 × 4.0s = 20.0s`) graded warmly with soft chimes and animated Georgia serif lines feels markedly stronger than static gradients.
- Verify seasonal atmosphere matches the destination (Christmas in Goa = **zero snow**, warm palms, evening lights, candlelight).
- Always provide **both** a direct MP4 file and a local **HTTP HTML5 preview page** (`http://127.0.0.1:8765/...`) so playback works smoothly outside `file://` restrictions.
- Keep Reels/Shorts strictly **`<= 30 seconds`** (`16–24s` sweet spot).
- Always verify Buffer's **YouTube category** after cross-posting.
- **Vary editing templates across Reels:** Do not repeat the exact same static center-fade style on every video. Rotate modern, restrained editorial styles that still fit VERAVIA's `60–30–10` aesthetic (never tacky glitches or neon):
  1. **Quiet Film Poem:** Centered Georgia serif/italic lines with soft fades and a hairline frame (used on Christmas & New Year Reels).
  2. **Kinetic Masked Reveal:** Clean word-by-word or line-by-line upward slide-mask reveals timed to soft beats, aligned left or lower-third.
  3. **Editorial Polaroid / Frame-Switch:** Footage framed inside a crisp Warm Alabaster (`#F6F3EE`) border with a subtle bottom editorial caption band.
  4. **Match-Cut & Speed-Ease Rhythm:** Movement-matched cuts (waves → lane → road → horizon) with gentle `1.0x → 0.6x` easing ramps.
  5. **Opening Title Card → Full-Bleed:** Minimalist Warm Alabaster chapter opener cutting cleanly to uninterrupted full-bleed footage with quiet corner metadata.
  *(Note: Modern editing styles improve visual variety and watchability, without guaranteeing viral reach.)*

---

## 6. Copy-Paste Prompt Templates

### A. Picture / Carousel Post (`1080 × 1350`, 1–4 slides)
```text
Create a [1-slide photo post / 2–4 slide carousel] for VERAVIA about [TOPIC / PLACE].
- Voice: independent travel & cultural story journal (not reporters/journalism). Places, not people.
- Palette (60-30-10): Warm Alabaster #F6F3EE, Deep Charcoal Ink #232426, Muted Forest Sage #5E7161, Brushed Terracotta #B88B6A.
- Fonts: Georgia serif / Georgia Italic + Arial Bold uppercase labels.
- Branding: assets/brand/veravia-logo-rect-transparent.png (cards) or scripts/apply_photo_frame.py with official assets/brand/veravia-youtube-watermark-150x150.png (~75-80% opacity, bottom-right).
- Rules: No issue numbers, no URLs/prices/schedules, no "Places, not people" printed text, no dashes where cleaner phrasing works, no ® symbol, location label ONLY if footage is verified from that place.
- Deliverables: 1080x1350 PNG/JPEG(s), content/stories/<slug>.md (status: draft), caption (<= 5 hashtags, no engagement bait), alt text, rights/asset-register.csv rows, and passing audit_content.py + pytest -q.
```

### B. Instagram Reel / YouTube Short (`1080 × 1920`, `<= 30s`)
```text
Create a [16–24s, strictly <= 30s] vertical MP4 (H.264 + AAC, 24/30 fps) Reel/Short for VERAVIA about [TOPIC / PLACE].
- Structure: 4–6 calm shots (3–4.5s each), strong visual hook in the first 2 seconds, natural light progression, smooth ending loop.
- Footage: Use real free-licence stock clips (Pexels/Pixabay/Mixkit free tier, no attribution required, zero identifiable people/logos) with direct asset URLs verified and logged in rights/asset-register.csv. No third-party editor watermark (DaVinci Resolve Free or Python + imageio-ffmpeg).
- Text & Branding: Georgia / Georgia Italic in #F6F3EE inside central safe zone (avoid top 15% and bottom 20%). Pin unmodified official assets/brand/veravia-youtube-watermark-150x150.png bottom-right (~75-80% opacity).
- Audio: Soft ambient sound + calm licensed instrumental/chimes.
- Rules: Story-journal voice (not reporters), places not people, no issue numbers, no URLs, no "Places, not people" printed text, no dashes where cleaner phrasing works, no ® symbol.
- Deliverables: Playable MP4 + local HTML5 preview URL, matching 1080x1350 cover JPG, Instagram caption (<= 5 hashtags), YouTube Short title (<= 65 chars), alt text, content/stories/<slug>.md (status: draft), rights/asset-register.csv rows, and pre-publish checklist.
```

### C. YouTube Video (`1920 × 1080`, 16:9)
```text
Create a [3–8 min] 16:9 YouTube video script, visual plan, 1280x720 thumbnail brief, and SEO metadata for VERAVIA about [TOPIC / PLACE].
- Voice: calm, observant international travel & cultural story journal (not reporters/journalism). Places, not people.
- Palette & Fonts: 60-30-10 (#F6F3EE, #232426, #5E7161, #B88B6A), Georgia serif titles, Arial Bold chapter labels.
- Branding: Official assets/brand/veravia-youtube-watermark-150x150.png active across entire video + assets/brand/veravia-logo-rect-transparent.png on clean intro/outro card.
- Audio & Footage: Original or verified free-licence/commercial-cleared clips and music logged in rights/asset-register.csv (save Pixabay licence certificate if used).
- Rules: No issue numbers, no volatile prices/hours/temporary URLs in narration or graphics, primary source_urls for factual claims, <= 5 hashtags, no clickbait, no viral guarantees, keep status: draft until human approval.
- Deliverables: Timestamped script, 1280x720 thumbnail brief (<= 6 words), title (<= 65 chars), description + chapters + source credits, content/stories/<slug>.md, and rights/asset-register.csv rows.
```
