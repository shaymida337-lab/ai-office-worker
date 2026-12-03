'use strict';
// Smoke test: signs in as each test role and requests every main page; fails on any 5xx.
const fs = require('node:fs');
const path = require('node:path');
const BASE = process.env.BASE || 'http://localhost:8787';
const creds = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'test-accounts.json'), 'utf8'));
async function login(email, password) {
  const r = await fetch(`${BASE}/partners/login`, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: BASE }, body: new URLSearchParams({ email, password }) });
  const c = (r.headers.get('set-cookie') || '').split(';')[0];
  return { cookie: c, status: r.status, loc: r.headers.get('location') };
}
const AGENT = ['/partners/app', '/partners/app/catalog', '/partners/app/catalog/signature-12', '/partners/app/catalog/signature-12?tier=ultra', '/partners/app/quotes/new', '/partners/app/quotes', '/partners/app/concierge',
  '/partners/app/sales', '/partners/app/sales?product=honeymoon-10&preview=1&dl=en', '/partners/app/marketing', '/partners/app/page', '/partners/app/clients', '/partners/app/clients?view=list', '/partners/app/clients/new', '/partners/app/clients/export.csv',
  '/partners/app/bookings', '/partners/app/bookings/new', '/partners/app/commissions', '/partners/app/academy', '/partners/app/academy/african-luxury-travel-specialist', '/partners/app/academy/african-luxury-travel-specialist/meet-nyikara',
  '/partners/app/academy/african-luxury-travel-specialist/day-by-day', '/partners/app/academy/african-luxury-travel-specialist/seasons', '/partners/app/academy/african-luxury-travel-specialist/final-exam', '/partners/app/simulator', '/partners/app/knowledge', '/partners/app/knowledge?q=visa',
  '/partners/app/certificates', '/partners/app/trust', '/partners/app/support', '/partners/app/profile', '/partners/app/notifications', '/partners/app/search?q=zanzibar', '/partners/admin'];
const ADMIN = ['/partners/admin', '/partners/admin/agencies', '/partners/admin/products', '/partners/admin/products/signature-12', '/partners/admin/rates', '/partners/admin/rates/1', '/partners/admin/pricing', '/partners/admin/commissions',
  '/partners/admin/knowledge', '/partners/admin/academy', '/partners/admin/media', '/partners/admin/bookings', '/partners/admin/support', '/partners/admin/suppliers', '/partners/admin/trust', '/partners/admin/ai', '/partners/admin/audit'];
(async () => {
  let fail = 0;
  for (const role of ['agent', 'agency_owner', 'admin']) {
    const c = creds.find((x) => x.role === role && x.status === 'active');
    const s = await login(c.email, c.password);
    for (const lang of ['he', 'en']) for (const p of role === 'admin' ? ADMIN.concat(['/partners/app', '/partners/app/catalog']) : AGENT) {
      const r = await fetch(`${BASE}${p}${p.includes('?') ? '&' : '?'}lang=${lang}`, { headers: { Cookie: s.cookie }, redirect: 'manual' });
      const bad = r.status >= 500 || (r.status >= 400 && !(p === '/partners/admin' && role !== 'admin'));
      if (bad) { fail++; console.log('FAIL', role, lang, r.status, p); }
    }
    console.log(`${role}: login ${s.status} -> ${s.loc}`);
  }
  console.log(fail ? `${fail} failures` : 'all pages OK');
  process.exit(fail ? 1 : 0);
})();
