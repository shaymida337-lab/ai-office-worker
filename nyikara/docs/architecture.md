# NYIKARA Partner Cloud — Architecture

## Overview
```
Browser (he RTL / en LTR, server-rendered HTML + small progressive-enhancement JS)
   │  HTTPS, cookie session (pc_sid, HttpOnly, SameSite=Lax, Path=/partners)
   ▼
server.js  (Node ≥22.13, no framework)
   ├─ security layer: headers+CSP nonce · origin check · CSRF · body limit · rate limits
   ├─ router  route(method, pattern, handler, auth: public|user|owner|admin)
   ├─ /            → public-site-snapshot (existing NYIKARA website, untouched)
   ├─ /partners/   → src/routes/public.js  (landing, login, apply, agent pages, share links, verify, QR)
   ├─ /partners/app→ src/routes/agent.js + learn.js
   └─ /partners/admin → src/routes/admin.js
        │
        ├─ src/pricing.js      Quote engine (pure, deterministic)
        ├─ src/sales/*         quotes, client message drafts
        ├─ src/ai/*            concierge, guard (injection/leak screens), knowledge retrieval, provider (budget)
        ├─ src/catalog.js      products, lodges, tiers
        ├─ src/scope.js        tenant scope from the session only
        └─ src/db.js           node:sqlite (preview)  ⇄  db/schema.postgres.sql (production target, RLS)
```

## Module map (requirement → implementation)
| Requirement | Where |
|---|---|
| Agent Dashboard | `/partners/app` (agent.js) |
| AI Concierge (he/en, sources, tools, clarifications, demo mode) | `src/ai/concierge.js`, `guard.js`, `knowledge.js`, `provider.js`; drawer + `/partners/app/concierge` |
| Product catalogue, flagship Signature | `src/catalog.js`, `/partners/app/catalog`, product pages with tiers |
| Quick Quote engine | `src/pricing.js`, `src/sales/quotes.js`, `/partners/app/quote` |
| One-Click Sales Center | `/partners/app/sales` + `src/views/bundle.js` (preview / share / print) |
| Personal agent pages + QR + attribution | `/partners/a/:slug`, `/partners/qr.svg` |
| Marketing Center + media rights | `/partners/app/marketing`, admin media rights |
| Academy (20 chapters + product course), certification + QR verify | `learn.js`, `src/seed/academy.js`, `/partners/verify/:token` |
| AI Sales Simulator (10 personas, scoring) | `learn.js` (`PERSONAS`, `scoreSim`) |
| Knowledge Center | `src/seed/knowledge.js`, `/partners/app/knowledge` |
| CRM | `/partners/app/clients` (board/list, notes, tasks, CSV export, erase) |
| Booking Center (requests only) | `/partners/app/bookings` |
| Commission Center | `/partners/app/commissions`, admin commission models |
| Admin Command Center | `/partners/admin/*` |
| Trust Center | `/partners/app/trust` |

## Pricing engine — the three states
* **final** – an *approved* rate card whose validity covers every travel date, every required item present, an approved pricing policy (markup, minimum margin, FX buffer, reserve, tax) and current FX. The quote stores rate-card id, version, source and `valid_to`.
* **blocked** – any missing/expired item. The agent sees the list of blockers (bilingual). No number is shown.
* **sample** – the fictional training rate card; watermarked "SAMPLE", cannot be shared, sent or booked.

Agents receive only `sell` (client price per currency) and their allowed commission. Cost, margin and policy live in
`internal`, which is deleted before any non-admin response and, in Postgres, in `quote_internals` (admin-only RLS).

## AI Concierge
* **Knowledge mode** (default, `AI_PROVIDER=none`): deterministic intents — build a sales package, draft a client message, answer from approved knowledge (score ≥ 0.9, with source + verification date), otherwise open a clarification ticket to NYIKARA. Clearly labelled as demo/knowledge mode.
* **Live mode** (`AI_PROVIDER=anthropic` + key + monthly budget > 0): model tool loop with controlled tools only (search knowledge, list products, create quote via the engine, open clarification, draft message). The model never computes prices; tool results are sanitised; output is screened for cost/margin leakage; per-user daily message cap and monthly USD budget; every call recorded in `ai_usage`.
* Provider is swappable in `src/ai/provider.js` (single `config()` / `guard()` / `record()` surface).

## Data & tenancy
* Every agency-owned query is built with `scope(ctx)` derived from the session — never from request parameters.
* Production: PostgreSQL 15+ with `FORCE ROW LEVEL SECURITY`; the app sets `app.user_id / app.agency_id / app.role` per transaction (`db/schema.postgres.sql`). The SQLite preview enforces the same rules in the application layer and is covered by the IDOR E2E test.

## Design system
Original palette: cream `#F6F1E7`, deep green `#173726`, soft gold `#B8925A`, charcoal `#2A2A28`; serif display + clean sans body; generous spacing, rounded 18–22 px cards, line icons; illustrations are NYIKARA's own SVG scenes. Logical CSS properties make one stylesheet serve RTL and LTR. Breakpoints tested: 1440 desktop, 834 tablet, 390 mobile (bottom navigation on mobile).
