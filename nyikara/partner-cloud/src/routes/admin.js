'use strict';
// Admin Command Center (role 'admin' only — enforced by the router).
const db = require('../db');
const sec = require('../security');
const i18n = require('../i18n');
const ui = require('../views/ui');
const cat = require('../catalog');
const provider = require('../ai/provider');
const { BOOKING_STATUS } = require('./agent');
const { h } = sec;
const { icon, badge, notice, empty, csrfField, pageHeader } = ui;
const J = (s, d) => db.json(s, d);

const TABS = [['', 'סקירה', 'Overview'], ['agencies', 'סוכנויות', 'Agencies'], ['products', 'מוצרים', 'Products'], ['rates', 'מחירונים', 'Rates'], ['pricing', 'מדיניות ו־FX', 'Policy & FX'],
  ['commissions', 'עמלות', 'Commissions'], ['knowledge', 'ידע', 'Knowledge'], ['academy', 'אקדמיה', 'Academy'], ['media', 'מדיה', 'Media'], ['bookings', 'הזמנות', 'Bookings'],
  ['support', 'תמיכה', 'Support'], ['suppliers', 'ספקים', 'Suppliers'], ['trust', 'אמינות', 'Trust'], ['ai', 'AI', 'AI'], ['audit', 'יומן', 'Audit']];
function shell(ctx, tab, title, body) {
  const t = ctx.t;
  const m = { saved: ['נשמר.', 'Saved.'], approved: ['אושר.', 'Approved.'] }[ctx.query.m];
  ctx.page({ title, flash: m ? `<div class="flash">${notice('ok', h(t(...m)))}</div>` : '', body: `${pageHeader({ eyebrow: t('מרכז ניהול', 'Command Center'), title })}
    <nav class="tabs" style="overflow-x:auto">${TABS.map(([k, he, en]) => `<a href="/partners/admin${k ? '/' + k : ''}" ${k === tab ? 'aria-current="page"' : ''}>${h(t(he, en))}</a>`).join('')}</nav>${body}` });
}
const back = (ctx, to, m = 'saved') => ctx.redirect(`${to}?m=${m}`);
const sel = (name, opts, cur, label) => `<select name="${name}" aria-label="${h(label || name)}">${opts.map((o) => `<option value="${h(o)}"${o === cur ? ' selected' : ''}>${h(o)}</option>`).join('')}</select>`;
const row = (ctx, action, inner, btn) => `<form method="post" action="${action}" class="row" style="gap:6px;flex-wrap:wrap">${csrfField(ctx)}${inner}<button class="btn sm secondary">${h(btn || ctx.t('שמירה', 'Save'))}</button></form>`;

