# Security report — NYIKARA Partner Cloud (private preview)

Scope: application code in `partner-cloud/`. Method: design review + automated checks (unit, E2E security steps).
No third-party penetration test has been done yet; one is recommended before launch.

## Controls implemented
| Area | Control | Verified by |
|---|---|---|
| Authentication | scrypt (N=16384) per-user salt; login rate-limited per IP and per email; lockout after 5 failures for 15 min; pending/suspended accounts cannot sign in | E2E step 4, unit tests |
| Sessions | 32-byte random token, only its SHA-256 stored; cookie `HttpOnly; SameSite=Lax; Path=/partners` (+`Secure` in production); 7-day expiry; password change signs out other sessions | code review |
| RBAC | Routes declare `public / user / owner / admin`; admin pages reject agents (403) | smoke + E2E |
| Tenant isolation / IDOR | All agency data filtered by `scope(ctx)` built from the session only; client ownership re-checked on quote creation; Postgres RLS policies (`db/schema.postgres.sql`) as a second layer | E2E "another agency cannot open this quote, client or booking" |
| CSRF | Per-session token on every POST (form field or header, constant-time compare) + same-origin check | E2E CSRF step |
| XSS | All output HTML-escaped by default; strict CSP with per-request nonce, no inline handlers; client-side rendering uses `textContent`; link allow-list in chat | E2E XSS step |
| SQL injection | Parameterised statements only (no string-built SQL with user input) | code review |
| Headers | CSP, `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, COOP, `X-Robots-Tag: noindex` (private preview), HSTS in production | E2E headers step |
| Abuse | Global 600 req/min/IP; login, apply, enquiry, quiz (10/h), concierge (daily per user) limits persisted in DB; honeypots on public forms; 1.2 MB body cap | code review |
| Share links | 24-byte random token, stored hashed; expiry 7/14/30 days; revocable; disabled if agent/agency suspended; expired quote price never shown | E2E |
| Open redirect / SSRF | Redirects allow only relative `/partners/...` paths; QR endpoint only encodes own paths; no server-side fetch of user URLs | code review |
| Uploads | Only logo as a validated image data URL (type + size ≤200 KB), re-checked server-side; no file system writes | E2E branding step |
| CSV export | Formula-injection neutralised (`=`,`+`,`-`,`@` prefixed) | code review |
| Secrets | API key and secrets only in server env; nothing commercial or secret shipped to the browser; `.env` and `data/` git-ignored | code review |
| Commercial confidentiality | Cost/margin stripped from non-admin responses; AI output screened for cost/margin terms; RLS hides `quote_internals`, rate cards and policy from non-admins | unit + E2E |
| AI safety | Prompt-injection screen on input; retrieved text sanitised; tools are the only way to act; no pricing by the model; budget + per-user caps; usage audited | E2E steps 12–13 |
| Audit | Security- and money-relevant actions written to `audit_log` (append-only in Postgres) | admin audit view |

## Known gaps / recommendations before launch
1. **Password reset by email** is not implemented (no email provider) — admins reset manually today.
2. **2FA** for admin accounts — recommended (TOTP).
3. Postgres + RLS schema is written but **not deployed/tested**; port `db.js` and add an RLS test suite.
4. External penetration test and dependency scanning in CI.
5. Rate limits are per-instance DB rows; move to a shared store when scaling out.
6. Data-retention job (auto-delete old leads/chat) — policy needs owner decision.
