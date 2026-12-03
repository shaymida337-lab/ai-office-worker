# Domains, trademarks and Vercel preview – phase 4

**Date:** 2026-12-03 · **Nothing purchased, nothing registered, nothing published to the public.**

## 1. Domains

| Domain | Status | Evidence | Price | Note |
|---|---|---|---|---|
| nyikara.com | **Available** | Vercel registrar API `availability: true`; Verisign RDAP 404; DNS NXDOMAIN | $12.03/yr (Vercel) | Not purchased – approval A23 |
| nyikara.co.il | **Appears unregistered** | whois.com: no ISOC record (control walla.co.il returns a record); DNS NXDOMAIN; whois.isoc.org.il port 43 blocked from the test environment | Typically ₪~60–100/yr at an accredited registrar (not verified) | Vercel doesn't sell .co.il → confirm at an ISOC-accredited registrar |

Recommendation: buy both together (cybersquatting protection), .com as the main site with a Hebrew /he section, .co.il redirect.

## 2. Trademarks

| Registry | Result | Status |
|---|---|---|
| WIPO Global Brand DB | Phase 3 check (`17-Procurement/TRADEMARK-NYIKARA-prelim.md`) – not repeated | Done |
| USPTO | "NYIKARA": **0 records**. "NYIKA": registration 8521533, class 18 (bags), Global KMK LLC – different class and goods, not a conflict for travel services (class 39) | Done (Alexandria uspto-gov) |
| Israeli Patent Office (ILPO) | trademarks.justice.gov.il is a JavaScript app – not searchable automatically | **Manual – owner/lawyer** |
| EUIPO / TMview | Not checked automatically | **Manual** |

Preliminary conclusion: no identical marks found in the checked registries. **This is not a legal opinion**; before investing in branding, a search by a trademark attorney (classes 39, 43) and, if decided, filing in Israel (fee ≈ ₪1,700+ per class – check the current tariff).

## 3. Vercel – separate preview project (A20)

| Item | Value |
|---|---|
| Project | `nyikara-preview` (separate, not linked to git, does not touch other projects) |
| Deployment | Direct upload of `09-Website/dist` via the API |
| URL | https://nyikara-preview.vercel.app (+ `nyikara-preview-shay-mida-s-projects.vercel.app`) |
| Protection | **Vercel Authentication on all addresses** (`ssoProtection: all`) – only the account owner, after login |
| Headers | `X-Robots-Tag: noindex, nofollow`, security headers, in `vercel.json` of the deployment |
| Cost | ₪0 (Hobby) |

**Incident report:** on the first deployment the default protection on Hobby ("all except custom domains") left the production alias **open to the public for about a minute** (HTTP 200). Fixed immediately to protection on all addresses; all 3 addresses checked → 302 to Vercel login. The pages carried noindex and no prices, and the URL was not distributed anywhere.

**Still manual (B19):** the "Ignored Build Step" on the two AI-Office-Worker backend projects – the change via API was blocked by permissions in this session. Dashboard → each project → Settings → Git → Ignored Build Step → command from `VERCEL-FIX.md §3`. NYIKARA's branch is already excluded via the root `vercel.json`.

**Sharing the preview with someone else:** on Hobby it is not possible to add viewers without Pro; options: (a) Vercel "Shareable Link" for a specific deployment, (b) temporary removal of protection – both require your approval.
