# Operations — run, seed, test, deploy

## Run locally / private preview
```bash
cd nyikara/partner-cloud
npm ci                       # qrcode (+ optional @anthropic-ai/sdk)
cp .env.example .env         # set SESSION_SECRET to a long random string
npm run seed                 # creates data/partner-cloud.db and data/test-accounts.json
npm start                    # http://localhost:8787/partners/   (public site stays at /)
```
Test accounts and passwords are generated at seed time into `data/test-accounts.json` (git-ignored, never committed).
Roles: admin, agency owner (Alpha), agent (Alpha), agent (Beta – second agency, for isolation tests), pending applicant.

## Tests
```bash
npm test          # 12 unit tests (pricing states, margin/commission, closures, FX, scope, guard, retrieval, parsing, security helpers, simulator)
node scripts/smoke.js   # every page, every role, he+en → no 4xx/5xx
npm run e2e       # Playwright full new-agent journey + security checks; screenshots → ../docs/screenshots
```

## Turning on live AI (only after a budget is approved)
`.env`: `AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY=…` (server-side only), `AI_MONTHLY_BUDGET_USD=<approved amount>`, optional `AI_PER_USER_DAILY_MESSAGES`. Install the optional SDK (`npm i @anthropic-ai/sdk`). With budget 0 or no key the Concierge stays in knowledge mode.

## Admin data entry that unlocks real sales (in this order)
1. Suppliers → mark agreements signed (with reference).
2. Rates → create a rate card from the supplier's price list (source, received date, validity), import CSV items, review, **Approve**.
3. Pricing policy + FX rates → set and approve.
4. Commission models → create; approval requires an agreement reference.
5. Media rights → register each supplier asset with licence, expiry and usage rights.
6. Products → move status from `awaiting_rates` to `bookable` once 1–5 exist.
7. Knowledge → approve pending items (each needs he+en answer, source and verification date).

## Production deployment (NOT done — requires owner approval)
* Postgres 15+: `CREATE EXTENSION citext; CREATE EXTENSION vector;` then `db/schema.postgres.sql`; port `src/db.js` to `pg` with per-request `SET LOCAL`.
* `NODE_ENV=production` (enables HSTS, Secure cookies), `SEED_TEST_ACCOUNTS=false`, `SEED_ON_START=false`.
* Reverse proxy with TLS; set `PUBLIC_BASE_URL`; daily DB backups + restore test; log shipping for `audit_log`.
* Email provider for password reset/notifications; payment provider only after legal terms.
