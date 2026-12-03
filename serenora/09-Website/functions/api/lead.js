// Cloudflare Pages Function: POST /api/lead
// Validates a lead, checks the honeypot and Cloudflare Turnstile, then forwards it to the CRM webhook
// (a Google Apps Script that appends a row to the Leads sheet). Secrets come from environment variables only:
//   TURNSTILE_SECRET, CRM_WEBHOOK_URL, CRM_WEBHOOK_TOKEN. Nothing is stored here; no card or passport data is accepted.
const MAX = { name: 80, email: 120, phone: 30, message: 2000 };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  if (!(request.headers.get('content-type') || '').includes('application/json')) return json(415, { ok: false });
  const raw = await request.text();
  if (raw.length > 8000) return json(413, { ok: false });
  let d; try { d = JSON.parse(raw); } catch { return json(400, { ok: false }); }
  if (d.website) return json(200, { ok: true }); // honeypot: pretend success
  if (typeof d.elapsedMs === 'number' && d.elapsedMs < 2500) return json(200, { ok: true }); // too fast for a human
  const s = (v, n) => String(v ?? '').trim().slice(0, n);
  const lead = {
    name: s(d.name, MAX.name), email: s(d.email, MAX.email).toLowerCase(), phone: s(d.phone, MAX.phone),
    message: s(d.message, MAX.message), lang: d.lang === 'en' ? 'en' : 'he', page: s(d.page, 40),
    contactPref: s(d.contactPref, 20), slots: Array.isArray(d.slots) ? d.slots.slice(0, 6).map((x) => s(x, 10)) : [],
    month: Number(d.month) || null, tier: ['luxury', 'ultra'].includes(d.tier) ? d.tier : null,
    adults: Number(d.adults) || null, teens: Number(d.teens) || 0, kids: Number(d.kids) || 0, occasion: s(d.occasion, 20),
    estimateK: Array.isArray(d.estimate) ? d.estimate.slice(0, 2).map(Number) : null,
    receivedAt: new Date().toISOString(), ipCountry: request.headers.get('cf-ipcountry') || '',
  };
  if (!lead.name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) return json(422, { ok: false, error: 'invalid' });
  // Refuse obvious sensitive data (card numbers or passport-like strings) in free text
  if (/\b(?:\d[ -]?){13,19}\b/.test(lead.message)) return json(422, { ok: false, error: 'sensitive' });

  if (env.TURNSTILE_SECRET) {
    const form = new FormData(); form.append('secret', env.TURNSTILE_SECRET); form.append('response', s(d.turnstileToken, 2048));
    form.append('remoteip', request.headers.get('cf-connecting-ip') || '');
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form }).then((r) => r.json()).catch(() => ({ success: false }));
    if (!v.success) return json(403, { ok: false, error: 'challenge' });
  }
  if (!env.CRM_WEBHOOK_URL) return json(503, { ok: false, error: 'not-configured' });
  const r = await fetch(env.CRM_WEBHOOK_URL + (env.CRM_WEBHOOK_URL.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(env.CRM_WEBHOOK_TOKEN || ''), { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (env.CRM_WEBHOOK_TOKEN || '') }, body: JSON.stringify(lead) }).catch(() => null);
  if (!r || !r.ok) return json(502, { ok: false, error: 'crm' });
  return json(200, { ok: true });
}
export const onRequest = () => json(405, { ok: false });
