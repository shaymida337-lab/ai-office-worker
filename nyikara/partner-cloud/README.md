# NYIKARA Partner Cloud

B2B partner platform for travel agents selling NYIKARA Tanzania & Zanzibar journeys — learn, market, quote, sell and request availability. Private preview; not public.

```bash
npm ci && cp .env.example .env && npm run seed && npm start   # → http://localhost:8787/partners/
npm test && node scripts/smoke.js && npm run e2e
```

* Node ≥ 22.13, no framework, SQLite for preview (`node:sqlite`), PostgreSQL + RLS for production (`db/schema.postgres.sql`).
* Docs: `../docs/` — architecture, operations, security, tests, privacy, status (README, Hebrew).
* Never commit `.env` or `data/`. Test accounts are generated into `data/test-accounts.json`.
