# VERAVIA — Copyright, Editorial Compliance & Reach Operations

## 1. Publishing Safeguards & Status Lifecycle

Every story progresses through explicit human-controlled stages:

`draft` → `audit_passed` → `awaiting_approval` → `approved` → `scheduled` → `published`

- Any copyright, licensing, asset-register, editorial-policy, or factual verification failure blocks approval.
- Human approval is mandatory (`human_approved_by` required for `approved`, `scheduled`, or `published`).
- Scripts never automatically transition drafts to `approved`, schedule posts in Buffer, or publish content.

## 2. Copyright & Asset Register

- All media assets (images, videos, graphics, vectors, fonts, music, illustrations) must be registered in [`rights/asset-register.csv`](../rights/asset-register.csv).
- See [`rights/README.md`](../rights/README.md) for required columns.
- **Important:** Zero matches in automated similarity checks do **not** mean content is legally copyright-cleared. Human editorial and rights review is mandatory.

## 3. Editorial Compliance (Places, Not People)

- Focus strictly on **architecture, landscapes, streets, terrain, light, seasons, and spatial history**.
- Do not publish personality profiles or imitate existing travel brand slogans.
- Do not use `®` with VERAVIA prior to trademark registration.
- AI-generated or AI-assisted content requires `human_editor_reviewed_on` (`YYYY-MM-DD`) before approval.

## 4. Instagram Reach Optimisation

Run `scripts/build_social_pack.py` (which uses `scripts/instagram_optimizer.py`) to generate for every approved post:
- Strong, restrained opening hook
- Natural-language search keywords
- At most **5** relevant hashtags
- Location tag recommendation
- Descriptive image alt text
- Format suggestion (`portrait_image_1080x1350`, `carousel_1080x1350`, or `reel_1080x1920`)
- Natural save/share CTA (no engagement bait)
- Three caption variants (`editorial_hook`, `place_detail`, `short_dispatch`) for honest testing

Metadata supports clarity and discoverability; reach and engagement are never guaranteed.

## 5. Performance Tracking

- Log actual Instagram Insights metrics in [`data/post-performance.csv`](../data/post-performance.csv) — never invent missing metrics.
- Run:
  ```powershell
  .venv\Scripts\python.exe scripts\track_performance.py data\post-performance.csv --out reports\weekly-performance.md
  ```


## Preliminary Trademark Check Log

> Note: Public web checks are preliminary only and do **not** constitute formal legal clearance. Do not use `®` with `VERAVIA` prior to official trademark registration.

| Date | Mark | Scope Checked | Summary | Next Required Step |
| --- | --- | --- | --- | --- |
| `2026-12-26` | `VERAVIA` | Global web / public summaries (IP India & WIPO) | Major registration found for **Elanco Animal Health GmbH** under **Nice Class 5** (veterinary/pharma); minor unrelated lifestyle/cosmetic filings (e.g. Canada). No prominent match identified specifically for travel journals/magazines (**Class 16** print/journals or **Class 41** online publishing/media). | Run direct wordmark + phonetic searches under **Classes 16 & 41** on [IP India Public Search](https://ipindia.gov.in/) and [WIPO Global Brand Database](https://branddb.wipo.int/) and consult a trademark attorney before filing. |
