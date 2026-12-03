# QA report · 2026-12-03
## Automated browser QA (Playwright, `09-Website/qa/qa.js`)
- **80 page views** (20 pages × 2 languages × desktop 1440px + phone 390px): **0 issues**.
- Checked on every view: console/JS errors, failed requests or 4xx/5xx, broken internal links, horizontal overflow, exactly one H1, images without alt, unlabelled form fields, canonical, ≥3 hreflang links, valid JSON-LD.
- **Flows tested:** month/party/tier change → estimate updates (he & en); brochure generation; empty submit → validation message; valid submit in preview → honest "nothing was sent" message; season guide; route map; gallery controls.

## Lighthouse 12.2.1 (mobile emulation, local server, production build)
| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| en-index | 100 | 100 | 100 | 100 |
| en-journeys | 100 | 100 | 100 | 100 |
| en-lodges | 100 | 100 | 100 | 100 |
| he-best-time-to-visit | 100 | 98 | 100 | 100 |
| he-index | 100 | 100 | 100 | 100 |
| he-plan | 99 | 100 | 100 | 100 |
| he-pricing-guide | 100 | 100 | 100 | 100 |

Target ≥95 met on all sampled pages after fixes (non-blocking fonts, gold-ink contrast #76582a, footer heading order, header scrim). Before fixes: he/index performance 85, accessibility 95.

## Fixed during QA
Draft banner overlapping the header; hero kicker contrast; repeated estimator warnings; Hebrew price ranges reordering (bidi isolates); '&Beyond' rendering reversed in RTL (bdi); estimate number overflow; mobile hero readability; footer h4 heading order.

## Not covered yet
Real-device testing (iOS Safari, Samsung Internet); screen-reader pass (NVDA/VoiceOver); live lead-function test (needs Cloudflare + secrets); Lighthouse against the deployed CDN.

## Screenshots
`15-QA/screenshots/` – he/en × desktop/mobile for index, plan, journeys, best-time-to-visit, lodges, pricing-guide; plan estimate and brochure states; full-page home; brand book.

---

## Phase 3 QA – 2026-12-03

Automated run (`09-Website/qa/qa.js`, Playwright/Chromium, served `dist/` locally): **126 pages × desktop 1440 + mobile 390 = 252 page-views**.

| Check | Result |
|---|---|
| JS console errors | 0 |
| Broken internal links (query/hash stripped) | 0 |
| Horizontal overflow | 0 |
| Exactly one `<h1>` | 252/252 |
| Images without `alt` | 0 |
| Touch targets < 40px (mobile) | 0 |
| JSON-LD parses | all pages |

Note: the first run flagged 60 "broken links" – false positives from `plan.html?j=NY07`-style links; the checker now strips `?`/`#` before resolving.

**Functional flows (he + en):**
- Plan quiz (Aug 2027, 2 adults + 2 kids, bar/bat-mitzvah, Classic Luxury) → recommends "Bar/Bat Mitzvah Safari – 10 days"; **no price shown** (verified-price gate holds).
- Brochure generation: 1,250 (he) / 1,551 (en) characters.
- Form: empty submit shows validation; valid submit states honestly that the preview build sends/stores nothing.
- Catalog filter: 15 journeys → 2 for "honeymoon" (mobile).
- Budget planner: changing flights updates the output.

New screenshots in `09-Website/qa/screenshots/`: catalog, catalog filter, signature-12, compare, budget-planner, guide-visa-entry, lodge-four-seasons-serengeti, plan recommendation – he/en × desktop/mobile.

Still not covered: real devices, screen reader, live lead function, Lighthouse on a deployed CDN (no deploy approved).
