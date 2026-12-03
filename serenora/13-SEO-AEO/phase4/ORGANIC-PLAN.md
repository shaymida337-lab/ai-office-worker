# Organic promotion plan – Google and ChatGPT/AI (phase 4)

**Date:** 2026-12-03 · Builds on phase 3 (`13-SEO-AEO/phase3`: 200+200 keywords, 100 AI questions, page map) **without repeating it.** **No rankings or results are promised.**

## What's blocking right now

| Blocker | Impact | Fix |
|---|---|---|
| No live site/domain | Google and AI engines can't index anything | Buy nyikara.com (+ .co.il) and publish – owner approval |
| No search volumes/CPC | Can't prioritize keywords by demand | Keyword Planner – owner opens an account (steps below) |
| No verified NYIKARA price | "how much does a safari cost" pages show only market ranges with sources | NET quotes |
| No original photography | Weak E-E-A-T; illustrations only | Lodge media kits (requested in the RFQ) / photos from the first trips |

## Keyword Planner – owner steps (₪0, no campaign)

1. ads.google.com → create an account → choose **"Switch to Expert Mode"** → **"Create an account without a campaign"**. Do not enter a credit card if not required; if it is required – stop and don't create a campaign.
2. Tools → Planning → **Keyword Planner** → "Get search volume and forecasts".
3. Upload `13-SEO-AEO/phase4/kp-upload-he.csv` (200 keywords), location **Israel**, language **Hebrew**; then `kp-upload-en.csv` with location Israel, language English.
4. Date range: last 12 months. Download "Historical metrics" as CSV and save it to `13-SEO-AEO/phase4/kp-results-he.csv` / `-en.csv`.
5. Note: without active spend, Google shows **ranges** (e.g. 100–1K) instead of exact numbers. That's enough for prioritization.
6. Then I'll fill the `monthly_volume`, `competition`, `cpc_ils` columns in the phase 3 files and re-rank.

## Google – first 90 days after the site goes live

| Week | Action | Done in the site already? |
|---|---|---|
| 0 | Search Console: verify domain, submit `sitemap.xml`; remove `noindex` from production only | sitemap/robots ready; noindex currently in preview |
| 0 | Bing Webmaster Tools + IndexNow (ChatGPT search relies partly on Bing) | Not started |
| 1–4 | 10 core pages first (by `page-map.csv`): private safari, honeymoon, bar mitzvah, when to go, safari costs, Zanzibar, Serengeti migration, Kilimanjaro+safari, family safari, FAQ | Pages exist in the build |
| 1–12 | 2 deep guides per week, from real questions (phase 3 AI questions), with sources and an update date | Part of the content calendar BOOK-18 |
| 4–12 | Links: partner listings (with the referral agreement), Hebrew travel forums/blogs (relevant answers, not link spam), suppliers' "partners" pages **only after a signed agreement** | — |
| 12 | Review Search Console: queries with impressions and positions 8–20 → improve those pages | — |

## ChatGPT / AI answers (AEO)

- **Source to be quoted:** each guide opens with a short, direct 2–3 sentence answer, then a table (months, costs with source and date), then FAQ. The format is already in the templates.
- **`llms.txt`** exists in the build; keep it up to date with new pages.
- **Bing indexing** is a precondition for ChatGPT search; IndexNow on every publication.
- **Third-party mentions:** AI engines rely on external sources. Goal: 5–10 real mentions (partner articles, interviews in travel media from the partners list – 2 "media" type partners in priority A).
- **Measurement (B21):** once a month, manually ask the 20 core questions from `ai-questions-100.csv` in ChatGPT/Perplexity/Gemini and record whether NYIKARA appears and which source is quoted. Without paid tools – manual sheet.

## What not to do

- No pages for keywords with a NYIKARA price that has not been verified (D15).
- No copying of competitor texts, no AI-mass pages, no buying links.
- No claims like "the cheapest" / "the best in Israel" without proof.