module.exports = (app) => {
  // ---------- Overview & launch blockers ----------
  app.get('/partners/admin', (ctx) => {
    const t = ctx.t;
    const n = (sql, ...a) => db.get(sql, ...a).n;
    const k = {
      pendingAg: n("SELECT COUNT(*) n FROM agencies WHERE status='pending'"), agencies: n("SELECT COUNT(*) n FROM agencies WHERE status='active'"), agents: n("SELECT COUNT(*) n FROM users WHERE status='active' AND role<>'admin'"),
      quotes: n('SELECT COUNT(*) n FROM quotes'), bookings: n("SELECT COUNT(*) n FROM booking_requests WHERE status NOT IN ('declined','cancelled')"), clar: n("SELECT COUNT(*) n FROM clarifications WHERE status='open'"),
      tickets: n("SELECT COUNT(*) n FROM support_tickets WHERE status='open'"), certs: n("SELECT COUNT(*) n FROM certificates WHERE status='valid'"),
    };
    const rates = n("SELECT COUNT(*) n FROM rate_cards WHERE status='approved' AND valid_to>=date('now')");
    const policy = db.get('SELECT approved FROM pricing_policy WHERE id=1')?.approved;
    const comm = n("SELECT COUNT(*) n FROM commission_models WHERE status='approved'");
    const fx = n("SELECT COUNT(*) n FROM fx_rates WHERE as_of >= date('now','-7 day')");
    const media = n("SELECT COUNT(*) n FROM media_assets WHERE status='approved' AND owner<>'NYIKARA'");
    const signed = n("SELECT COUNT(*) n FROM suppliers WHERE agreement_status='signed'");
    const ai = provider.config();
    const blockers = [
      [t('מחירון ספקים מאושר ובתוקף', 'Approved, valid supplier rate card'), rates > 0], [t('מדיניות תמחור מאושרת', 'Approved pricing policy'), !!policy], [t('שערי מטבע עדכניים (≤7 ימים)', 'Current FX rates (≤7 days)'), fx > 0],
      [t('מודל עמלות מאושר בהסכם', 'Commission model approved by agreement'), comm > 0], [t('הסכמי ספקים חתומים', 'Signed supplier agreements'), signed > 0], [t('זכויות מדיה מספקים', 'Supplier media rights'), media > 0],
      [t('תנאי הזמנה, תשלום וביטול מאושרים משפטית', 'Legally approved booking, payment & cancellation terms'), false], [t('ספק סליקה + הגנת כספי לקוחות', 'Payment provider + client-money protection'), false],
      [t('שירות דוא״ל (איפוס סיסמה, התראות)', 'Email service (password reset, notifications)'), false], [t('מסד PostgreSQL בייצור עם RLS וגיבויים', 'Production PostgreSQL with RLS and backups'), false],
      [t('ספק AI + תקציב חודשי', 'AI provider + monthly budget'), ai.live], [t('בדיקת פרטיות (GDPR / חוק הגנת הפרטיות)', 'Privacy review (GDPR / Israeli Privacy Protection Law)'), false],
    ];
    const body = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin:16px 0">${[
      [t('ממתינות לאישור', 'Pending agencies'), k.pendingAg, '/partners/admin/agencies'], [t('סוכנויות פעילות', 'Active agencies'), k.agencies], [t('סוכנים פעילים', 'Active agents'), k.agents], [t('הצעות', 'Quotes'), k.quotes],
      [t('בקשות זמינות פתוחות', 'Open availability requests'), k.bookings, '/partners/admin/bookings'], [t('בירורים פתוחים', 'Open clarifications'), k.clar, '/partners/admin/knowledge'], [t('פניות תמיכה', 'Open tickets'), k.tickets, '/partners/admin/support'], [t('תעודות', 'Certificates'), k.certs]]
      .map(([l, v, href]) => `<div class="metric"><div class="l">${h(l)}</div><div class="v num">${href ? `<a href="${href}">${v}</a>` : v}</div></div>`).join('')}</div>
      <div class="card"><h3>${h(t('חסמי השקה', 'Launch blockers'))}</h3><p class="small muted">${h(t('המערכת לא תציג מחיר סופי, עמלה או הזמנה מחייבת עד שכל התנאים הרלוונטיים יאושרו.', 'The system will not show a final price, a commission or a binding booking until the relevant conditions are approved.'))}</p>
        <ul class="list">${blockers.map(([l, ok]) => `<li><span>${h(l)}</span>${ok ? badge(ctx, 'approved') : badge(ctx, 'pending')}</li>`).join('')}</ul></div>`;
    shell(ctx, '', t('סקירה', 'Overview'), body);
  }, 'admin');

  // ---------- Agencies & users ----------
  app.get('/partners/admin/agencies', (ctx) => {
    const t = ctx.t;
    const ags = db.all('SELECT * FROM agencies ORDER BY status=\'pending\' DESC, id DESC');
    const users = db.all("SELECT id, agency_id, name, email, role, status, last_login_at FROM users WHERE role<>'admin' ORDER BY id");
    const body = ags.map((a) => `<div class="card" style="margin-top:12px"><div class="row between"><div><h3 style="margin:0">${h(a.name)}</h3><p class="xs muted" style="margin:0">${h(a.country || '')} · ${h(t('רישיון', 'licence'))}: ${h(a.license_no || '—')} · ${a.website ? `<a href="${h(a.website)}" rel="noopener" target="_blank">${h(a.website)}</a>` : '—'} · ${h(a.created_at)}</p></div>${badge(ctx, a.status)}</div>
      <div class="row" style="gap:12px;margin-top:10px;flex-wrap:wrap">${row(ctx, `/partners/admin/agencies/${a.id}`, sel('status', ['pending', 'active', 'suspended'], a.status, 'status'), t('עדכון סטטוס', 'Update status'))}
        ${row(ctx, `/partners/admin/agencies/${a.id}/whitelabel`, `<label class="check"><input type="checkbox" name="approved" value="1"${a.white_label_approved ? ' checked' : ''}> <span>${h(t('White label מאושר בהסכם', 'White label approved by agreement'))}${a.branding_mode === 'white_label' && !a.white_label_approved ? ` <span class="badge warn">${h(t('התבקש', 'requested'))}</span>` : ''}</span></label>`)}</div>
      <ul class="list">${users.filter((u) => u.agency_id === a.id).map((u) => `<li><div><b>${h(u.name)}</b> <span class="xs muted">${h(u.email)} · ${h(u.role)} · ${h(t('כניסה אחרונה', 'last login'))} ${h(u.last_login_at || '—')}</span></div>${row(ctx, `/partners/admin/users/${u.id}`, sel('status', ['pending', 'active', 'suspended', 'rejected'], u.status, 'status'))}</li>`).join('')}</ul></div>`).join('');
    shell(ctx, 'agencies', t('סוכנויות וסוכנים', 'Agencies & agents'), body || empty(t('אין סוכנויות', 'No agencies'), ''));
  }, 'admin');
  app.post('/partners/admin/agencies/:id', (ctx) => {
    const id = sec.int(ctx.params.id, 1, 1e9, 0); const st = sec.oneOf(ctx.body.status, ['pending', 'active', 'suspended'], 'pending');
    db.tx(() => {
      db.run('UPDATE agencies SET status=? WHERE id=?', st, id);
      if (st === 'active') db.run("UPDATE users SET status='active' WHERE agency_id=? AND role='agency_owner' AND status='pending'", id);
      if (st === 'suspended') db.run('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE agency_id=?)', id);
    });
    if (st === 'active') for (const u of db.all('SELECT id FROM users WHERE agency_id=?', id)) db.run('INSERT INTO notifications (user_id, title, link) VALUES (?,?,?)', u.id, 'Welcome to NYIKARA Partner Cloud — your account is approved.', '/partners/app/academy');
    db.audit(ctx, 'admin.agency_status', 'agency', id, { status: st });
    back(ctx, '/partners/admin/agencies');
  }, 'admin');
  app.post('/partners/admin/agencies/:id/whitelabel', (ctx) => {
    const id = sec.int(ctx.params.id, 1, 1e9, 0);
    db.run('UPDATE agencies SET white_label_approved=? WHERE id=?', ctx.body.approved === '1' ? 1 : 0, id);
    db.audit(ctx, 'admin.white_label', 'agency', id, { approved: ctx.body.approved === '1' });
    back(ctx, '/partners/admin/agencies');
  }, 'admin');
  app.post('/partners/admin/users/:id', (ctx) => {
    const id = sec.int(ctx.params.id, 1, 1e9, 0); const st = sec.oneOf(ctx.body.status, ['pending', 'active', 'suspended', 'rejected'], 'pending');
    db.run("UPDATE users SET status=? WHERE id=? AND role<>'admin'", st, id);
    if (st !== 'active') db.run('DELETE FROM sessions WHERE user_id=?', id);
    db.audit(ctx, 'admin.user_status', 'user', id, { status: st });
    back(ctx, '/partners/admin/agencies');
  }, 'admin');

  // ---------- Products ----------
  app.get('/partners/admin/products', (ctx) => {
    const t = ctx.t;
    const body = `<div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>${h(t('קוד', 'Code'))}</th><th>${h(t('מסלול', 'Journey'))}</th><th>${h(t('סטטוס מסחרי', 'Commercial status'))}</th><th>${h(t('דגל', 'Flagship'))}</th><th>v</th></tr></thead><tbody>
      ${cat.products(true).map((p) => `<tr><td>${h(p.code)}</td><td><a href="/partners/admin/products/${h(p.slug)}">${h(i18n.pick(ctx.lang, p.title))}</a></td><td>${row(ctx, `/partners/admin/products/${h(p.slug)}/status`, sel('status', ['draft', 'awaiting_rates', 'enquiries_only', 'bookable', 'retired'], p.status, 'status'))}</td><td>${p.flagship ? '★' : ''}</td><td>${p.version}</td></tr>`).join('')}</tbody></table></div>
      <p class="xs muted">${h(t('"ניתן להזמנה" (bookable) מותר רק לאחר אישור משפטי, מסחרי ותפעולי. גם אז, ההזמנה במערכת נשארת בקשה עד לאישור ידני.', '"Bookable" is allowed only after legal, commercial and operational approval. Even then, a booking in the system stays a request until manually confirmed.'))}</p>`;
    shell(ctx, 'products', t('מוצרים', 'Products'), body);
  }, 'admin');
  app.post('/partners/admin/products/:slug/status', (ctx) => {
    const st = sec.oneOf(ctx.body.status, ['draft', 'awaiting_rates', 'enquiries_only', 'bookable', 'retired'], 'awaiting_rates');
    db.run("UPDATE products SET commercial_status=?, updated_at=datetime('now') WHERE slug=?", st, ctx.params.slug);
    db.audit(ctx, 'admin.product_status', 'product', ctx.params.slug, { status: st });
    back(ctx, '/partners/admin/products');
  }, 'admin');
  app.get('/partners/admin/products/:slug', (ctx) => {
    const t = ctx.t; const p = cat.product(ctx.params.slug);
    if (!p) return ctx.error(404, 'לא נמצא', 'Not found');
    const f = (k, lang, v, rows = 2) => `<div class="field"><label>${h(k)} (${lang})</label><textarea name="${k}_${lang}" rows="${rows}" maxlength="2000">${h(v || '')}</textarea></div>`;
    const body = `<form method="post" action="/partners/admin/products/${h(p.slug)}" class="card stack" style="margin-top:12px">${csrfField(ctx)}<h3>${h(p.code)} · v${p.version}</h3>
      ${f('title', 'he', p.title.he, 1)}${f('title', 'en', p.title.en, 1)}${f('pitch', 'he', p.pitch.he)}${f('pitch', 'en', p.pitch.en)}
      ${f('incl', 'he', (p.incl.he || []).join('\n'), 6)}${f('incl', 'en', (p.incl.en || []).join('\n'), 6)}
      <label class="check"><input type="checkbox" name="flagship" value="1"${p.flagship ? ' checked' : ''}> <span>${h(t('חבילת דגל', 'Flagship'))}</span></label>
      <div class="field"><label>${h(t('מקור התוכן', 'Content source'))}</label><input name="source" value="${h(p.source || '')}" maxlength="200"></div>
      <button class="btn">${h(t('שמירה (גרסה חדשה)', 'Save (new version)'))}</button></form>`;
    shell(ctx, 'products', i18n.pick(ctx.lang, p.title), body);
  }, 'admin');
  app.post('/partners/admin/products/:slug', (ctx) => {
    const r = db.get('SELECT * FROM products WHERE slug=?', ctx.params.slug);
    if (!r) return ctx.error(404, 'לא נמצא', 'Not found');
    const d = J(r.data, {}); const b = ctx.body;
    d.title = { he: sec.clean(b.title_he, 200) || d.title.he, en: sec.clean(b.title_en, 200) || d.title.en };
    d.pitch = { he: sec.clean(b.pitch_he, 2000) || d.pitch.he, en: sec.clean(b.pitch_en, 2000) || d.pitch.en };
    d.incl = { he: sec.clean(b.incl_he, 4000).split('\n').map((x) => x.trim()).filter(Boolean), en: sec.clean(b.incl_en, 4000).split('\n').map((x) => x.trim()).filter(Boolean) };
    db.tx(() => {
      if (b.flagship === '1') db.run('UPDATE products SET flagship=0');
      db.run("UPDATE products SET data=?, flagship=?, source=?, version=version+1, updated_at=datetime('now'), verified_at=date('now') WHERE id=?", JSON.stringify(d), b.flagship === '1' ? 1 : r.flagship, sec.clean(b.source, 200) || r.source, r.id);
    });
    db.audit(ctx, 'admin.product_edit', 'product', r.code);
    back(ctx, `/partners/admin/products/${r.slug}`);
  }, 'admin');

  // ---------- Rate cards ----------
  app.get('/partners/admin/rates', (ctx) => {
    const t = ctx.t;
    const cards = db.all('SELECT c.*, (SELECT COUNT(*) FROM rate_items i WHERE i.rate_card_id=c.id) n FROM rate_cards c ORDER BY c.id DESC');
    const body = `${notice('warn', h(t('רק מחירון בסטטוס "מאושר" מפיק מחיר סופי. יש להזין רק נתונים ממסמכי ספקים אמיתיים, עם מקור ותאריך קבלה.', 'Only an "approved" rate card produces final prices. Enter only data from real supplier documents, with source and date received.')))}
      <div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>#</th><th>${h(t('שם', 'Name'))}</th><th>${h(t('גרסה', 'Version'))}</th><th>${h(t('תוקף', 'Valid'))}</th><th>${h(t('פריטים', 'Items'))}</th><th>${h(t('סטטוס', 'Status'))}</th></tr></thead><tbody>
      ${cards.map((c) => `<tr><td>${c.id}</td><td><a href="/partners/admin/rates/${c.id}">${h(c.name)}</a><div class="xs muted">${h(c.source)}</div></td><td>${h(c.version)}</td><td>${h(c.valid_from)} → ${h(c.valid_to)}</td><td class="num">${c.n}</td><td>${badge(ctx, c.status)}</td></tr>`).join('')}</tbody></table></div>
      <form method="post" action="/partners/admin/rates" class="card stack" style="margin-top:16px">${csrfField(ctx)}<h3>${h(t('מחירון חדש (טיוטה)', 'New rate card (draft)'))}</h3>
        <div class="form-row"><input name="name" placeholder="${h(t('שם', 'Name'))}" required maxlength="160" aria-label="name"><input name="version" placeholder="${h(t('גרסה', 'Version'))}" required maxlength="40" aria-label="version">${sel('currency', ['USD'], 'USD', 'currency')}</div>
        <input name="source" placeholder="${h(t('מקור (מסמך ספק, תאריך קבלה)', 'Source (supplier document, date received)'))}" required maxlength="300" aria-label="source">
        <div class="form-row"><label class="small">${h(t('התקבל', 'Received'))} <input type="date" name="received_at"></label><label class="small">${h(t('מתאריך', 'From'))} <input type="date" name="valid_from" required></label><label class="small">${h(t('עד', 'To'))} <input type="date" name="valid_to" required></label></div>
        <button class="btn sm">${h(t('יצירה', 'Create'))}</button></form>`;
    shell(ctx, 'rates', t('מחירונים', 'Rate cards'), body);
  }, 'admin');
  app.post('/partners/admin/rates', (ctx) => {
    const b = ctx.body;
    if (!sec.isDate(b.valid_from) || !sec.isDate(b.valid_to) || b.valid_to < b.valid_from || !sec.clean(b.source, 300)) return ctx.error(422, 'נתונים לא תקינים', 'Invalid data');
    const id = db.run("INSERT INTO rate_cards (name, version, currency, source, received_at, valid_from, valid_to, status) VALUES (?,?,?,?,?,?,?, 'draft')", sec.clean(b.name, 160), sec.clean(b.version, 40), 'USD', sec.clean(b.source, 300), sec.isDate(b.received_at) ? b.received_at : null, b.valid_from, b.valid_to).lastInsertRowid;
    db.audit(ctx, 'admin.rate_card_create', 'rate_card', id);
    ctx.redirect(`/partners/admin/rates/${id}`);
  }, 'admin');
  const KINDS = ['lodge_ppn', 'single_supp_pct', 'child_pct', 'vehicle_day', 'vehicle_fixed', 'park_fee_ppd', 'flight_pp', 'fixed_pp', 'addon_pp'];
  app.get('/partners/admin/rates/:id', (ctx) => {
    const t = ctx.t; const c = db.get('SELECT * FROM rate_cards WHERE id=?', sec.int(ctx.params.id, 1, 1e9, 0));
    if (!c) return ctx.error(404, 'לא נמצא', 'Not found');
    const items = db.all('SELECT * FROM rate_items WHERE rate_card_id=? ORDER BY kind, key, months', c.id);
    const editable = c.status === 'draft';
    const body = `<div class="card" style="margin-top:12px"><h3>${h(c.name)} · ${h(c.version)} ${badge(ctx, c.status)}</h3><p class="small">${h(c.source)} · ${h(c.valid_from)} → ${h(c.valid_to)}${c.approved_at ? ` · ${h(t('אושר', 'approved'))} ${h(c.approved_at)}` : ''}</p>
      ${c.status === 'sample' ? notice('warn', h(t('מחירון לדוגמה (בדיוני) — מפיק הצעות "דוגמה בלבד" שלא ניתן לשתף או להזמין.', 'Sample (fictional) card — produces "sample only" quotes that cannot be shared or booked.'))) : ''}
      ${editable ? row(ctx, `/partners/admin/rates/${c.id}/approve`, `<label class="check"><input type="checkbox" name="confirm" value="1" required> <span>${h(t('אני מאשר/ת שכל הפריטים הוזנו ממסמך ספק אמיתי ונבדקו', 'I confirm every item was entered from a real supplier document and checked'))}</span></label>`, t('אישור המחירון', 'Approve card')) : ''}
      ${c.status === 'approved' ? row(ctx, `/partners/admin/rates/${c.id}/supersede`, '', t('סימון כמוחלף', 'Mark superseded')) : ''}</div>
      <div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>kind</th><th>key</th><th>months</th><th>amount (USD)</th><th>note</th>${editable ? '<th></th>' : ''}</tr></thead><tbody>
      ${items.map((i) => `<tr><td>${h(i.kind)}</td><td>${h(i.key)}</td><td>${h(i.months)}</td><td class="num">${i.amount}</td><td class="xs">${h(i.note || '')}</td>${editable ? `<td><form method="post" action="/partners/admin/rates/${c.id}/items/${i.id}/delete">${csrfField(ctx)}<button class="btn ghost sm" aria-label="delete">${icon('x')}</button></form></td>` : ''}</tr>`).join('')}</tbody></table></div>
      ${editable ? `<form method="post" action="/partners/admin/rates/${c.id}/items" class="card stack" style="margin-top:12px">${csrfField(ctx)}<h3>${h(t('הוספת פריטים', 'Add items'))}</h3>
        <p class="xs muted">${h(t('שורה לכל פריט: kind,key,months,amount,note. דוגמאות מפתחות: lodge slug (lodge_ppn), area (park_fee_ppd), route (flight_pp), private_vehicle (vehicle_day), <lodge|*|park>:<min>-<max> (child_pct).', 'One item per line: kind,key,months,amount,note. Key examples: lodge slug (lodge_ppn), area (park_fee_ppd), route (flight_pp), private_vehicle (vehicle_day), <lodge|*|park>:<min>-<max> (child_pct).'))}</p>
        <p class="xs muted">${h(t('slugs של לודג׳ים', 'Lodge slugs'))}: ${db.all('SELECT slug FROM lodges ORDER BY slug').map((l) => h(l.slug)).join(', ')}</p>
        <textarea name="csv" rows="8" dir="ltr" placeholder="lodge_ppn,lemala-mara-tented-camp,6-10,0,per person per night sharing"></textarea><button class="btn sm">${h(t('הוספה', 'Add'))}</button></form>` : ''}`;
    shell(ctx, 'rates', c.name, body);
  }, 'admin');
  app.post('/partners/admin/rates/:id/items', (ctx) => {
    const c = db.get("SELECT * FROM rate_cards WHERE id=? AND status='draft'", sec.int(ctx.params.id, 1, 1e9, 0));
    if (!c) return ctx.error(409, 'ניתן לערוך רק מחירון בטיוטה', 'Only draft cards can be edited');
    let n = 0; const errs = [];
    for (const [i, line] of String(ctx.body.csv || '').split('\n').entries()) {
      const s = line.trim(); if (!s) continue;
      const [kind, key, months, amount, ...note] = s.split(',').map((x) => x.trim());
      const amt = Number(amount);
      if (!KINDS.includes(kind) || !key || !/^\d{1,2}(-\d{1,2})?(,\d{1,2}(-\d{1,2})?)*$/.test(months || '') || !Number.isFinite(amt) || amt < 0) { errs.push(i + 1); continue; }
      db.run('INSERT INTO rate_items (rate_card_id, kind, key, months, amount, note) VALUES (?,?,?,?,?,?)', c.id, kind, key.slice(0, 120), months, amt, note.join(',').slice(0, 200) || null); n++;
    }
    db.audit(ctx, 'admin.rate_items_add', 'rate_card', c.id, { n, errors: errs.length });
    if (errs.length) return ctx.error(422, `נוספו ${n} פריטים. שורות שגויות: ${errs.join(', ')}`, `Added ${n} items. Invalid lines: ${errs.join(', ')}`);
    back(ctx, `/partners/admin/rates/${c.id}`);
  }, 'admin');
  app.post('/partners/admin/rates/:id/items/:item/delete', (ctx) => {
    db.run("DELETE FROM rate_items WHERE id=? AND rate_card_id IN (SELECT id FROM rate_cards WHERE id=? AND status='draft')", sec.int(ctx.params.item, 1, 1e9, 0), sec.int(ctx.params.id, 1, 1e9, 0));
    back(ctx, `/partners/admin/rates/${ctx.params.id}`);
  }, 'admin');
  app.post('/partners/admin/rates/:id/approve', (ctx) => {
    const c = db.get("SELECT * FROM rate_cards WHERE id=? AND status='draft'", sec.int(ctx.params.id, 1, 1e9, 0));
    if (!c || ctx.body.confirm !== '1') return ctx.error(422, 'יש לאשר את ההצהרה', 'Please confirm the declaration');
    if (!db.get('SELECT COUNT(*) n FROM rate_items WHERE rate_card_id=?', c.id).n) return ctx.error(422, 'מחירון ריק', 'The card has no items');
    db.run("UPDATE rate_cards SET status='approved', approved_by=?, approved_at=datetime('now') WHERE id=?", ctx.user.id, c.id);
    db.audit(ctx, 'admin.rate_card_approve', 'rate_card', c.id);
    back(ctx, `/partners/admin/rates/${c.id}`, 'approved');
  }, 'admin');
  app.post('/partners/admin/rates/:id/supersede', (ctx) => {
    db.run("UPDATE rate_cards SET status='superseded' WHERE id=? AND status='approved'", sec.int(ctx.params.id, 1, 1e9, 0));
    db.audit(ctx, 'admin.rate_card_supersede', 'rate_card', ctx.params.id);
    back(ctx, `/partners/admin/rates/${ctx.params.id}`);
  }, 'admin');

  // ---------- Pricing policy & FX ----------
  app.get('/partners/admin/pricing', (ctx) => {
    const t = ctx.t; const p = db.get('SELECT * FROM pricing_policy WHERE id=1');
    const fx = db.all('SELECT * FROM fx_rates ORDER BY currency');
    const num = (k, l) => `<div class="field"><label for="pp-${k}">${h(l)} (%)</label><input id="pp-${k}" type="number" step="0.1" min="0" max="80" name="${k}" value="${h(p[k])}"></div>`;
    const body = `<div class="grid g2" style="margin-top:12px"><form method="post" action="/partners/admin/pricing" class="card stack">${csrfField(ctx)}<h3>${h(t('מדיניות תמחור', 'Pricing policy'))} ${p.approved ? badge(ctx, 'approved') : badge(ctx, 'pending')}</h3>
        <div class="form-row">${num('markup_pct', t('תוספת', 'Markup'))}${num('min_margin_pct', t('מרווח מינימלי', 'Minimum margin'))}</div><div class="form-row">${num('fx_buffer_pct', t('כרית מט״ח', 'FX buffer'))}${num('reserve_pct', t('רזרבה', 'Reserve'))}${num('tax_pct', t('מס', 'Tax'))}</div>
        <label class="check"><input type="checkbox" name="approved" value="1"${p.approved ? ' checked' : ''}> <span>${h(t('המדיניות אושרה על ידי ההנהלה', 'Policy approved by management'))}</span></label><button class="btn sm">${h(t('שמירה', 'Save'))}</button>
        <p class="xs muted">${h(t('נתונים פנימיים — לעולם אינם מוצגים לסוכנים.', 'Internal data — never shown to agents.'))}</p></form>
      <div class="card"><h3>${h(t('שערי מטבע (ליחידת USD)', 'FX rates (per 1 USD)'))}</h3><ul class="list">${fx.map((f) => `<li><span>${h(f.currency)}: <b class="num">${f.per_usd}</b></span><span class="xs muted">${h(f.source || '')} · ${h(f.as_of || '')}</span></li>`).join('') || `<li class="small muted">${h(t('לא הוזנו שערים. הצעות במטבע שאינו USD ייחסמו.', 'No rates entered. Non-USD quotes will be blocked.'))}</li>`}</ul>
        ${row(ctx, '/partners/admin/fx', `${sel('currency', i18n.CURRENCIES.filter((c) => c !== 'USD'), 'ILS', 'currency')}<input type="number" step="0.0001" min="0.0001" name="per_usd" required aria-label="per USD" style="width:120px"><input name="source" placeholder="${h(t('מקור (לדוגמה: בנק ישראל)', 'Source (e.g. central bank)'))}" required maxlength="120" aria-label="source"><input type="date" name="as_of" required aria-label="as of">`, t('עדכון', 'Update'))}
        <p class="xs muted">${h(t('הצעה במטבע זר נחסמת אם השער ישן מ־7 ימים.', 'A foreign-currency quote is blocked if the rate is older than 7 days.'))}</p></div></div>`;
    shell(ctx, 'pricing', t('מדיניות ו־FX', 'Policy & FX'), body);
  }, 'admin');
  app.post('/partners/admin/pricing', (ctx) => {
    const b = ctx.body; const f = (k) => Math.min(80, Math.max(0, Number(b[k]) || 0));
    db.run("UPDATE pricing_policy SET markup_pct=?, min_margin_pct=?, fx_buffer_pct=?, reserve_pct=?, tax_pct=?, approved=?, updated_at=datetime('now') WHERE id=1", f('markup_pct'), f('min_margin_pct'), f('fx_buffer_pct'), f('reserve_pct'), f('tax_pct'), b.approved === '1' ? 1 : 0);
    db.audit(ctx, 'admin.pricing_policy', 'pricing_policy', 1, { approved: b.approved === '1' });
    back(ctx, '/partners/admin/pricing');
  }, 'admin');
  app.post('/partners/admin/fx', (ctx) => {
    const b = ctx.body; const v = Number(b.per_usd);
    if (!i18n.CURRENCIES.includes(b.currency) || b.currency === 'USD' || !(v > 0) || !sec.isDate(b.as_of) || !sec.clean(b.source, 120)) return ctx.error(422, 'נתונים לא תקינים', 'Invalid data');
    db.run('INSERT OR REPLACE INTO fx_rates (currency, per_usd, source, as_of) VALUES (?,?,?,?)', b.currency, v, sec.clean(b.source, 120), b.as_of);
    db.audit(ctx, 'admin.fx', 'fx', b.currency, { v });
    back(ctx, '/partners/admin/pricing');
  }, 'admin');

  // ---------- Commission models ----------
  app.get('/partners/admin/commissions', (ctx) => {
    const t = ctx.t;
    const ms = db.all('SELECT m.*, a.name agency FROM commission_models m LEFT JOIN agencies a ON a.id=m.agency_id ORDER BY m.id DESC');
    const ags = db.all("SELECT id, name FROM agencies WHERE status='active'");
    const body = `${notice('warn', h(t('אל תפעילו מודל עמלות שלא אושר בהסכם חתום. מודל בטיוטה אינו משפיע על הצעות.', 'Do not activate a commission model that is not in a signed agreement. Draft models do not affect quotes.')))}
      <ul class="list card" style="margin-top:12px">${ms.map((m) => `<li><div><b>${h(m.name)}</b> · ${m.rate_pct}% · ${h(m.agency || t('כל הסוכנויות', 'all agencies'))} · ${h(m.product_code || t('כל המוצרים', 'all products'))}<div class="xs muted">${h(m.agreement_ref || '')}</div></div><div class="row" style="gap:6px">${badge(ctx, m.status)}
        ${m.status === 'draft' ? row(ctx, `/partners/admin/commissions/${m.id}/approve`, `<input name="agreement_ref" placeholder="${h(t('אסמכתת הסכם חתום', 'Signed agreement ref'))}" required maxlength="120" aria-label="agreement">`, t('אישור', 'Approve')) : ''}${m.status === 'approved' ? row(ctx, `/partners/admin/commissions/${m.id}/retire`, '', t('הפסקה', 'Retire')) : ''}</div></li>`).join('') || `<li class="small muted">${h(t('אין מודלים', 'No models'))}</li>`}</ul>
      <form method="post" action="/partners/admin/commissions" class="card stack" style="margin-top:12px">${csrfField(ctx)}<h3>${h(t('מודל חדש (טיוטה)', 'New model (draft)'))}</h3>
        <div class="form-row"><input name="name" placeholder="${h(t('שם', 'Name'))}" required maxlength="120" aria-label="name"><input type="number" step="0.1" min="0" max="40" name="rate_pct" placeholder="%" required aria-label="rate"></div>
        <div class="form-row"><select name="agency_id" aria-label="agency"><option value="">${h(t('כל הסוכנויות', 'All agencies'))}</option>${ags.map((a) => `<option value="${a.id}">${h(a.name)}</option>`).join('')}</select><select name="product_code" aria-label="product"><option value="">${h(t('כל המוצרים', 'All products'))}</option>${cat.products().map((p) => `<option>${h(p.code)}</option>`).join('')}</select></div>
        <button class="btn sm">${h(t('יצירה', 'Create'))}</button></form>`;
    shell(ctx, 'commissions', t('מודלי עמלות', 'Commission models'), body);
  }, 'admin');
  app.post('/partners/admin/commissions', (ctx) => {
    const b = ctx.body; const r = Number(b.rate_pct);
    if (!sec.clean(b.name, 120) || !(r >= 0 && r <= 40)) return ctx.error(422, 'נתונים לא תקינים', 'Invalid data');
    const id = db.run("INSERT INTO commission_models (name, rate_pct, agency_id, product_code, status) VALUES (?,?,?,?, 'draft')", sec.clean(b.name, 120), r, b.agency_id ? sec.int(b.agency_id, 1, 1e9, 0) : null, b.product_code ? sec.clean(b.product_code, 10) : null).lastInsertRowid;
    db.audit(ctx, 'admin.commission_create', 'commission_model', id);
    back(ctx, '/partners/admin/commissions');
  }, 'admin');
  app.post('/partners/admin/commissions/:id/approve', (ctx) => {
    const ref = sec.clean(ctx.body.agreement_ref, 120);
    if (!ref) return ctx.error(422, 'נדרשת אסמכתת הסכם', 'An agreement reference is required');
    db.run("UPDATE commission_models SET status='approved', agreement_ref=?, approved_by=?, approved_at=datetime('now') WHERE id=? AND status='draft'", ref, ctx.user.id, sec.int(ctx.params.id, 1, 1e9, 0));
    db.audit(ctx, 'admin.commission_approve', 'commission_model', ctx.params.id, { ref });
    back(ctx, '/partners/admin/commissions', 'approved');
  }, 'admin');
  app.post('/partners/admin/commissions/:id/retire', (ctx) => {
    db.run("UPDATE commission_models SET status='retired' WHERE id=?", sec.int(ctx.params.id, 1, 1e9, 0));
    db.audit(ctx, 'admin.commission_retire', 'commission_model', ctx.params.id);
    back(ctx, '/partners/admin/commissions');
  }, 'admin');

  // ---------- Knowledge & clarifications ----------
  app.get('/partners/admin/knowledge', (ctx) => {
    const t = ctx.t;
    const clar = db.all("SELECT c.*, u.name uname, a.name agency FROM clarifications c JOIN users u ON u.id=c.user_id LEFT JOIN agencies a ON a.id=c.agency_id WHERE c.status='open' ORDER BY c.id");
    const items = db.all('SELECT * FROM knowledge ORDER BY status, category, id');
    const form = (k = {}) => `${csrfField(ctx)}<div class="form-row"><input name="category" value="${h(k.category || '')}" placeholder="category" required maxlength="40" aria-label="category">${sel('status', ['approved', 'pending', 'retired'], k.status || 'pending', 'status')}${sel('access', ['public', 'agent', 'internal'], k.access || 'agent', 'access')}</div>
      <div class="form-row"><input name="q_he" value="${h(k.q_he || '')}" placeholder="שאלה" maxlength="400" aria-label="q he"><input name="q_en" value="${h(k.q_en || '')}" placeholder="Question" maxlength="400" aria-label="q en"></div>
      <div class="form-row"><textarea name="a_he" rows="3" placeholder="תשובה" maxlength="4000" aria-label="a he">${h(k.a_he || '')}</textarea><textarea name="a_en" rows="3" placeholder="Answer" maxlength="4000" aria-label="a en">${h(k.a_en || '')}</textarea></div>
      <div class="form-row"><input name="source_label" value="${h(k.source_label || '')}" placeholder="source label" maxlength="200" aria-label="source"><input name="source_url" value="${h(k.source_url || '')}" placeholder="https://" maxlength="300" aria-label="url"><input type="date" name="verified_at" value="${h(k.verified_at || '')}" aria-label="verified"><input type="date" name="valid_until" value="${h(k.valid_until || '')}" aria-label="valid until"></div>`;
    const body = `<div class="card" style="margin-top:12px"><h3>${h(t('בקשות בירור פתוחות', 'Open clarification requests'))} <span class="num">${clar.length}</span></h3>${clar.length ? clar.map((c) => `<div style="border-top:1px solid var(--line);padding:12px 0"><p style="margin:0"><b>${h(c.question)}</b></p><p class="xs muted">${h(c.uname)} · ${h(c.agency || '')} · ${h(c.created_at)} · ${h(c.context || '')}</p>
        <form method="post" action="/partners/admin/clarifications/${c.id}" class="stack">${csrfField(ctx)}<textarea name="answer" rows="2" maxlength="4000" required placeholder="${h(t('תשובה רשמית', 'Official answer'))}" aria-label="answer"></textarea><label class="check"><input type="checkbox" name="to_kb" value="1"> <span>${h(t('להוסיף למרכז הידע כטיוטה', 'Add to knowledge base as a draft'))}</span></label><button class="btn sm">${h(t('מענה', 'Answer'))}</button></form></div>`).join('') : `<p class="small muted">—</p>`}</div>
      <form method="post" action="/partners/admin/knowledge" class="card stack" style="margin-top:12px"><h3>${h(t('פריט ידע חדש', 'New knowledge item'))}</h3>${form()}<button class="btn sm">${h(t('יצירה', 'Create'))}</button></form>
      <div class="stack" style="margin-top:12px">${items.map((k) => `<details class="card"><summary>${badge(ctx, k.status)} <span class="xs muted">${h(k.category)} · ${h(k.access)}</span> ${h(k.q_en || k.q_he)}</summary><form method="post" action="/partners/admin/knowledge/${k.id}" class="stack">${form(k)}<button class="btn sm">${h(t('שמירה', 'Save'))}</button></form></details>`).join('')}</div>`;
    shell(ctx, 'knowledge', t('ידע ובירורים', 'Knowledge & clarifications'), body);
  }, 'admin');
  const kVals = (b) => ({ category: sec.clean(b.category, 40) || 'general', status: sec.oneOf(b.status, ['approved', 'pending', 'retired'], 'pending'), access: sec.oneOf(b.access, ['public', 'agent', 'internal'], 'agent'),
    q_he: sec.clean(b.q_he, 400), q_en: sec.clean(b.q_en, 400), a_he: sec.clean(b.a_he, 4000) || null, a_en: sec.clean(b.a_en, 4000) || null, source_label: sec.clean(b.source_label, 200) || null,
    source_url: sec.safeHttpUrl(b.source_url) || null, verified_at: sec.isDate(b.verified_at) ? b.verified_at : null, valid_until: sec.isDate(b.valid_until) ? b.valid_until : null });
  const kCheck = (v) => (v.status === 'approved' && (!v.a_he || !v.a_en || !v.source_label || !v.verified_at) ? 'פריט מאושר חייב תשובה בשתי השפות, מקור ותאריך אימות / An approved item needs answers in both languages, a source and a verification date' : null);
  app.post('/partners/admin/knowledge', (ctx) => {
    const v = kVals(ctx.body); const e = kCheck(v);
    if (e) return ctx.error(422, e, e);
    const id = db.run('INSERT INTO knowledge (category,q_he,q_en,a_he,a_en,source_label,source_url,verified_at,valid_until,status,access) VALUES (?,?,?,?,?,?,?,?,?,?,?)', v.category, v.q_he, v.q_en, v.a_he, v.a_en, v.source_label, v.source_url, v.verified_at, v.valid_until, v.status, v.access).lastInsertRowid;
    db.audit(ctx, 'admin.knowledge_create', 'knowledge', id);
    back(ctx, '/partners/admin/knowledge');
  }, 'admin');
  app.post('/partners/admin/knowledge/:id', (ctx) => {
    const v = kVals(ctx.body); const e = kCheck(v);
    if (e) return ctx.error(422, e, e);
    db.run("UPDATE knowledge SET category=?,q_he=?,q_en=?,a_he=?,a_en=?,source_label=?,source_url=?,verified_at=?,valid_until=?,status=?,access=?,updated_at=datetime('now') WHERE id=?", v.category, v.q_he, v.q_en, v.a_he, v.a_en, v.source_label, v.source_url, v.verified_at, v.valid_until, v.status, v.access, sec.int(ctx.params.id, 1, 1e9, 0));
    db.audit(ctx, 'admin.knowledge_update', 'knowledge', ctx.params.id, { status: v.status });
    back(ctx, '/partners/admin/knowledge');
  }, 'admin');
  app.post('/partners/admin/clarifications/:id', (ctx) => {
    const c = db.get("SELECT * FROM clarifications WHERE id=? AND status='open'", sec.int(ctx.params.id, 1, 1e9, 0));
    const ans = sec.clean(ctx.body.answer, 4000);
    if (!c || !ans) return ctx.error(422, 'נדרשת תשובה', 'An answer is required');
    let kid = null;
    if (ctx.body.to_kb === '1') kid = db.run("INSERT INTO knowledge (category, q_he, q_en, a_he, a_en, status, access) VALUES ('clarifications', ?, ?, ?, ?, 'pending', 'agent')", c.question, c.question, ans, ans).lastInsertRowid;
    db.run("UPDATE clarifications SET status='answered', answer=?, knowledge_id=?, answered_at=datetime('now') WHERE id=?", ans, kid, c.id);
    db.run('INSERT INTO notifications (user_id, title, body, link) VALUES (?,?,?,?)', c.user_id, 'Your question was answered', c.question.slice(0, 120), '/partners/app/knowledge');
    db.audit(ctx, 'admin.clarification_answer', 'clarification', c.id);
    back(ctx, '/partners/admin/knowledge');
  }, 'admin');

  // ---------- Academy content ----------
  app.get('/partners/admin/academy', (ctx) => {
    const t = ctx.t;
    const ls = db.all('SELECT l.*, c.slug cslug, c.content_version cv FROM lessons l JOIN courses c ON c.id=l.course_id ORDER BY c.id, l.idx');
    const body = `${notice('info', h(t('פרסום פרק ממתין או שינוי תוכן מעלה את גרסת הקורס ומסמן תעודות קיימות כ"נדרש רענון".', 'Publishing an awaiting chapter or changing content bumps the course version and marks existing certificates "refresh required".')))}
      <div class="stack" style="margin-top:12px">${ls.map((l) => `<details class="card"><summary>${h(l.cslug)} · ${l.idx}. ${h(i18n.pick(ctx.lang, J(l.title, {})))} ${badge(ctx, l.status)}</summary>
        <form method="post" action="/partners/admin/academy/${l.id}" class="stack">${csrfField(ctx)}${sel('status', ['published', 'awaiting_content', 'draft'], l.status, 'status')}
        <label class="small">body (JSON {he:[blocks],en:[blocks]})</label><textarea name="body" rows="8" dir="ltr" maxlength="60000">${h(l.body)}</textarea>
        <label class="small">quiz (JSON)</label><textarea name="quiz" rows="4" dir="ltr" maxlength="30000">${h(l.quiz)}</textarea><button class="btn sm">${h(t('שמירה', 'Save'))}</button></form></details>`).join('')}</div>`;
    shell(ctx, 'academy', t('תוכן האקדמיה', 'Academy content'), body);
  }, 'admin');
  app.post('/partners/admin/academy/:id', (ctx) => {
    const l = db.get('SELECT * FROM lessons WHERE id=?', sec.int(ctx.params.id, 1, 1e9, 0));
    if (!l) return ctx.error(404, 'לא נמצא', 'Not found');
    const body = J(ctx.body.body, null); const quiz = J(ctx.body.quiz, null);
    if (!body || !Array.isArray(body.he) || !Array.isArray(body.en) || !Array.isArray(quiz)) return ctx.error(422, 'JSON לא תקין', 'Invalid JSON');
    const st = sec.oneOf(ctx.body.status, ['published', 'awaiting_content', 'draft'], l.status);
    const changed = st !== l.status || JSON.stringify(body) !== l.body || JSON.stringify(quiz) !== l.quiz;
    db.tx(() => {
      db.run('UPDATE lessons SET status=?, body=?, quiz=? WHERE id=?', st, JSON.stringify(body), JSON.stringify(quiz), l.id);
      if (changed) { db.run('UPDATE courses SET content_version=content_version+1 WHERE id=?', l.course_id); db.run("UPDATE certificates SET status='refresh_required' WHERE course_id=? AND status='valid'", l.course_id); }
    });
    db.audit(ctx, 'admin.lesson_update', 'lesson', l.id, { status: st, changed });
    back(ctx, '/partners/admin/academy');
  }, 'admin');

  // ---------- Media rights ----------
  app.get('/partners/admin/media', (ctx) => {
    const t = ctx.t; const ms = db.all('SELECT * FROM media_assets ORDER BY id DESC');
    const chk = (n, l) => `<label class="check"><input type="checkbox" name="${n}" value="1"> <span>${h(l)}</span></label>`;
    const body = `<form method="post" action="/partners/admin/media" class="card stack" style="margin-top:12px">${csrfField(ctx)}<h3>${h(t('נכס מדיה חדש', 'New media asset'))}</h3>
        <div class="form-row"><input name="title" placeholder="${h(t('כותרת', 'Title'))}" required maxlength="160" aria-label="title">${sel('media_type', ['image', 'video', 'document'], 'image', 'type')}<input name="product_code" placeholder="NY05 (${h(t('לא חובה', 'optional'))})" maxlength="10" aria-label="product"></div>
        <input name="url" placeholder="https://… ${h(t('או נתיב /assets/…', 'or /assets/… path'))}" required maxlength="400" aria-label="url">
        <div class="form-row"><input name="owner" placeholder="${h(t('בעל הזכויות', 'Rights owner'))}" required maxlength="160" aria-label="owner"><input name="license" placeholder="${h(t('רישיון / אסמכתת אישור', 'Licence / permission ref'))}" required maxlength="200" aria-label="license"><input type="date" name="license_expires" aria-label="expires"></div>
        <div class="row" style="gap:12px">${chk('may_distribute', t('מותר להפיץ ללקוחות', 'May distribute to clients'))}${chk('may_edit', t('מותר לערוך', 'May edit'))}${chk('may_brand', t('מותר למתג', 'May brand'))}${chk('approved', t('הזכויות אומתו', 'Rights verified'))}</div>
        <button class="btn sm">${h(t('הוספה', 'Add'))}</button></form>
      <div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>${h(t('כותרת', 'Title'))}</th><th>${h(t('בעלים', 'Owner'))}</th><th>${h(t('רישיון', 'Licence'))}</th><th>${h(t('סטטוס', 'Status'))}</th><th></th></tr></thead><tbody>${ms.map((m) => `<tr><td>${h(m.title)}</td><td>${h(m.owner)}</td><td class="xs">${h(m.license)}${m.license_expires ? ' · ' + h(m.license_expires) : ''}</td><td>${badge(ctx, m.status)}</td><td>${row(ctx, `/partners/admin/media/${m.id}`, sel('status', ['approved', 'pending', 'expired', 'withdrawn'], m.status, 'status'))}</td></tr>`).join('')}</tbody></table></div>`;
    shell(ctx, 'media', t('מדיה וזכויות', 'Media & rights'), body);
  }, 'admin');
  app.post('/partners/admin/media', (ctx) => {
    const b = ctx.body;
    const url = String(b.url || '').startsWith('/assets/') && !String(b.url).includes('..') ? sec.clean(b.url, 400) : sec.safeHttpUrl(b.url);
    if (!url || !sec.clean(b.owner, 160) || !sec.clean(b.license, 200) || !sec.clean(b.title, 160)) return ctx.error(422, 'חסרים פרטי זכויות', 'Rights details are missing');
    const id = db.run('INSERT INTO media_assets (title, media_type, url, product_code, owner, license, license_expires, may_edit, may_distribute, may_brand, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)', sec.clean(b.title, 160), sec.oneOf(b.media_type, ['image', 'video', 'document'], 'image'), url,
      sec.clean(b.product_code, 10) || null, sec.clean(b.owner, 160), sec.clean(b.license, 200), sec.isDate(b.license_expires) ? b.license_expires : null, b.may_edit === '1' ? 1 : 0, b.may_distribute === '1' ? 1 : 0, b.may_brand === '1' ? 1 : 0, b.approved === '1' ? 'approved' : 'pending').lastInsertRowid;
    db.audit(ctx, 'admin.media_add', 'media', id);
    back(ctx, '/partners/admin/media');
  }, 'admin');
  app.post('/partners/admin/media/:id', (ctx) => {
    db.run('UPDATE media_assets SET status=? WHERE id=?', sec.oneOf(ctx.body.status, ['approved', 'pending', 'expired', 'withdrawn'], 'pending'), sec.int(ctx.params.id, 1, 1e9, 0));
    db.audit(ctx, 'admin.media_status', 'media', ctx.params.id, { status: ctx.body.status });
    back(ctx, '/partners/admin/media');
  }, 'admin');

  // ---------- Bookings ----------
  app.get('/partners/admin/bookings', (ctx) => {
    const t = ctx.t;
    const bs = db.all('SELECT b.*, a.name agency, u.name agent, p.code FROM booking_requests b JOIN agencies a ON a.id=b.agency_id JOIN users u ON u.id=b.user_id LEFT JOIN products p ON p.id=b.product_id ORDER BY b.id DESC');
    const body = `${notice('warn', h(t('אין לאשר הזמנה מחייבת או לגבות תשלום לפני אישור משפטי, מסחרי ותפעולי. הסטטוסים כאן אינם כוללים "מאושרת" בכוונה.', 'Do not confirm a binding booking or take payment before legal, commercial and operational approval. The statuses here deliberately exclude "confirmed".')))}
      <div class="stack" style="margin-top:12px">${bs.map((b) => `<div class="card"><div class="row between"><div><b>${h(b.ref)}</b> · ${h(b.code || '')} · ${h(b.travel_from || '')} · ${h(b.party || '')}<div class="xs muted">${h(b.agency)} · ${h(b.agent)} · ${h(b.created_at)}</div></div><span class="badge info">${h(b.status)}</span></div>${b.notes ? `<p class="small" style="white-space:pre-wrap">${h(b.notes)}</p>` : ''}
        ${row(ctx, `/partners/admin/bookings/${b.id}`, `${sel('status', Object.keys(BOOKING_STATUS), b.status, 'status')}<input name="note" placeholder="${h(t('הערה לסוכן', 'Note to agent'))}" maxlength="1000" aria-label="note"><label class="check"><input type="checkbox" name="internal" value="1"> <span class="xs">${h(t('פנימי', 'Internal'))}</span></label>`, t('עדכון', 'Update'))}</div>`).join('') || empty(t('אין בקשות', 'No requests'), '')}</div>`;
    shell(ctx, 'bookings', t('בקשות הזמנה', 'Booking requests'), body);
  }, 'admin');
  app.post('/partners/admin/bookings/:id', (ctx) => {
    const b = db.get('SELECT * FROM booking_requests WHERE id=?', sec.int(ctx.params.id, 1, 1e9, 0));
    if (!b) return ctx.error(404, 'לא נמצא', 'Not found');
    const st = sec.oneOf(ctx.body.status, Object.keys(BOOKING_STATUS), b.status); const internal = ctx.body.internal === '1' ? 1 : 0;
    db.run("UPDATE booking_requests SET status=?, updated_at=datetime('now') WHERE id=?", st, b.id);
    db.run('INSERT INTO booking_events (booking_id, user_id, status, note, internal) VALUES (?,?,?,?,?)', b.id, ctx.user.id, st, sec.clean(ctx.body.note, 1000) || null, internal);
    if (!internal) db.run('INSERT INTO notifications (user_id, title, link) VALUES (?,?,?)', b.user_id, `Booking request ${b.ref}: ${st}`, `/partners/app/bookings/${b.ref}`);
    db.audit(ctx, 'admin.booking_status', 'booking', b.ref, { status: st });
    back(ctx, '/partners/admin/bookings');
  }, 'admin');

  // ---------- Support ----------
  app.get('/partners/admin/support', (ctx) => {
    const t = ctx.t;
    const ts = db.all('SELECT s.*, u.name uname, a.name agency FROM support_tickets s JOIN users u ON u.id=s.user_id LEFT JOIN agencies a ON a.id=s.agency_id ORDER BY s.status=\'open\' DESC, s.id DESC LIMIT 100');
    const body = `<div class="stack" style="margin-top:12px">${ts.map((x) => `<div class="card"><div class="row between"><b>${h(x.subject)}</b><span class="badge ${x.status === 'open' ? 'warn' : 'ok'}">${h(x.status)}</span></div><p class="xs muted">${h(x.uname)} · ${h(x.agency || '')} · ${h(x.created_at)}</p><p class="small" style="white-space:pre-wrap">${h(x.body)}</p>
      ${x.reply ? `<blockquote class="small">${h(x.reply)}</blockquote>` : row(ctx, `/partners/admin/support/${x.id}`, `<textarea name="reply" rows="2" maxlength="4000" required aria-label="reply" style="min-width:300px"></textarea>`, t('מענה', 'Reply'))}</div>`).join('') || empty(t('אין פניות', 'No tickets'), '')}</div>`;
    shell(ctx, 'support', t('תמיכה', 'Support'), body);
  }, 'admin');
  app.post('/partners/admin/support/:id', (ctx) => {
    const x = db.get('SELECT * FROM support_tickets WHERE id=?', sec.int(ctx.params.id, 1, 1e9, 0)); const r = sec.clean(ctx.body.reply, 4000);
    if (!x || !r) return ctx.error(422, 'נדרשת תשובה', 'Reply required');
    db.run("UPDATE support_tickets SET reply=?, status='answered', updated_at=datetime('now') WHERE id=?", r, x.id);
    db.run('INSERT INTO notifications (user_id, title, link) VALUES (?,?,?)', x.user_id, `Support reply: ${x.subject}`, '/partners/app/support');
    db.audit(ctx, 'admin.support_reply', 'ticket', x.id);
    back(ctx, '/partners/admin/support');
  }, 'admin');

  // ---------- Suppliers ----------
  app.get('/partners/admin/suppliers', (ctx) => {
    const t = ctx.t; const ss = db.all('SELECT * FROM suppliers ORDER BY id');
    const body = `<ul class="list card" style="margin-top:12px">${ss.map((s) => `<li><div><b>${h(s.name)}</b> <span class="xs muted">${h(s.kind || '')} · ${h(s.notes || '')}</span></div>${row(ctx, `/partners/admin/suppliers/${s.id}`, `${sel('agreement_status', ['none', 'requested', 'negotiating', 'signed', 'expired'], s.agreement_status, 'status')}<input name="agreement_ref" value="${h(s.agreement_ref || '')}" placeholder="ref" maxlength="120" aria-label="ref">`)}</li>`).join('')}</ul>
      <p class="xs muted">${h(t('הסטטוס "נחתם" מחייב אסמכתה למסמך חתום. לודג׳ים מוצגים לסוכנים כנכסים עצמאיים עד לחתימה.', '"Signed" requires a reference to a signed document. Lodges are shown to agents as independent properties until signed.'))}</p>`;
    shell(ctx, 'suppliers', t('ספקים והסכמים', 'Suppliers & agreements'), body);
  }, 'admin');
  app.post('/partners/admin/suppliers/:id', (ctx) => {
    const st = sec.oneOf(ctx.body.agreement_status, ['none', 'requested', 'negotiating', 'signed', 'expired'], 'none'); const ref = sec.clean(ctx.body.agreement_ref, 120);
    if (st === 'signed' && !ref) return ctx.error(422, 'נדרשת אסמכתה להסכם חתום', 'A signed agreement needs a reference');
    db.run("UPDATE suppliers SET agreement_status=?, agreement_ref=?, updated_at=datetime('now') WHERE id=?", st, ref || null, sec.int(ctx.params.id, 1, 1e9, 0));
    db.audit(ctx, 'admin.supplier', 'supplier', ctx.params.id, { st });
    back(ctx, '/partners/admin/suppliers');
  }, 'admin');

  // ---------- Trust documents ----------
  app.get('/partners/admin/trust', (ctx) => {
    const t = ctx.t; const docs = J(db.get("SELECT value FROM meta WHERE key='trust_docs'")?.value, []);
    const body = `<ul class="list card" style="margin-top:12px">${docs.map((d, i) => `<li><div><b>${h(d.title)}</b> <span class="xs muted">${h(d.issuer || '')} · ${h(d.ref || '')} · ${h(d.valid_until || '')}</span></div><form method="post" action="/partners/admin/trust/${i}/delete">${csrfField(ctx)}<button class="btn ghost sm">${icon('x')}</button></form></li>`).join('') || `<li class="small muted">—</li>`}</ul>
      <form method="post" action="/partners/admin/trust" class="card stack" style="margin-top:12px">${csrfField(ctx)}<h3>${h(t('מסמך מאומת', 'Verified document'))}</h3><div class="form-row"><input name="title" required maxlength="160" placeholder="${h(t('כותרת', 'Title'))}" aria-label="title"><input name="issuer" required maxlength="160" placeholder="${h(t('גורם מנפיק', 'Issuer'))}" aria-label="issuer"></div>
        <div class="form-row"><input name="ref" maxlength="120" placeholder="ref" aria-label="ref"><input type="date" name="valid_until" aria-label="valid until"><input name="url" maxlength="300" placeholder="https://" aria-label="url"></div>
        <label class="check"><input type="checkbox" name="verified" value="1" required> <span>${h(t('בדקתי את המסמך המקורי', 'I checked the original document'))}</span></label><button class="btn sm">${h(t('הוספה', 'Add'))}</button></form>`;
    shell(ctx, 'trust', t('מסמכי אמינות', 'Trust documents'), body);
  }, 'admin');
  app.post('/partners/admin/trust', (ctx) => {
    const b = ctx.body; const docs = J(db.get("SELECT value FROM meta WHERE key='trust_docs'")?.value, []);
    if (b.verified !== '1' || !sec.clean(b.title, 160) || !sec.clean(b.issuer, 160)) return ctx.error(422, 'חסרים פרטים', 'Missing details');
    docs.push({ title: sec.clean(b.title, 160), issuer: sec.clean(b.issuer, 160), ref: sec.clean(b.ref, 120), valid_until: sec.isDate(b.valid_until) ? b.valid_until : null, url: sec.safeHttpUrl(b.url) || null, verified: true, by: ctx.user.id, at: new Date().toISOString() });
    db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('trust_docs', ?)", JSON.stringify(docs));
    db.audit(ctx, 'admin.trust_add', 'trust', docs.length - 1);
    back(ctx, '/partners/admin/trust');
  }, 'admin');
  app.post('/partners/admin/trust/:i/delete', (ctx) => {
    const docs = J(db.get("SELECT value FROM meta WHERE key='trust_docs'")?.value, []); docs.splice(sec.int(ctx.params.i, 0, 1000, 1000), 1);
    db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('trust_docs', ?)", JSON.stringify(docs));
    db.audit(ctx, 'admin.trust_delete', 'trust', ctx.params.i);
    back(ctx, '/partners/admin/trust');
  }, 'admin');

  // ---------- AI usage & costs ----------
  app.get('/partners/admin/ai', (ctx) => {
    const t = ctx.t; const c = provider.config();
    const m = db.get("SELECT COALESCE(SUM(cost_usd),0) cost, COUNT(*) n, SUM(blocked_reason IS NOT NULL) blocked FROM ai_usage WHERE at >= date('now','start of month')");
    const by = db.all("SELECT a.name, COUNT(*) n, COALESCE(SUM(u.cost_usd),0) cost FROM ai_usage u LEFT JOIN agencies a ON a.id=u.agency_id WHERE u.at >= date('now','start of month') GROUP BY u.agency_id ORDER BY cost DESC");
    const recent = db.all('SELECT * FROM ai_usage WHERE blocked_reason IS NOT NULL ORDER BY id DESC LIMIT 20');
    const body = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin:12px 0">
      <div class="metric"><div class="l">${h(t('מצב', 'Mode'))}</div><div class="v" style="font-size:20px">${h(c.live ? `${c.name} · ${c.model}` : t('חיפוש ידע (ללא AI)', 'Knowledge search (no AI)'))}</div><div class="xs muted">${h(c.reason || '')}</div></div>
      <div class="metric"><div class="l">${h(t('עלות החודש', 'Cost this month'))}</div><div class="v num">$${m.cost.toFixed(2)}</div><div class="xs muted">${h(t('תקציב', 'Budget'))}: $${c.budget}</div></div>
      <div class="metric"><div class="l">${h(t('בקשות', 'Requests'))}</div><div class="v num">${m.n}</div></div><div class="metric"><div class="l">${h(t('נחסמו', 'Blocked'))}</div><div class="v num">${m.blocked || 0}</div></div></div>
      <div class="grid g2"><div class="card"><h3>${h(t('לפי סוכנות', 'By agency'))}</h3><ul class="list">${by.map((x) => `<li><span>${h(x.name || '—')}</span><span class="num">${x.n} · $${x.cost.toFixed(2)}</span></li>`).join('') || '<li>—</li>'}</ul></div>
      <div class="card"><h3>${h(t('חסימות אחרונות', 'Recent blocks'))}</h3><ul class="list">${recent.map((x) => `<li><span class="xs">${h(x.at)}</span><span class="badge bad">${h(x.blocked_reason)}</span></li>`).join('') || '<li>—</li>'}</ul></div></div>
      <p class="xs muted">${h(t('הפעלה: AI_PROVIDER=anthropic, ANTHROPIC_API_KEY (בשרת בלבד), AI_MONTHLY_BUDGET_USD>0. מגבלה יומית לסוכן: AI_PER_USER_DAILY_MESSAGES.', 'Enable: AI_PROVIDER=anthropic, ANTHROPIC_API_KEY (server only), AI_MONTHLY_BUDGET_USD>0. Per-agent daily cap: AI_PER_USER_DAILY_MESSAGES.'))}</p>`;
    shell(ctx, 'ai', t('שימוש ועלויות AI', 'AI usage & costs'), body);
  }, 'admin');

  // ---------- Audit log ----------
  app.get('/partners/admin/audit', (ctx) => {
    const t = ctx.t;
    const rows = db.all('SELECT l.*, u.email FROM audit_log l LEFT JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 300');
    const body = `<div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>${h(t('זמן', 'Time'))}</th><th>${h(t('משתמש', 'User'))}</th><th>${h(t('פעולה', 'Action'))}</th><th>${h(t('ישות', 'Entity'))}</th><th>IP</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td class="xs">${h(r.at)}</td><td class="xs">${h(r.email || '—')}</td><td>${h(r.action)}</td><td class="xs">${h(r.entity || '')} ${h(r.entity_id || '')} ${h(r.meta || '')}</td><td class="xs">${h(r.ip || '')}</td></tr>`).join('')}</tbody></table></div>`;
    shell(ctx, 'audit', t('יומן ביקורת', 'Audit log'), body);
  }, 'admin');
};
