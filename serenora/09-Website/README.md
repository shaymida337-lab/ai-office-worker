# NYIKARA website
Static, bilingual (he RTL / en LTR), no framework. `node build.js` → `dist/`; `--preview` adds the draft banner, noindex and robots Disallow, and disables form sending.
- Content: `src/content/*.js` · layout/SEO: `src/templates.js` · art: `src/art.js` (original SVG) · CSS/JS: `src/assets/`
- Estimator: build precomputes totals from `../05-Pricing/engine` into `dist/assets/data/estimator-2027.json` (no lodge rates shipped).
- Leads: `functions/api/lead.js` (Cloudflare Pages Function; env TURNSTILE_SECRET, CRM_WEBHOOK_URL, CRM_WEBHOOK_TOKEN) → `crm-webhook.gs` (Google Sheets). Turnstile widget to add to forms at launch.
- CMS: `static-admin/config.yml` (Decap) · Security headers: `dist/_headers` (CSP allows inline scripts for the non-blocking font loader; tighten with hashes later).
- QA: `node qa/qa.js` (Playwright) · Lighthouse results in `../15-QA/lighthouse`.
