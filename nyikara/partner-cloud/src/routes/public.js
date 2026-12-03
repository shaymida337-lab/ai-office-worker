'use strict';
// Public (unauthenticated) routes: landing, apply, login/logout, agent sales pages, shared bundles,
// certificate verification and QR images.
const db = require('../db');
const sec = require('../security');
const i18n = require('../i18n');
const ui = require('../views/ui');
const bundle = require('../views/bundle');
const cat = require('../catalog');
const quotes = require('../sales/quotes');
const { h } = sec;

const baseUrl = (ctx) => process.env.PUBLIC_BASE_URL || `http://${ctx.req.headers.host}`;
function notifyAdmins(title, body, link) {
  for (const a of db.all("SELECT id FROM users WHERE role='admin' AND status='active'")) db.run('INSERT INTO notifications (user_id, title, body, link) VALUES (?,?,?,?)', a.id, title, body, link);
}

function authShell(ctx, title, inner, art = 'savanna') {
  const t = ctx.t;
  return ui.publicLayout(ctx, { title, body: `<div class="auth"><div class="art"><img src="${ui.art(art)}" alt=""><div class="cap"><p class="eyebrow" style="color:var(--gold-soft)">NYIKARA Partner Cloud</p>
    <h1>${h(t('הכלים למכור ספארי יוקרה בטנזניה — במקום אחד.', 'Everything you need to sell luxury Tanzania safaris — in one place.'))}</h1></div></div>
    <div class="pane"><div class="row between" style="margin-bottom:24px"><a class="brand-dark" href="/partners/"><b style="font-family:var(--display);letter-spacing:.14em;font-size:20px;color:var(--green)">NYIKARA</b></a>
    <a class="small" href="?lang=${ctx.lang === 'he' ? 'en' : 'he'}">${ctx.lang === 'he' ? 'English' : 'עברית'}</a></div>${inner}</div></div>` });
}

