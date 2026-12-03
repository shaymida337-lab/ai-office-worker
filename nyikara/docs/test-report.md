# Test report

Run: 2026-12-03T19:53:06.743Z against a fresh seeded database (private preview, localhost).

| Suite | Result |
|---|---|
| Unit tests (node:test, 12 cases) | **12 / 12 pass** |
| Smoke — every page × role (admin, owner, agent) × he/en | **all pages 2xx/3xx** |
| Browser E2E (Playwright, Chromium) | **40 / 40 pass**, browser console errors: 0 |

Viewports: desktop 1440×900, tablet 834×1112, mobile 390×844 (2× screenshots in `screenshots/`).

## E2E steps (full new-agent journey)

1. ✅ Landing page renders (he)
2. ✅ Landing page renders (en)
3. ✅ Agent applies to join
4. ✅ Pending applicant cannot sign in
5. ✅ Admin signs in and sees launch blockers
6. ✅ Admin approves the new agency
7. ✅ Approved agent signs in → dashboard
8. ✅ Completes all available chapters and passes the final exam
9. ✅ Certificate is publicly verifiable by QR link
10. ✅ Browses catalogue and the flagship journey
11. ✅ Asks the Concierge (drawer) and gets a sourced answer
12. ✅ Concierge opens a clarification instead of inventing commercial terms
13. ✅ Concierge refuses prompt injection / internal-data requests
14. ✅ Concierge prepares a sales package for “4 clients in September”
15. ✅ Quick quote with no approved rates is BLOCKED with reasons (no estimate shown)
16. ✅ Training quote on the SAMPLE card is watermarked and not shareable
17. ✅ Agency owner uploads a logo and brand colour
18. ✅ Sales Center: preview the branded package before sharing
19. ✅ Creates a secure, expiring share link (agent sends it themselves)
20. ✅ Client opens the shared page and sends an enquiry (attributed to the agent)
21. ✅ Submits an availability request (non-binding) from the blocked quote
22. ✅ Admin moves the request to "checking availability"; agent sees the timeline
23. ✅ Commission Center shows “no approved model” (nothing invented)
24. ✅ Sets up a personal sales page with QR
25. ✅ Simulator: a pressure/guarantee reply is penalised
26. ✅ Screen /partners/app/knowledge
27. ✅ Screen /partners/app/marketing
28. ✅ Screen /partners/app/trust
29. ✅ Screen /partners/app/academy/african-luxury-travel-specialist
30. ✅ Admin screen /partners/admin/rates/1
31. ✅ Admin screen /partners/admin/knowledge
32. ✅ Admin screen /partners/admin/pricing
33. ✅ Responsive tablet (he + en)
34. ✅ Responsive mobile (he + en)
35. ✅ Tenant isolation: another agency cannot open this quote, client or booking (IDOR)
36. ✅ CSRF: POST without token is rejected
37. ✅ XSS: script in client name is rendered as text
38. ✅ Security headers (CSP, nosniff, frame) present
39. ✅ Public website is preserved at /
40. ✅ No browser console errors / page errors

## What the E2E covers
Application → admin approval → first login → academy lessons + exam → certificate + public QR verification → catalogue → Concierge (drawer + sales package) → quote (blocked without approved rates; sample mode watermarked) → branding → Sales Center preview → share link → client view on mobile → client enquiry → CRM → availability request → commissions → personal page + QR → simulator scoring → knowledge, marketing, trust → admin screens → responsive checks → security checks (IDOR across agencies, CSRF, XSS, headers) → public website still served at /.

## Not covered by automated tests
* Live-AI mode (no key/budget by design) — the tool loop is unit-reviewed but not exercised against the API.
* Real email, payments, Postgres RLS (schema written, not deployed).
* Load testing and third-party penetration test (recommended before launch).
