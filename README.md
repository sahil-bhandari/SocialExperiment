# KANNIVIA Publishing Operations

A low-cost, GitHub-managed editorial workflow for KANNIVIA, an independent global travel and cultural journalism publication based in Goa, India.

This starter provides:

- A story metadata and pre-publication audit.
- Optional local AI review through Ollama (no paid AI API required).
- Platform-neutral social caption generation for **approved** stories.
- A twice-weekly GitHub Actions job that builds audit reports and a social-pack artifact.
- An optional Buffer API scheduler. It is **manual-gated**: dry-run is the default, and queue submission requires an explicit `--confirm` flag or a GitHub workflow-dispatch boolean.
- Aggregate country/topic performance analysis from analytics exports.

It is designed to reduce repetitive work, not replace reporting, fact-checking or editorial judgement.

## What it does not do

- It does not create or publish stories autonomously.
- It does not scrape private profiles, followers, comments or personal data.
- It does not infer sensitive characteristics about readers.
- It does not certify factual truth or cultural accuracy; AI only flags items for a human to verify.
- It does not guarantee reach, search rankings, monetisation or successful delivery by a social platform.
- It does not bypass platform permissions or Buffer's channel-specific constraints.

## 1. Create the GitHub repository

Create a **private** GitHub repository named `kannivia-publishing-ops` in your GitHub account. The ZIP folder is a starter; it has not been pushed to your GitHub account.

```bash
git init
git add .
git commit -m "Initial KANNIVIA publishing operations"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/kannivia-publishing-ops.git
git push -u origin main
```

For a private repository, GitHub Actions usage may draw on the included minutes/storage for your plan. Keep workflows light and review Actions usage in Settings > Billing. Standard hosted-runner usage for public repositories is free, but KANNIVIA's unpublished reporting notes should remain private. See [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage).

## 2. Local setup

Python 3.11+ is recommended.

```bash
python -m venv .venv
source .venv/bin/activate       # Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
cp .env.example .env            # then fill locally; never commit .env
python scripts/audit_content.py --content content/stories --report reports/editorial-audit.md
python scripts/build_social_pack.py --content content/stories --out reports/social-pack
pytest -q
```

The example story is an `idea` record. It is not publishable. Add real source URLs, a fact-check date, a valid reporting label, media-rights status and disclosures before moving a story through `research`, `draft`, `review` and `approved`.

## 3. Optional local AI review

