# DECISIONS
| # | Date | Decision | Why | Reversible? |
|---|---|---|---|---|
| D1 | 2026-12-03 | Recommend **NYIKARA** in place of SERENORA | Serenora Travel Ltd (UK, travel) exists; serenora.com taken since 2009; nyikara.com available | Yes – name in one config file |
| D2 | 2026-12-03 | Price from **published 2027 rack rates**, with status tags, plus an explicit NET hypothesis (−20%) as a separate scenario | No NET rates exist yet; never invent prices | Yes, when NET arrives |
| D3 | 2026-12-03 | Margin = 12% of sell, clamped ₪8–20k (Luxury) / ₪12–30k (Ultra) | Matches business hypothesis; keeps Ultra competitive | Yes – Assumptions sheet |
| D4 | 2026-12-03 | Original SVG illustrations instead of photos | No image rights yet | Swap for licensed photos later |
| D5 | 2026-12-03 | Preview as **private Claude Artifact**, not a public deploy | Publishing a live site needs approval | — |
| D6 | 2026-12-03 | Static site (Node build) + Cloudflare Pages Function + Google Sheets CRM + Decap CMS | Free, fast, no server to maintain | Yes |
| D7 | 2026-12-03 | Estimator ships a **precomputed grid of totals only**, no lodge rates in the browser | Elewana rates are confidential | — |
| D8 | 2026-12-03 | Hybrid procurement recommended (lodges direct + DMC for ground/emergency), final call after RFQ answers | See BOOK-04 | Yes |
| D9 | 2026-12-03 | Open-jaw flights TLV→JRO / ZNZ→TLV | Direct seasonal flights both ways, no backtracking | Yes |
| D10 | 2026-12-03 | Proposed (owner decision): add a 3rd 'Signature' tier with premium lodges at ~$11–13k pp | Rack-based Luxury is above the Israeli market | Owner |
| D11 | 2026-12-03 | Recommended flagship: **B · Signature** (Lemala across the safari + Baraza) | Same quality (4.7–4.9), 3–28% cheaper than Classic, all safari lodge rates published | Owner |
| D12 | 2026-12-03 | $11–13k per couple (land) judged **not realistic** for full luxury; would need a separate Premium line | Non-lodging floor ≈ $7.5k leaves $161–252 pppn for lodging | Owner |
| D13 | 2026-12-03 | Agent channel needs 20–25% gross margin for a workable 50/50 split; **no final commission set** | 12% policy gives agent ~6%, us ~4% | Owner |
| D14 | 2026-12-03 | Closed lodges are priced with a named substitute (engine `closed_substitute`) | Apr–May were priced on closed lodges | — |
| D15 | 2026-12-03 | **No NYIKARA price anywhere public** until NET is verified in writing; only market ranges with sources, official fees, and lodges' own published rates labelled as such | Brief: no unverified prices | Yes, per journey when verified |
| D16 | 2026-12-03 | Compare procurement models at the **same market sell price**, not the same margin % | Same-margin comparison hid M3's advantage | — |
| D17 | 2026-12-03 | Start with **M1/M2** (one DMC); move to M3 (direct NET) with 2–3 lodge groups after 10–15 bookings | M3 wins 925/960 scenarios but needs STO contracts and adds ops risk | Owner |
| D18 | 2026-12-03 | Green-season floor in ₪, not only % (margin 15% fails ₪9k/couple on short trips in low season) | 205/228 couple scenarios pass at 15% | Yes |
| D19 | 2026-12-03 | Proposed partner terms: referral 5% (7% from 3rd booking), B2B agents 8%, benefits clubs = client discount; paid only after full payment + travel + signed agreement | Keeps every booking profitable (NY01 at 8% still +₪5.9k net) | Owner |
| D20 | 2026-12-03 | Quotes: price printed only when verified + owner-approved + valid (quote generator gate) | Avoids accidental binding prices | — |
| D21 | 2026-12-03 | No cash, ever; hosted payment page only; no passports/cards in CRM | Cash law (≤10%/₪6k) + privacy amendment 13 | — |
| D22 | 2026-12-03 | Scheduled supplier check-in changed to **report-only** (no automatic follow-ups) | Parallel sender on the same mailbox | — |
| D23 | 2026-12-03 | Supplier quotes requiring **cash on arrival** are not acceptable as-is; balance must be paid before travel by traceable transfer | D21, client-money protection | — |
| D24 | 2026-12-03 | No NYIKARA sell price until **3 comparable written NETs** for the same scenario | Model 2.5–3× above Another World; first NET far below engine land cost | Owner |
