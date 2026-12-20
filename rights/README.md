# KANNIVIA Copyright & Asset Register

`asset-register.csv` tracks every media asset (image, graphic, vector, font, music, illustration, video) used across KANNIVIA stories, the website, Instagram, and YouTube.

## Required columns

| Column | Purpose |
|---|---|
| `filename` | Repo-relative path to the asset file |
| `asset_type` | `image`, `video`, `graphic`, `vector_graphic`, `font`, `music`, `illustration` |
| `creator_or_rights_holder` | Photographer, designer, composer, or generation tool/owner |
| `original_source_url` | Primary source URL or `internal://` generation record |
| `licence_type` | e.g. `original_internal`, `licensed_commercial`, `cc_by_4_0`, `permission_granted`, `ai_generated_review_required` |
| `licence_documentation` | Path or URL to written permission, receipt, or licence text |
| `permitted_commercial_use` | `yes`, `no`, or `yes_pending_owner_review` |
| `permitted_social_media_use` | `yes`, `no`, or `yes_pending_owner_review` |
| `attribution_requirements` | Exact credit line required, or `none` |
| `verification_date` | `YYYY-MM-DD` date the record was checked |
| `notes` | Any caveats, pending legal checks, or generation details |

> **Important:** Zero matches in a similarity/plagiarism check does **not** make text or media legally copyright-cleared. Human editorial and rights review is mandatory before approval or publication.