Install [Ollama](https://ollama.com/) locally. A small quantised model reduces memory pressure but may give less reliable review and run slowly on low-RAM computers.

```bash
ollama pull gemma3:1b
export KANNIVIA_OLLAMA_MODEL=gemma3:1b
python scripts/ai_review.py content/stories/first-fieldnote.md --out reports/ai-review.json
```

PowerShell:

```powershell
$env:KANNIVIA_OLLAMA_MODEL="gemma3:1b"
python scripts/ai_review.py content/stories/first-fieldnote.md --out reports/ai-review.json
```

AI output is advisory. It does not open the listed source URLs or establish that a claim is true. Open each source yourself and check that it supports the exact claim. Do not use AI to invent interviews, quotations, sources, prices, local customs or first-person experiences.

## 4. GitHub Actions

- `editorial-quality.yml` runs audit and tests on pushes, pull requests and manual dispatch.
- `scheduled-editorial-queue.yml` runs twice weekly and uploads an editorial report and platform-neutral social pack as an Actions artifact.
- `buffer-schedule.yml` is manual-only. The confirmation input defaults to `false`. Leave it false to dry-run. Set it to true only after reviewing the generated pack and confirming that all story statuses are `approved`.

GitHub scheduled workflows run from the default branch and can be delayed during high-load periods. They are not an exact-time publishing clock.

## 5. Buffer setup and posting automation

Buffer's API is available on its Free plan. Current published Free-plan limits include up to 3 connected channels, 10 scheduled posts per channel and 1,000 API requests per channel per 30 days (up to 3,000 total). Verify the limits in your account before relying on them: [Buffer pricing](https://buffer.com/pricing) and [Buffer API access](https://support.buffer.com/en-us/articles/using-buffers-api-GtIYIQilz5).

1. Create a Buffer account and connect the social channels you want to use.
2. In Buffer Settings > API, create a personal API key with the required posting and `assets:write` permission. Recreate an older key if it lacks the media-upload scope.
3. Store `BUFFER_API_KEY` in your local environment or as a GitHub Actions repository secret. Never commit it.
4. Optionally set `BUFFER_ORGANIZATION_ID` as a repository variable if the account belongs to more than one Buffer organization.
5. Run `python scripts/discover_buffer.py` to list organizations and connected channel IDs.
6. In a story's frontmatter, set `publish_channels` to Buffer service names (for example `instagram`, `youtube`, `pinterest`) and add repository-relative `media_files` when the destination requires media.
7. Mark the story `approved`, run the audit and build the social pack.
8. Run `python scripts/schedule_buffer.py` first without flags. This is a dry run.
9. After reviewing the plan, run `python scripts/schedule_buffer.py --confirm` to upload the media and add the posts to Buffer queues.

The scheduler maps a requested service to a connected Buffer channel. If multiple channels use the same service, it stops and asks for explicit channel selection rather than guessing. It records scheduled post IDs in `data/buffer-scheduled.jsonl` to reduce duplicate queueing. The manual GitHub workflow commits this small ledger after a successful confirmed run so later runs can detect previously queued content. `--force` bypasses that duplicate protection and should be used rarely.

Media uploads use Buffer's documented single-request tus endpoint and are limited by this starter to 100 MB per file. Buffer's API requires an asset ID to attach media to a post. See [Posts & Scheduling](https://developers.buffer.com/guides/posts-and-scheduling.html), [Hosting Media](https://developers.buffer.com/guides/hosting-media.html) and [Authentication](https://developers.buffer.com/guides/authentication.html).

**Channel behavior matters:** Buffer can automatically publish to channels that support it. Some channel/account types require notification publishing, which means Buffer sends a mobile reminder and a person must finish the post. The scheduler chooses notification for Instagram channels reported as `type: profile`; check the connected channel's type and Buffer's current platform rules. A queued or notified post is not proof that the social platform published it.

## 6. Official platform requirements

Buffer is the initial integration layer, not a bypass of platform rules. Instagram publishing through Meta requires an eligible professional account, permissions, a connected setup and public media hosting when using Meta's own API. YouTube uploads use OAuth and the YouTube Data API. Verify current official documentation before enabling direct adapters.

- [Instagram Content Publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing)
- [YouTube videos.insert](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert)

## 7. Audience intelligence

Use aggregate platform analytics exports only. `data_analytics_sample.csv` shows the expected columns. Run:

```bash
python scripts/analyse_reach.py data_analytics_sample.csv --out reports/reach-review.md
```

The report compares country/topic rows using views, saves, shares, website clicks and average watch time. Compare 4-8 week windows; do not change the editorial strategy because of a single viral post. Add official analytics integrations only after permissions are granted:

- Instagram Insights / Meta's official API for aggregate professional-account data.
- YouTube Analytics API for country, date and content metrics.
- Google Search Console API for search queries, pages and country performance.
- GA4 Data API for aggregate website traffic and geography.

Do not scrape individual users, buy follower data, infer sensitive traits or run follow/unfollow, comment or like bots.

## 8. Suggested stack

- Python: Pydantic, PyYAML, requests, python-frontmatter, textstat.
- Local AI: Ollama + a small quantised model; the model is optional.
- Prose/style: Vale (optional) and LanguageTool (optional; self-hosting can be resource-heavy).
- Image QA: Pillow and ExifTool for dimensions, compression and metadata checks.
- Website: Astro + TypeScript + Markdown/MDX on Cloudflare Pages.
- Audience: platform-native aggregate insights, GA4 and Search Console.
- Automation: GitHub Actions, Buffer API, pytest.

## 9. Privacy, rights and security

- Keep the operations repository private while it contains unpublished work.
- Store API tokens only in GitHub Secrets or a local ignored `.env` file.
- Do not commit unpublished personal data, phone numbers, release forms or private contributor correspondence.
- Keep a source list and a rights record for each photo, video, quotation and music track.
- Obtain informed permission for interviews and identifiable people where required.
- Use aggregate audience information; do not profile individual followers.

## 10. Brand status

`KANNIVIA` is the selected working brand name inspired by Konkani `kanni` (काणी, story/tale) and `via` (way/route). It is a coined name, not a literal Konkani phrase. This repository does not certify trademark clearance, domain ownership or social-handle availability. Search exact, phonetic and similar marks and obtain appropriate advice before public launch.