module.exports = (app) => {
  // ---------- Landing ----------
  app.get('/partners', (ctx) => {
    if (ctx.user) return ctx.redirect('/partners/app');
    const t = ctx.t;
    const feats = [
      ['quote', t('הצעת מחיר מהירה', 'Quick quotes'), t('מנוע תמחור שמבוסס רק על מחירונים מאושרים — ונחסם כשחסר נתון.', 'A pricing engine that uses only approved rate cards — and blocks when data is missing.')],
      ['spark', t('קונסיירז׳ AI', 'AI Concierge'), t('תשובות ממקורות מאומתים עם תאריך בדיקה, טיוטות הודעות וחבילות מכירה.', 'Answers from verified sources with check dates, message drafts and sales packages.')],
      ['send', t('מרכז מכירות בלחיצה', 'One-click Sales Center'), t('מסלול, קטלוג ממותג, הודעת WhatsApp וקישור מאובטח — עם תצוגה מקדימה לפני שליחה.', 'Itinerary, branded catalogue, WhatsApp text and a secure link — previewed before you send.')],
      ['cap', t('אקדמיה והסמכה', 'Academy & certification'), t('20 פרקים, מבחן מסכם ותעודת NYIKARA Certified Safari Specialist.', '20 chapters, a final exam and the NYIKARA Certified Safari Specialist credential.')],
      ['users', t('CRM ועמוד מכירה אישי', 'CRM & personal sales page'), t('הלידים שלכם שייכים לכם — ייחוס מלא ובידוד בין סוכנויות.', 'Your leads stay yours — full attribution and isolation between agencies.')],
      ['shield', t('שקיפות ואמינות', 'Transparency'), t('רק מידע מאומת. מה שעדיין לא אושר — מסומן כך.', 'Verified information only. Anything not yet approved is marked as such.')],
    ];
    ctx.html(200, ui.publicLayout(ctx, { title: 'Partner Cloud', body: `<div class="pub">
      <header class="pub-head"><b style="font-family:var(--display);letter-spacing:.16em;font-size:22px;color:var(--green)">NYIKARA</b><span class="spacer"></span>
        <a class="btn ghost sm" href="?lang=${ctx.lang === 'he' ? 'en' : 'he'}">${ctx.lang === 'he' ? 'English' : 'עברית'}</a><a class="btn ghost sm" href="/partners/login">${h(t('כניסה', 'Sign in'))}</a><a class="btn sm" href="/partners/apply">${h(t('הצטרפות כסוכן', 'Join as an agent'))}</a></header>
      <section class="hero" style="margin:0 0 32px"><div class="art"><img src="${ui.art('savanna')}" alt=""></div><div class="in">
        <p class="eyebrow">${h(t('לסוכני נסיעות יוקרה', 'For luxury travel advisors'))}</p>
        <h1>${h(t('NYIKARA Partner Cloud', 'NYIKARA Partner Cloud'))}</h1>
        <p class="lede">${h(t('ללמוד, לשווק, למכור ולנהל ספארי פרטיים בטנזניה ובזנזיבר — עם המוצר, הידע והכלים של NYIKARA.', 'Learn, market, sell and manage private safaris in Tanzania and Zanzibar — with NYIKARA’s product, knowledge and tools.'))}</p>
        <div class="row" style="gap:12px;margin-top:20px"><a class="btn gold lg" href="/partners/apply">${h(t('בקשת הצטרפות', 'Apply to join'))}</a><a class="btn secondary lg" href="/partners/login">${h(t('כניסת סוכנים', 'Agent sign-in'))}</a></div></div></section>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${feats.map(([ic, a, b]) => `<div class="card">${ui.icon(ic)}<h3>${h(a)}</h3><p class="small muted">${h(b)}</p></div>`).join('')}</div>
      <div style="margin-top:24px">${ui.notice('warn', h(t('תצוגה מקדימה פרטית: ההזמנות עדיין סגורות, ומחירים יוצגו רק לאחר אימות מול הספקים. מודל העמלות ייקבע בהסכם סוכנות חתום.', 'Private preview: bookings are not open yet, and prices appear only after supplier verification. Commission terms are set in a signed agency agreement.')))}</div>
      <p class="xs muted" style="margin-top:32px"><a href="/${ctx.lang}/privacy.html">${h(t('פרטיות', 'Privacy'))}</a> · <a href="/${ctx.lang}/terms.html">${h(t('תנאים', 'Terms'))}</a> · <a href="/${ctx.lang}/index.html">${h(t('האתר הציבורי', 'Public website'))}</a></p></div>` }));
  }, 'public');

  // ---------- Login ----------
  const loginForm = (ctx, err = '', email = '') => {
    const t = ctx.t;
    const next = typeof ctx.query.next === 'string' && /^\/partners\/[^/]/.test(ctx.query.next) ? ctx.query.next : '';
    return authShell(ctx, t('כניסה', 'Sign in'), `<h1>${h(t('כניסה לסוכנים', 'Agent sign-in'))}</h1>${err}
      <form method="post" action="/partners/login${next ? `?next=${encodeURIComponent(next)}` : ''}" class="stack" novalidate>
        <div class="field"><label for="email">${h(t('אימייל', 'Email'))}</label><input id="email" type="email" name="email" value="${h(email)}" required autocomplete="username" maxlength="200"></div>
        <div class="field"><label for="pw">${h(t('סיסמה', 'Password'))}</label><input id="pw" type="password" name="password" required autocomplete="current-password" maxlength="200"></div>
        <button class="btn block lg">${h(t('כניסה', 'Sign in'))}</button></form>
      <p class="small muted" style="margin-top:20px">${h(t('עדיין לא שותפים?', 'Not a partner yet?'))} <a href="/partners/apply">${h(t('בקשת הצטרפות', 'Apply to join'))}</a></p>
      <p class="xs muted">${h(t('שכחתם סיסמה? פנו למנהל הסוכנות או לצוות NYIKARA — איפוס עצמי יופעל עם חיבור שירות דוא״ל.', 'Forgot your password? Ask your agency owner or the NYIKARA team — self-service reset is enabled once an email service is connected.'))}</p>`);
  };
  app.get('/partners/login', (ctx) => (ctx.user ? ctx.redirect('/partners/app') : ctx.html(200, loginForm(ctx))), 'public');
  app.post('/partners/login', (ctx) => {
    const t = ctx.t;
    const email = sec.clean(ctx.body.email, 200).toLowerCase();
    const pw = String(ctx.body.password || '').slice(0, 200);
    const fail = (msg) => ctx.html(401, loginForm(ctx, ui.notice('bad', h(msg)), email));
    if (!sec.rateLimit(`login-ip:${ctx.ip}`, 20, 900).ok || !sec.rateLimit(`login-em:${email}`, 10, 900).ok) return ctx.html(429, loginForm(ctx, ui.notice('bad', h(t('יותר מדי ניסיונות. נסו שוב בעוד 15 דקות.', 'Too many attempts. Try again in 15 minutes.'))), email));
    const u = db.get('SELECT u.*, a.status agency_status FROM users u LEFT JOIN agencies a ON a.id=u.agency_id WHERE u.email=?', email);
    const generic = t('האימייל או הסיסמה שגויים.', 'Email or password is incorrect.');
    if (!u) { sec.verifyPassword(pw, 'scrypt$00$00'); return fail(generic); }
    if (u.locked_until && u.locked_until > new Date().toISOString()) return fail(t('החשבון ננעל זמנית בעקבות ניסיונות כושלים. נסו שוב מאוחר יותר.', 'The account is temporarily locked after failed attempts. Try again later.'));
    if (!sec.verifyPassword(pw, u.password_hash)) {
      const n = u.failed_logins + 1;
      db.run('UPDATE users SET failed_logins=?, locked_until=? WHERE id=?', n >= 5 ? 0 : n, n >= 5 ? new Date(Date.now() + 15 * 60e3).toISOString() : null, u.id);
      db.audit({ user: { id: u.id, agency_id: u.agency_id }, ip: ctx.ip }, 'auth.fail', 'user', u.id);
      return fail(generic);
    }
    if (u.status === 'pending' || (u.role !== 'admin' && u.agency_status === 'pending')) return fail(t('הבקשה שלכם התקבלה וממתינה לאישור צוות NYIKARA. נעדכן אתכם.', 'Your application was received and is awaiting approval by the NYIKARA team.'));
    if (u.status !== 'active' || (u.role !== 'admin' && u.agency_status !== 'active')) return fail(t('החשבון אינו פעיל. פנו לצוות NYIKARA.', 'This account is not active. Contact the NYIKARA team.'));
    db.run("UPDATE users SET failed_logins=0, locked_until=NULL, last_login_at=datetime('now') WHERE id=?", u.id);
    const raw = sec.createSession(u.id, ctx.req);
    db.audit({ user: u, ip: ctx.ip }, 'auth.login', 'user', u.id);
    const next = typeof ctx.query.next === 'string' && /^\/partners\/[a-z]/.test(ctx.query.next) && !ctx.query.next.startsWith('//') ? ctx.query.next : u.role === 'admin' ? '/partners/admin' : '/partners/app';
    ctx.redirect(next, [sec.sessionCookie(raw, ctx.secure)]);
  }, 'public');
  app.post('/partners/logout', (ctx) => {
    db.audit(ctx, 'auth.logout', 'user', ctx.user.id);
    sec.destroySession(ctx.rawCookie);
    ctx.redirect('/partners/login', [sec.clearCookie(ctx.secure)]);
  });

  // ---------- Apply ----------
  const applyForm = (ctx, err = '', v = {}) => {
    const t = ctx.t;
    const f = (name, label, type = 'text', extra = '') => `<div class="field"><label for="ap-${name}">${h(label)}</label><input id="ap-${name}" type="${type}" name="${name}" value="${h(type === 'password' ? '' : v[name] || '')}" ${extra}></div>`;
    return authShell(ctx, t('הצטרפות', 'Apply'), `<h1>${h(t('בקשת הצטרפות לסוכנים', 'Apply as an agent'))}</h1>
      <p class="small muted">${h(t('כל בקשה נבדקת ידנית על ידי צוות NYIKARA. לאחר האישור תקבלו גישה לקטלוג, לאקדמיה ולכלי המכירה.', 'Every application is reviewed by the NYIKARA team. Once approved you get the catalogue, academy and sales tools.'))}</p>${err}
      <form method="post" action="/partners/apply" class="stack">
        <fieldset><legend>${h(t('הסוכנות', 'Agency'))}</legend>
        ${f('agency', t('שם הסוכנות', 'Agency name'), 'text', 'required maxlength="160"')}
        <div class="form-row">${f('country', t('מדינה', 'Country'), 'text', 'required maxlength="60"')}${f('license_no', t('מספר רישיון / רישום (אם יש)', 'Licence / registration no. (if any)'), 'text', 'maxlength="80"')}</div>
        ${f('website', t('אתר אינטרנט', 'Website'), 'url', 'maxlength="200" placeholder="https://"')}</fieldset>
        <fieldset><legend>${h(t('פרטים אישיים', 'Your details'))}</legend>
        ${f('name', t('שם מלא', 'Full name'), 'text', 'required maxlength="120" autocomplete="name"')}
        <div class="form-row">${f('email', t('אימייל', 'Email'), 'email', 'required maxlength="200" autocomplete="email"')}${f('phone', t('טלפון', 'Phone'), 'tel', 'required maxlength="30" autocomplete="tel"')}</div>
        ${f('password', t('סיסמה (12 תווים לפחות, אות וספרה)', 'Password (12+ characters, a letter and a digit)'), 'password', 'required minlength="12" maxlength="200" autocomplete="new-password"')}</fieldset>
        <label class="check"><input type="checkbox" name="consent" value="1" required> <span>${h(t('קראתי ואני מסכים/ה למדיניות הפרטיות. הנתונים משמשים לבדיקת הבקשה ולניהול החשבון בלבד.', 'I have read and accept the privacy policy. Data is used only to review the application and run the account.'))} <a href="/${ctx.lang}/privacy.html" target="_blank" rel="noopener">${h(t('מדיניות פרטיות', 'Privacy policy'))}</a></span></label>
        <input type="text" name="website2" tabindex="-1" autocomplete="off" class="sr" aria-hidden="true">
        <button class="btn block lg">${h(t('שליחת בקשה', 'Submit application'))}</button></form>`, 'lodge');
  };
  app.get('/partners/apply', (ctx) => ctx.html(200, applyForm(ctx)), 'public');
  app.post('/partners/apply', (ctx) => {
    const t = ctx.t; const b = ctx.body;
    if (b.website2) return ctx.redirect('/partners/apply?sent=1'); // honeypot
    if (!sec.rateLimit(`apply:${ctx.ip}`, 5, 3600).ok) return ctx.html(429, applyForm(ctx, ui.notice('bad', h(t('יותר מדי בקשות מכתובת זו. נסו שוב מאוחר יותר.', 'Too many applications from this address. Try again later.'))), b));
    const v = { agency: sec.clean(b.agency, 160), country: sec.clean(b.country, 60), license_no: sec.clean(b.license_no, 80), website: sec.safeHttpUrl(b.website),
      name: sec.clean(b.name, 120), email: sec.clean(b.email, 200).toLowerCase(), phone: sec.clean(b.phone, 30) };
    const errs = [];
    if (!v.agency || !v.country || !v.name) errs.push(t('יש למלא את כל שדות החובה.', 'Please fill in all required fields.'));
    if (!sec.isEmail(v.email)) errs.push(t('כתובת האימייל אינה תקינה.', 'The email address is not valid.'));
    if (!sec.isPhone(v.phone)) errs.push(t('מספר הטלפון אינו תקין.', 'The phone number is not valid.'));
    const pwp = sec.passwordProblem(String(b.password || ''));
    if (pwp) errs.push(t('הסיסמה חייבת לכלול 12 תווים לפחות, אות וספרה.', 'The password needs 12+ characters, a letter and a digit.'));
    if (b.consent !== '1') errs.push(t('יש לאשר את מדיניות הפרטיות.', 'Please accept the privacy policy.'));
    if (!errs.length && db.get('SELECT id FROM users WHERE email=?', v.email)) errs.push(t('לא ניתן להשלים את הבקשה עם אימייל זה. אם כבר נרשמתם — היכנסו או פנו לצוות.', 'This application cannot be completed with this email. If you already applied, sign in or contact the team.'));
    if (errs.length) return ctx.html(422, applyForm(ctx, ui.notice('bad', errs.map(h).join('<br>')), v));
    db.tx(() => {
      const aid = db.run("INSERT INTO agencies (name, country, license_no, website, status) VALUES (?,?,?,?, 'pending')", v.agency, v.country, v.license_no || null, v.website || null).lastInsertRowid;
      const uid = db.run("INSERT INTO users (agency_id, email, name, phone, role, password_hash, status, locale) VALUES (?,?,?,?, 'agency_owner', ?, 'pending', ?)", aid, v.email, v.name, v.phone, sec.hashPassword(String(b.password)), ctx.lang).lastInsertRowid;
      db.audit({ user: { id: uid, agency_id: aid }, ip: ctx.ip }, 'agency.apply', 'agency', aid);
    });
    notifyAdmins(`New agent application: ${v.agency}`, `${v.name} (${v.country})`, '/partners/admin/agencies');
    ctx.html(200, authShell(ctx, t('הבקשה נשלחה', 'Application sent'), `<h1>${h(t('תודה! הבקשה התקבלה.', 'Thank you — application received.'))}</h1>
      <p>${h(t('צוות NYIKARA יבדוק את הבקשה. לאחר האישור תוכלו להיכנס עם האימייל והסיסמה שבחרתם.', 'The NYIKARA team will review it. Once approved you can sign in with the email and password you chose.'))}</p>
      <a class="btn" href="/partners/login">${h(t('לדף הכניסה', 'Go to sign-in'))}</a>`));
  }, 'public');

  // ---------- Agent personal sales page ----------
  const agentBySlug = (slug) => db.get(`SELECT u.id, u.name, u.email, u.phone, u.whatsapp, u.title, u.page_intro, u.agency_id, a.name agency_name, a.logo_data, a.brand_color, a.branding_mode, a.white_label_approved
    FROM users u JOIN agencies a ON a.id=u.agency_id WHERE u.page_slug=? AND u.status='active' AND a.status='active'`, String(slug));
  app.get('/partners/a/:slug', (ctx) => {
    const a = agentBySlug(ctx.params.slug);
    if (!a) return ctx.error(404, 'הדף לא נמצא', 'Page not found');
    const t = ctx.t;
    const white = a.branding_mode === 'white_label' && a.white_label_approved;
    const ps = cat.products();
    const sent = ctx.query.sent === '1';
    ctx.html(200, ui.publicLayout(ctx, { title: `${a.name} · ${a.agency_name}`, bare: true, body: `<div class="pub">
      <header class="pub-head">${a.logo_data ? `<img src="${h(a.logo_data)}" alt="${h(a.agency_name)}" style="height:40px">` : `<b>${h(a.agency_name)}</b>`}<span class="spacer"></span>
      ${white ? '' : `<span class="xs muted">${h(t('בשיתוף', 'with'))} <b style="letter-spacing:.14em;color:var(--green)">NYIKARA</b></span>`}<a class="btn ghost sm" href="?lang=${ctx.lang === 'he' ? 'en' : 'he'}">${ctx.lang === 'he' ? 'EN' : 'עב'}</a></header>
      <section class="hero"><div class="art"><img src="${ui.art('migration')}" alt=""></div><div class="in"><p class="eyebrow">${h(a.title || t('יועץ/ת טיולי יוקרה', 'Luxury travel advisor'))}</p>
        <h1>${h(t(`ספארי פרטי בטנזניה עם ${a.name}`, `Private Tanzania safaris with ${a.name}`))}</h1><p class="lede">${h(a.page_intro || t('מסלולים פרטיים בטנזניה ובזנזיבר, מותאמים לחודש, לקצב ולסגנון שלכם.', 'Private journeys through Tanzania and Zanzibar, matched to your month, pace and style.'))}</p>
        <a class="btn gold" href="#enquire">${h(t('לבקשת הצעה אישית', 'Request a personal proposal'))}</a></div></section>
      <h2>${h(t('מסלולים נבחרים', 'Featured journeys'))}</h2>
      <div class="pgrid">${ps.slice(0, 9).map((p) => `<article class="pcard"><div class="img"><img src="${ui.art(p.type === 'migration' ? 'migration' : p.segments.some((x) => x.area === 'zanzibar') ? 'zanzibar' : 'savanna')}" alt="" loading="lazy"></div><div class="b">
        <p class="meta">${p.days} ${h(t('ימים', 'days'))} · ${h(p.best.map((m) => i18n.monthName(ctx.lang, m)).slice(0, 4).join(', '))}</p><h3>${h(i18n.pick(ctx.lang, p.title))}</h3><p class="small muted">${h(i18n.pick(ctx.lang, p.pitch))}</p>
        <p class="xs">${h(t('מחיר לפי בקשה — לאחר אימות מול ספקים', 'Price on request — after supplier verification'))}</p></div></article>`).join('')}</div>
      <section class="card" id="enquire" style="margin-top:32px;max-width:640px">${sent ? ui.notice('ok', h(t('תודה! הפנייה התקבלה ותחזור אליכם בהקדם.', 'Thank you! Your enquiry was received; we will be in touch soon.'))) : ''}
        <h2>${h(t('בקשת הצעה', 'Request a proposal'))}</h2>
        <form method="post" action="/partners/a/${h(ctx.params.slug)}/enquiry" class="stack">
          <div class="field"><label for="l-name">${h(t('שם מלא', 'Full name'))}</label><input id="l-name" name="name" required maxlength="120" autocomplete="name"></div>
          <div class="form-row"><div class="field"><label for="l-email">${h(t('אימייל', 'Email'))}</label><input id="l-email" type="email" name="email" maxlength="200"></div><div class="field"><label for="l-phone">${h(t('טלפון', 'Phone'))}</label><input id="l-phone" type="tel" name="phone" maxlength="30"></div></div>
          <div class="field"><label for="l-prod">${h(t('מסלול מועדף', 'Preferred journey'))}</label><select id="l-prod" name="product"><option value="">${h(t('עדיין לא יודעים', 'Not sure yet'))}</option>${ps.map((p) => `<option value="${h(p.slug)}">${h(i18n.pick(ctx.lang, p.title))}</option>`).join('')}</select></div>
          <div class="field"><label for="l-msg">${h(t('ספרו לנו על הטיול', 'Tell us about the trip'))}</label><textarea id="l-msg" name="message" rows="3" maxlength="2000"></textarea></div>
          <label class="check"><input type="checkbox" name="consent" value="1" required> <span>${h(t(`אני מסכים/ה ש־${a.agency_name} תיצור איתי קשר בנוגע לפנייה זו.`, `I agree that ${a.agency_name} may contact me about this enquiry.`))}</span></label>
          <input type="text" name="website" tabindex="-1" autocomplete="off" class="sr" aria-hidden="true"><button class="btn">${h(t('שליחה', 'Send'))}</button></form></section>
      <p class="xs muted" style="margin-top:24px">${h(t('הלודג׳ים המוזכרים הם נכסים עצמאיים. תצפיות בחיות בר אינן מובטחות.', 'Lodges mentioned are independent properties. Wildlife sightings are not guaranteed.'))}</p></div>` }));
  }, 'public');

  // Leads: attributed to the page/link owner (agent + agency). Creates a client owned by that agent.
  function captureLead(ctx, a, source, productSlug, redirectTo) {
    const b = ctx.body;
    if (b.website) return ctx.redirect(redirectTo); // honeypot
    if (!sec.rateLimit(`lead:${ctx.ip}`, 10, 3600).ok) return ctx.error(429, 'יותר מדי פניות. נסו שוב מאוחר יותר.', 'Too many enquiries. Please try later.');
    const name = sec.clean(b.name, 120); const email = sec.clean(b.email, 200).toLowerCase(); const phone = sec.clean(b.phone, 30);
    if (!name || (!sec.isEmail(email) && !sec.isPhone(phone)) || b.consent !== '1') return ctx.error(422, 'יש למלא שם, אמצעי קשר תקין ולאשר יצירת קשר.', 'Please give a name, a valid contact and consent to be contacted.');
    const slug = productSlug && cat.product(productSlug) ? productSlug : null;
    db.tx(() => {
      // Client ownership: an existing client with the same email in this agency keeps its owner.
      let c = email ? db.get('SELECT id FROM clients WHERE agency_id=? AND email=?', a.agency_id, email) : null;
      if (!c) c = { id: db.run("INSERT INTO clients (agency_id, owner_user_id, name, email, phone, locale, stage, source, consent) VALUES (?,?,?,?,?,?, 'new', ?, 1)", a.agency_id, a.id, name, email || null, phone || null, ctx.lang, source).lastInsertRowid };
      const lid = db.run('INSERT INTO leads (agency_id, user_id, source, name, email, phone, message, product_slug, consent, client_id) VALUES (?,?,?,?,?,?,?,?,1,?)', a.agency_id, a.id, source, name, email || null, phone || null, sec.clean(b.message, 2000) || null, slug, c.id).lastInsertRowid;
      db.run('INSERT INTO notifications (user_id, title, body, link) VALUES (?,?,?,?)', a.id, `New enquiry: ${name}`, source, `/partners/app/clients/${c.id}`);
      db.audit({ user: { id: a.id, agency_id: a.agency_id }, ip: ctx.ip }, 'lead.capture', 'lead', lid, { source });
    });
    ctx.redirect(redirectTo);
  }
  app.post('/partners/a/:slug/enquiry', (ctx) => {
    const a = agentBySlug(ctx.params.slug);
    if (!a) return ctx.error(404, 'הדף לא נמצא', 'Page not found');
    captureLead(ctx, a, 'agent_page', sec.clean(ctx.body.product, 80), `/partners/a/${encodeURIComponent(ctx.params.slug)}?sent=1#enquire`);
  }, 'public');

  // ---------- Secure shared bundle ----------
  function loadShare(token) {
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(token)) return null;
    const s = db.get('SELECT * FROM share_links WHERE token_hash=?', sec.sha256(token));
    if (!s || s.revoked || s.expires_at < new Date().toISOString()) return null;
    const agent = db.get(`SELECT u.id, u.name, u.email, u.phone, u.agency_id, a.name agency_name, a.logo_data, a.brand_color, a.branding_mode, a.white_label_approved, a.status astatus, u.status ustatus
      FROM users u JOIN agencies a ON a.id=u.agency_id WHERE u.id=?`, s.user_id);
    if (!agent || agent.astatus !== 'active' || agent.ustatus !== 'active') return null;
    const payload = db.json(s.payload, {});
    let quote = null;
    if (payload.quote_ref) {
      const qr = db.get('SELECT * FROM quotes WHERE ref=? AND agency_id=?', payload.quote_ref, s.agency_id);
      quote = qr && qr.pricing_state === 'final' ? quotes.enrich(qr, null) : null;
      if (quote && quote.valid_until < new Date().toISOString().slice(0, 10)) quote = null; // expired price is never shown
    }
    return { s, agent, payload, quote };
  }
  app.get('/partners/s/:token', (ctx) => {
    const d = loadShare(ctx.params.token);
    if (!d) return ctx.error(404, 'הקישור אינו בתוקף', 'This link is no longer valid');
    if (d.s.track_opens) db.run("UPDATE share_links SET opens=opens+1, last_open_at=datetime('now') WHERE id=?", d.s.id);
    const lang = d.payload.lang === 'en' ? 'en' : 'he';
    const c2 = { ...ctx, lang };
    const sent = ctx.query.sent === '1';
    const body = `<div class="pub" style="max-width:980px">${sent ? ui.notice('ok', h(i18n.t(lang, 'תודה! הפנייה התקבלה.', 'Thank you — your enquiry was received.'))) : ''}
      <div class="row no-print" style="justify-content:flex-end;gap:8px;margin-bottom:12px"><a class="btn secondary sm" href="/partners/s/${h(ctx.params.token)}/print">${ui.icon('download')} ${h(i18n.t(lang, 'גרסת הדפסה / PDF', 'Print / PDF version'))}</a></div>
      ${bundle.render(c2, d.payload, { mode: 'share', agent: d.agent, quote: d.quote, token: ctx.params.token })}</div>`;
    ctx.html(200, ui.publicLayout(c2, { title: cat.product(d.payload.product_slug) ? i18n.pick(lang, cat.product(d.payload.product_slug).title) : 'NYIKARA', body, bare: true }));
  }, 'public');
  app.get('/partners/s/:token/print', (ctx) => {
    const d = loadShare(ctx.params.token);
    if (!d) return ctx.error(404, 'הקישור אינו בתוקף', 'This link is no longer valid');
    const lang = d.payload.lang === 'en' ? 'en' : 'he';
    const c2 = { ...ctx, lang };
    ctx.html(200, ui.publicLayout(c2, { title: 'PDF', bare: true, body: `<div class="no-print" style="padding:12px;text-align:center"><button class="btn" data-print>${h(i18n.t(lang, 'הדפסה / שמירה כ־PDF', 'Print / save as PDF'))}</button></div>${bundle.render(c2, { ...d.payload, items: [...(d.payload.items || []).filter((x) => x !== 'enquiry')] }, { mode: 'print', agent: d.agent, quote: d.quote })}` }));
  }, 'public');
  app.post('/partners/s/:token/enquiry', (ctx) => {
    const d = loadShare(ctx.params.token);
    if (!d) return ctx.error(404, 'הקישור אינו בתוקף', 'This link is no longer valid');
    captureLead(ctx, d.agent, 'shared_link', d.payload.product_slug, `/partners/s/${encodeURIComponent(ctx.params.token)}?sent=1`);
  }, 'public');

  // ---------- Certificate verification ----------
  app.get('/partners/verify/:token', (ctx) => {
    const t = ctx.t;
    const c = /^[A-Za-z0-9_-]{16,64}$/.test(ctx.params.token) ? db.get(`SELECT c.*, u.name, a.name agency_name, co.title, co.cert_name FROM certificates c JOIN users u ON u.id=c.user_id
      LEFT JOIN agencies a ON a.id=u.agency_id JOIN courses co ON co.id=c.course_id WHERE c.verify_token=?`, ctx.params.token) : null;
    const body = c ? `<div class="card" style="max-width:640px;margin:40px auto;text-align:center">${ui.icon('award')}<p class="eyebrow">${h(t('אימות תעודה', 'Certificate verification'))}</p>
        <h1>${h(i18n.pick(ctx.lang, db.json(c.cert_name, {})) || 'NYIKARA Certified Safari Specialist')}</h1>
        <p>${ui.badge(ctx, c.status)}</p><p><b>${h(c.name)}</b>${c.agency_name ? ` · ${h(c.agency_name)}` : ''}</p>
        <p class="small">${h(t('מספר', 'Number'))}: <bdi class="ltr">${h(c.number)}</bdi> · ${h(t('הונפקה', 'Issued'))}: ${h(i18n.date(ctx.lang, c.issued_at.slice(0, 10)))}</p>
        <p class="xs muted">${h(t('זוהי הסמכה פנימית של מותג NYIKARA המעידה על השלמת תוכנית ההכשרה של NYIKARA. אין זו הסמכה ממשלתית או בינלאומית ואינה רישיון.', 'This is an internal NYIKARA brand credential confirming completion of the NYIKARA training programme. It is not a government or international qualification and not a licence.'))}</p></div>`
      : `<div class="card" style="max-width:640px;margin:40px auto;text-align:center"><h1>${h(t('לא נמצאה תעודה', 'Certificate not found'))}</h1><p class="muted">${h(t('הקישור אינו תואם לתעודה קיימת.', 'This link does not match an issued certificate.'))}</p></div>`;
    ctx.html(c ? 200 : 404, ui.publicLayout(ctx, { title: t('אימות תעודה', 'Verify certificate'), body, bare: true }));
  }, 'public');

  // ---------- QR (SVG) for own public URLs only ----------
  app.get('/partners/qr.svg', async (ctx) => {
    const u = String(ctx.query.u || '');
    if (!/^\/partners\/(a|verify|s)\/[A-Za-z0-9_-]{2,80}$/.test(u)) return ctx.error(400, 'בקשה לא תקינה', 'Bad request');
    const svg = await require('qrcode').toString(baseUrl(ctx) + u, { type: 'svg', margin: 1, color: { dark: '#173726', light: '#fffdf8' } });
    ctx.res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, max-age=300' }); ctx.res.end(svg);
  }, 'public');
};
module.exports.baseUrl = baseUrl;
module.exports.notifyAdmins = notifyAdmins;
