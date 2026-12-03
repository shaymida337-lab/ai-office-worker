'use strict';
// Agent workspace: dashboard, catalogue, quick quote, concierge, sales center, marketing,
// personal page, CRM, bookings, commissions. Learning/help routes are in learn.js.
const db = require('../db');
const sec = require('../security');
const i18n = require('../i18n');
const ui = require('../views/ui');
const bundle = require('../views/bundle');
const cat = require('../catalog');
const quotes = require('../sales/quotes');
const msgs = require('../sales/messages');
const concierge = require('../ai/concierge');
const { scope } = require('../scope');
const { baseUrl, notifyAdmins } = require('./public');
const { h } = sec;
const { icon, badge, notice, empty, csrfField, pageHeader } = ui;

const STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'booking_requested', 'won', 'travelling', 'completed', 'lost'];
const STAGE_LABEL = { new: ['ליד חדש', 'New lead'], contacted: ['נוצר קשר', 'Contacted'], qualified: ['צרכים הוגדרו', 'Qualified'], proposal: ['הצעה נשלחה', 'Proposal sent'],
  negotiation: ['משא ומתן', 'Negotiation'], booking_requested: ['בקשת הזמנה', 'Booking requested'], won: ['נסגר', 'Won'], travelling: ['בטיול', 'Travelling'], completed: ['הסתיים', 'Completed'], lost: ['לא רלוונטי', 'Lost'] };
const BOOKING_STATUS = { submitted: ['נשלחה', 'Submitted', 'info'], reviewing: ['בבדיקה', 'Under review', 'info'], checking: ['בדיקת זמינות מול ספקים', 'Checking availability with suppliers', 'warn'],
  options_sent: ['נשלחו אפשרויות', 'Options sent', 'ok'], on_hold: ['שמירה זמנית (לא מחייבת)', 'Provisional hold (non-binding)', 'warn'], declined: ['לא זמין', 'Not available', 'bad'], cancelled: ['בוטלה', 'Cancelled', 'plain'] };
const stageLabel = (ctx, s) => ctx.t(...(STAGE_LABEL[s] || [s, s]));
const bstatus = (ctx, s) => `<span class="badge ${(BOOKING_STATUS[s] || [0, 0, 'plain'])[2]}">${h(ctx.t(...(BOOKING_STATUS[s] || [s, s]).slice(0, 2)))}</span>`;
const sceneFor = (p) => ui.art(p.type === 'migration' ? 'migration' : p.segments.some((x) => x.area === 'zanzibar') ? 'zanzibar' : 'savanna');
const today = () => new Date().toISOString().slice(0, 10);
const flashMsg = (ctx) => {
  const m = { saved: ['נשמר.', 'Saved.'], sent: ['נשלח.', 'Sent.'], created: ['נוצר.', 'Created.'], deleted: ['נמחק.', 'Deleted.'], requested: ['הבקשה נשלחה לצוות NYIKARA.', 'Request sent to the NYIKARA team.'] }[ctx.query.m];
  return m ? `<div class="flash">${notice('ok', h(ctx.t(...m)))}</div>` : '';
};
function ownedClient(ctx, id) {
  const s = scope(ctx, { ownerCol: 'owner_user_id' });
  return db.get(`SELECT * FROM clients WHERE id=? AND ${s.sql}`, Number(id), ...s.args);
}
function ownClients(ctx) {
  const s = scope(ctx, { ownerCol: 'owner_user_id' });
  return db.all(`SELECT * FROM clients WHERE ${s.sql} ORDER BY updated_at DESC`, ...s.args);
}
function productCard(ctx, p) {
  const t = ctx.t;
  return `<article class="pcard">${p.flagship ? `<span class="flag">${h(t('חבילת הדגל', 'Flagship'))}</span>` : ''}<a href="/partners/app/catalog/${h(p.slug)}"><div class="img"><img src="${sceneFor(p)}" alt="" loading="lazy"></div></a><div class="b">
    <p class="meta">${h(p.code)} · ${p.days} ${h(t('ימים', 'days'))} · ${h(p.audience.map((a) => cat.audLabel(ctx.lang, a)).join(' · '))}</p>
    <h3><a href="/partners/app/catalog/${h(p.slug)}">${h(i18n.pick(ctx.lang, p.title))}</a></h3><p class="small muted">${h(i18n.pick(ctx.lang, p.pitch))}</p>
    <div class="row between">${badge(ctx, p.status)}<a class="small" href="/partners/app/quotes/new?product=${h(p.slug)}">${h(t('הצעה', 'Quote'))} →</a></div></div></article>`;
}

module.exports = (app) => {
  // ---------- Dashboard ----------
  app.get('/partners/app', (ctx) => {
    const t = ctx.t; const u = ctx.user;
    const sQ = scope(ctx); const sC = scope(ctx, { ownerCol: 'owner_user_id' });
    const nClients = db.get(`SELECT COUNT(*) n FROM clients WHERE ${sC.sql} AND stage NOT IN ('lost','completed')`, ...sC.args).n;
    const nQuotes = db.get(`SELECT COUNT(*) n FROM quotes WHERE ${sQ.sql} AND created_at >= date('now','-30 day')`, ...sQ.args).n;
    const nBook = db.get(`SELECT COUNT(*) n FROM booking_requests WHERE ${sQ.sql} AND status NOT IN ('declined','cancelled')`, ...sQ.args).n;
    const main = db.get("SELECT id FROM courses WHERE slug='african-luxury-travel-specialist'");
    const tot = main ? db.get("SELECT COUNT(*) n FROM lessons WHERE course_id=? AND status='published'", main.id).n : 0;
    const done = main ? db.get("SELECT COUNT(*) n FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? AND l.course_id=? AND p.completed_at IS NOT NULL AND l.status='published'", u.id, main.id).n : 0;
    const pct = tot ? Math.round((done / tot) * 100) : 0;
    const cert = db.get("SELECT * FROM certificates WHERE user_id=? AND status='valid' ORDER BY id DESC", u.id);
    const leads = db.all(`SELECT * FROM leads WHERE ${sQ.sql} ORDER BY id DESC LIMIT 5`, ...sQ.args);
    const tasks = db.all(`SELECT t.*, c.name cname FROM tasks t LEFT JOIN clients c ON c.id=t.client_id WHERE t.user_id=? AND t.done=0 ORDER BY t.due_at IS NULL, t.due_at LIMIT 6`, u.id);
    const flag = cat.products().find((p) => p.flagship);
    const approvedRates = db.get("SELECT COUNT(*) n FROM rate_cards WHERE status='approved' AND valid_to >= date('now')").n;
    const commModel = db.get("SELECT COUNT(*) n FROM commission_models WHERE status='approved'").n;
    const first = (u.name || '').split(/\s+/)[0];
    const body = `<section class="hero"><div class="art"><img src="${ui.art('savanna')}" alt=""></div><div class="in">
      <p class="eyebrow">${h(u.agency_name || 'NYIKARA')}</p><h1>${h(t(`שלום ${first}`, `Hello ${first}`))}</h1>
      <p class="lede">${h(t('מה נמכור היום? הכל מוכן: מסלולים, ידע, חומרים ממותגים וכלי הצעה.', 'What shall we sell today? Journeys, knowledge, branded materials and quoting are ready.'))}</p></div></section>
    <div class="qa">
      <a href="/partners/app/quotes/new">${icon('quote')}<b>${h(t('הצעת מחיר', 'New quote'))}</b><span>${h(t('תמחור לפי מחירון מאושר', 'From approved rate cards'))}</span></a>
      <a href="/partners/app/concierge">${icon('spark')}<b>${h(t('שאלו את הקונסיירז׳', 'Ask the Concierge'))}</b><span>${h(t('תשובות עם מקורות', 'Answers with sources'))}</span></a>
      <a href="/partners/app/sales">${icon('send')}<b>${h(t('חבילת מכירה', 'Sales package'))}</b><span>${h(t('קטלוג, מסלול, הודעה וקישור', 'Catalogue, route, message, link'))}</span></a>
      <a href="/partners/app/clients/new">${icon('users')}<b>${h(t('לקוח חדש', 'New client'))}</b><span>${h(t('ניהול עסקאות', 'Track the deal'))}</span></a>
    </div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin:24px 0">
      <div class="metric"><div class="l">${h(t('לקוחות פעילים', 'Active clients'))}</div><div class="v num">${nClients}</div></div>
      <div class="metric"><div class="l">${h(t('הצעות ב־30 יום', 'Quotes, 30 days'))}</div><div class="v num">${nQuotes}</div></div>
      <div class="metric"><div class="l">${h(t('בקשות הזמנה פתוחות', 'Open booking requests'))}</div><div class="v num">${nBook}</div></div>
      <div class="metric"><div class="l">${h(t('התקדמות באקדמיה', 'Academy progress'))}</div><div class="v num">${pct}%</div><div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div></div>
    </div>
    <div class="grid g-side"><div class="stack">
      ${flag ? `<div class="card"><div class="card-head"><h3>${h(t('חבילת הדגל', 'Flagship journey'))}</h3><a href="/partners/app/catalog/${h(flag.slug)}">${h(t('לעמוד החבילה', 'Open'))}</a></div>
        <div class="grid g2"><img src="${sceneFor(flag)}" alt="" style="border-radius:12px"><div><h2 style="margin-top:0">${h(i18n.pick(ctx.lang, flag.title))}</h2><p class="small muted">${h(i18n.pick(ctx.lang, flag.pitch))}</p>
        <p>${badge(ctx, flag.status)}</p><div class="row" style="gap:8px"><a class="btn sm" href="/partners/app/quotes/new?product=${h(flag.slug)}">${h(t('הצעת מחיר', 'Quote'))}</a><a class="btn sm secondary" href="/partners/app/sales?product=${h(flag.slug)}">${h(t('חבילת מכירה', 'Sales package'))}</a></div></div></div></div>` : ''}
      <div class="card"><div class="card-head"><h3>${h(t('פניות אחרונות', 'Latest enquiries'))}</h3><a href="/partners/app/clients">${h(t('לכל הלקוחות', 'All clients'))}</a></div>
        ${leads.length ? `<ul class="list">${leads.map((l) => `<li><div><b>${h(l.name)}</b><div class="xs muted">${h(l.source === 'agent_page' ? t('מהעמוד האישי', 'From your page') : t('מקישור משותף', 'From a shared link'))} · ${h(i18n.date(ctx.lang, l.created_at.slice(0, 10)))}</div></div>${l.client_id ? `<a class="small" href="/partners/app/clients/${l.client_id}">${h(t('פתיחה', 'Open'))}</a>` : ''}</li>`).join('')}</ul>`
          : empty(t('עדיין אין פניות', 'No enquiries yet'), t('שתפו את העמוד האישי שלכם כדי לקבל פניות עם ייחוס מלא.', 'Share your personal page to receive fully attributed enquiries.'), `<a class="btn sm secondary" href="/partners/app/page">${h(t('העמוד שלי', 'My page'))}</a>`, 'users')}</div>
    </div><div class="stack">
      <div class="card"><h3>${h(t('מצב המערכת', 'What is live'))}</h3><ul class="list">
        <li><span>${h(t('מחירונים מאושרים', 'Approved rate cards'))}</span>${approvedRates ? badge(ctx, 'approved') : badge(ctx, 'awaiting_rates')}</li>
        <li><span>${h(t('מודל עמלות', 'Commission model'))}</span>${commModel ? badge(ctx, 'approved') : badge(ctx, 'pending')}</li>
        <li><span>${h(t('הזמנות', 'Bookings'))}</span><span class="badge info">${h(t('בקשות זמינות בלבד', 'Availability requests only'))}</span></li>
        <li><span>${h(t('קונסיירז׳', 'Concierge'))}</span><span class="badge ${ctx.aiMode === 'live' ? 'ok' : 'warn'}">${h(ctx.aiMode === 'live' ? t('מחובר ל־AI', 'AI connected') : t('מצב חיפוש ידע', 'Knowledge-search mode'))}</span></li></ul></div>
      <div class="card"><h3>${h(t('הסמכה', 'Certification'))}</h3>${cert ? `<p>${badge(ctx, 'valid')} <bdi class="ltr">${h(cert.number)}</bdi></p><a class="small" href="/partners/app/certificates">${h(t('לתעודה', 'View certificate'))}</a>`
        : `<p class="small muted">${h(t(`השלמתם ${done} מתוך ${tot} פרקים זמינים.`, `You completed ${done} of ${tot} available chapters.`))}</p><a class="btn sm" href="/partners/app/academy">${h(t('המשך לימוד', 'Continue learning'))}</a>`}</div>
      <div class="card"><div class="card-head"><h3>${h(t('משימות', 'Tasks'))}</h3></div>${tasks.length ? `<ul class="list">${tasks.map((k) => `<li><div><b>${h(k.title)}</b><div class="xs muted">${h(k.cname || '')}${k.due_at ? ' · ' + h(i18n.date(ctx.lang, k.due_at)) : ''}</div></div></li>`).join('')}</ul>` : `<p class="small muted">${h(t('אין משימות פתוחות.', 'No open tasks.'))}</p>`}</div>
    </div></div>`;
    ctx.page({ title: t('בית', 'Home'), body, flash: flashMsg(ctx) });
  });

  // ---------- Catalogue ----------
  app.get('/partners/app/catalog', (ctx) => {
    const t = ctx.t;
    const f = sec.oneOf(ctx.query.f, ['all', 'couples', 'families', 'migration', 'safari_beach', 'private'], 'all');
    const m = sec.int(ctx.query.month, 0, 12, 0);
    let ps = cat.products();
    if (f === 'migration' || f === 'safari_beach') ps = ps.filter((p) => p.type === f);
    else if (f !== 'all') ps = ps.filter((p) => p.audience.includes(f));
    if (m) ps = ps.filter((p) => p.best.includes(m));
    const chip = (k, l) => `<a class="chip" href="?f=${k}${m ? `&month=${m}` : ''}" aria-current="${f === k}">${h(l)}</a>`;
    const body = `${pageHeader({ eyebrow: t('קטלוג', 'Catalogue'), title: t('המסלולים של NYIKARA', 'NYIKARA journeys'), lede: t('15 מסלולים פרטיים של 7–14 ימים. כל המסלולים ממתינים כעת לתעריפים מאומתים מהספקים.', '15 private journeys of 7–14 days. All are currently awaiting verified supplier rates.') })}
      <div class="filters">${chip('all', t('הכל', 'All'))}${chip('couples', t('זוגות', 'Couples'))}${chip('families', t('משפחות', 'Families'))}${chip('migration', t('נדידה', 'Migration'))}${chip('safari_beach', t('ספארי וים', 'Safari & beach'))}${chip('private', t('פרטי', 'Private'))}
        <form style="margin-inline-start:auto"><input type="hidden" name="f" value="${h(f)}"><label class="sr" for="mm">${h(t('חודש', 'Month'))}</label><select id="mm" name="month" data-autosubmit><option value="0">${h(t('כל החודשים', 'Any month'))}</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${m === i + 1 ? ' selected' : ''}>${h(i18n.monthName(ctx.lang, i + 1))}</option>`).join('')}</select><noscript><button class="btn sm">OK</button></noscript></form></div>
      ${ps.length ? `<div class="pgrid">${ps.map((p) => productCard(ctx, p)).join('')}</div>` : empty(t('אין מסלולים תואמים', 'No matching journeys'), t('נסו לשנות את הסינון.', 'Try a different filter.'))}`;
    ctx.page({ title: t('קטלוג', 'Catalogue'), body });
  });
  app.get('/partners/app/catalog/:slug', (ctx) => {
    const t = ctx.t;
    const p = cat.product(ctx.params.slug);
    if (!p) return ctx.error(404, 'החבילה לא נמצאה', 'Journey not found');
    const tier = sec.oneOf(ctx.query.tier, p.tiers, p.tiers.includes('signature') ? 'signature' : p.tiers[0]);
    const stays = cat.displayStays(p, tier);
    const zones = cat.meta().zones;
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/catalog">${h(t('קטלוג', 'Catalogue'))}</a> / ${h(p.code)}`, eyebrow: `${p.days} ${t('ימים', 'days')} · ${p.nights} ${t('לילות', 'nights')}`, title: i18n.pick(ctx.lang, p.title), lede: i18n.pick(ctx.lang, p.pitch),
      actions: `<a class="btn" href="/partners/app/quotes/new?product=${h(p.slug)}">${icon('quote')} ${h(t('הצעת מחיר', 'Quote'))}</a><a class="btn secondary" href="/partners/app/sales?product=${h(p.slug)}">${icon('send')} ${h(t('חבילת מכירה', 'Sales package'))}</a><button class="btn ghost" type="button" data-ask="${h(t(`למי מתאים ${i18n.pick('he', p.title)}?`, `Who is ${i18n.pick('en', p.title)} right for?`))}">${icon('spark')} ${h(t('שאלו', 'Ask'))}</button>` })}
      <div class="row" style="gap:8px;margin-bottom:16px">${badge(ctx, p.status)}${p.flagship ? `<span class="badge gold">${h(t('חבילת הדגל', 'Flagship'))}</span>` : ''}<span class="xs muted">${h(t('מקור', 'Source'))}: ${h(p.source || '')} · ${h(t('גרסה', 'version'))} ${p.version}</span></div>
      ${p.status === 'awaiting_rates' ? notice('warn', h(t('המסלול זמין לשיווק ולבקשות זמינות. מחיר סופי יוצג רק לאחר אימות תעריפים מול הספקים.', 'This journey can be marketed and enquired. A final price appears only after supplier rates are verified.'))) : ''}
      <div class="tabs" role="tablist" style="margin-top:16px">${p.tiers.map((x) => `<a href="?tier=${x}" ${x === tier ? 'aria-current="page"' : ''}>${h(cat.tierLabel(ctx.lang, x))}</a>`).join('')}</div>
      <div class="grid g-side"><div class="stack">
        <div class="card"><h2>${h(t('המסלול יום אחר יום', 'Day by day'))}</h2><ol class="days">${p.plan.map((d) => `<li><span class="d">${h(t('יום', 'Day'))} ${h(d.day)}</span><p>${h(d[ctx.lang] || d.en)}</p></li>`).join('')}</ol></div>
        <div class="card"><h2>${h(t('מה כלול', 'Included'))}</h2><ul class="ticks">${(p.incl[ctx.lang] || p.incl.en).map((x) => `<li>${h(x)}</li>`).join('')}</ul></div>
        <div class="card"><h2>${h(t('לינה ברמת', 'Lodges —'))} ${h(cat.tierLabel(ctx.lang, tier))}</h2>${cat.lodgesFor(p, tier).map((g) => `<div style="margin-bottom:14px"><p class="eyebrow">${h(cat.areaLabel(ctx.lang, g.area))} · ${g.nights} ${h(t('לילות', 'nights'))}</p>
          ${g.lodges.map((l) => `<p style="margin:2px 0"><b>${h(l.name)}</b> <span class="xs muted">${h([l.area, l.room, l.meal_basis].filter(Boolean).join(' · '))}${l.closed_months ? ` · ${h(t('סגור ב־', 'closed in '))}${h(String(l.closed_months).split(',').map((m) => i18n.monthName(ctx.lang, Number(m))).join(', '))}` : ''}</span></p>`).join('')}</div>`).join('')}
          <p class="xs muted">${h(t('הלודג׳ים הם נכסים עצמאיים ללא הסכם שותפות. בסרנגטי המחנה משתנה לפי עונת הנדידה.', 'Lodges are independent properties with no partnership agreement. In the Serengeti the camp follows the migration season.'))}</p></div>
      </div><div class="stack">${ui.routeMap(ctx, stays)}
        <div class="card"><h3>${h(t('עונות מומלצות', 'Best months'))}</h3>${ui.seasonChart(ctx, zones, p.best)}</div>
        <div class="card"><h3>${h(t('למי מתאים', 'Right for'))}</h3><p>${p.audience.map((a) => `<span class="badge plain">${h(cat.audLabel(ctx.lang, a))}</span>`).join(' ')}</p><p class="small muted">${h(t('רכב פרטי עד', 'Private vehicle up to'))} ${p.vmax} ${h(t('נוסעים', 'travellers'))}</p>
        <a class="small" href="${h(p.site_url)}" target="_blank" rel="noopener">${h(t('העמוד באתר הציבורי', 'Public website page'))} ↗</a></div></div></div>`;
    ctx.page({ title: i18n.pick(ctx.lang, p.title), body });
  });

  // ---------- Quick Quote ----------
  app.get('/partners/app/quotes/new', (ctx) => {
    const t = ctx.t;
    const ps = cat.products();
    const sel = cat.product(ctx.query.product) || ps.find((p) => p.flagship) || ps[0];
    const clients = ownClients(ctx);
    const room = (i) => `<div class="room card flat"><div class="row between"><b>${h(t('חדר', 'Room'))} <span class="rn">${i + 1}</span></b><button type="button" class="btn ghost sm" data-del-room aria-label="${h(t('הסרת חדר', 'Remove room'))}">${icon('x')}</button></div>
      <div class="form-row"><div class="field"><label>${h(t('מבוגרים', 'Adults'))}</label><select data-name="rooms[#][adults]" name="rooms[${i}][adults]"><option>1</option><option selected>2</option><option>3</option></select></div>
      <div class="field"><label>${h(t('גילאי ילדים (בפסיקים)', 'Children’s ages (comma-separated)'))}</label><input data-name="rooms[#][children]" name="rooms[${i}][children]" inputmode="numeric" placeholder="${h(t('לדוגמה: 8, 12', 'e.g. 8, 12'))}" maxlength="20"></div></div></div>`;
    const minDate = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    const body = `${pageHeader({ eyebrow: t('הצעה מהירה', 'Quick quote'), title: t('הצעת מחיר חדשה', 'New quote'), lede: t('המנוע מתמחר רק לפי מחירון ספקים מאושר ובתוקף. אם חסר נתון — ההצעה נחסמת ותראו בדיוק מה חסר.', 'The engine prices only from an approved, valid supplier rate card. If anything is missing the quote is blocked and you see exactly what.') })}
      <form method="post" action="/partners/app/quotes" class="card stack" style="max-width:860px" data-draft="quote">${csrfField(ctx)}
        <div class="field"><label for="q-p">${h(t('מסלול', 'Journey'))}</label><select id="q-p" name="product" required>${ps.map((p) => `<option value="${h(p.slug)}"${p.slug === sel.slug ? ' selected' : ''}>${h(p.code)} · ${h(i18n.pick(ctx.lang, p.title))}</option>`).join('')}</select></div>
        <div class="field"><span class="label">${h(t('רמת אירוח', 'Level'))}</span><div class="seg" role="radiogroup">${['smart', 'signature', 'luxury', 'ultra'].map((x) => `<label><input type="radio" name="tier" value="${x}"${x === (sel.tiers.includes('signature') ? 'signature' : sel.tiers[0]) ? ' checked' : ''}><span>${h(cat.tierLabel(ctx.lang, x))}</span></label>`).join('')}</div></div>
        <div class="form-row"><div class="field"><label for="q-d">${h(t('תאריך יציאה', 'Departure date'))}</label><input id="q-d" type="date" name="departure" min="${minDate}" required></div>
          <div class="field"><label for="q-c">${h(t('מטבע', 'Currency'))}</label><select id="q-c" name="currency">${i18n.CURRENCIES.map((c) => `<option${c === (ctx.lang === 'he' ? 'ILS' : 'USD') ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label for="q-l">${h(t('שפת ההצעה', 'Quote language'))}</label><select id="q-l" name="lang"><option value="he"${ctx.lang === 'he' ? ' selected' : ''}>עברית</option><option value="en"${ctx.lang === 'en' ? ' selected' : ''}>English</option></select></div></div>
        <fieldset><legend>${h(t('חדרים ונוסעים', 'Rooms & travellers'))}</legend><div class="stack" data-rooms>${room(0)}</div>
          <template id="room-tpl">${room(0)}</template><button type="button" class="btn secondary sm" data-add-room>${icon('plus')} ${h(t('הוספת חדר', 'Add room'))}</button>
          <p class="xs muted">${h(t('מבוגר יחיד בחדר מחושב עם תוספת יחיד לפי המחירון.', 'A single adult in a room is priced with the rate card’s single supplement.'))}</p></fieldset>
        <div class="field"><label for="q-cl">${h(t('לקוח (לא חובה)', 'Client (optional)'))}</label><select id="q-cl" name="client"><option value="">—</option>${clients.map((c) => `<option value="${c.id}"${String(c.id) === ctx.query.client ? ' selected' : ''}>${h(c.name)}</option>`).join('')}</select></div>
        <button class="btn lg">${icon('quote')} ${h(t('חישוב הצעה', 'Calculate quote'))}</button></form>`;
    ctx.page({ title: t('הצעה מהירה', 'Quick quote'), body });
  });
  app.post('/partners/app/quotes', (ctx) => {
    const b = ctx.body;
    const p = cat.product(b.product);
    if (!p) return ctx.error(422, 'יש לבחור מסלול', 'Choose a journey');
    if (!sec.rateLimit(`quote:${ctx.user.id}`, 60, 3600).ok) return ctx.error(429, 'יותר מדי הצעות בשעה. נסו מאוחר יותר.', 'Too many quotes this hour. Try later.');
    const rooms = [];
    for (let i = 0; i < 6; i++) {
      if (b[`rooms[${i}][adults]`] === undefined) continue;
      rooms.push({ adults: sec.int(b[`rooms[${i}][adults]`], 0, 4, 2), childAges: String(b[`rooms[${i}][children]`] || '').split(/[,\s]+/).filter(Boolean).map((x) => sec.int(x, 0, 17, 0)).slice(0, 4) });
    }
    const q = quotes.create(ctx, { productId: p.id, tier: sec.oneOf(b.tier, ['smart', 'signature', 'luxury', 'ultra'], 'signature'), departure: sec.isDate(b.departure) ? b.departure : '',
      rooms: rooms.length ? rooms : [{ adults: 2, childAges: [] }], currency: sec.oneOf(b.currency, i18n.CURRENCIES, 'USD'), lang: b.lang, clientId: b.client || null });
    ctx.redirect(`/partners/app/quotes/${q.ref}`);
  });
  app.get('/partners/app/quotes', (ctx) => {
    const t = ctx.t;
    const list = quotes.list(ctx);
    const body = `${pageHeader({ eyebrow: t('הצעות', 'Quotes'), title: t('ההצעות שלי', 'My quotes'), actions: `<a class="btn" href="/partners/app/quotes/new">${icon('plus')} ${h(t('הצעה חדשה', 'New quote'))}</a>` })}
      ${list.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${h(t('אסמכתה', 'Ref'))}</th><th>${h(t('מסלול', 'Journey'))}</th><th>${h(t('יציאה', 'Departure'))}</th><th>${h(t('מחיר', 'Price'))}</th><th>${h(t('תמחור', 'Pricing'))}</th><th>${h(t('סטטוס', 'Status'))}</th></tr></thead><tbody>
      ${list.map((q) => `<tr><td><a href="/partners/app/quotes/${h(q.ref)}"><bdi class="ltr">${h(q.ref)}</bdi></a></td><td>${h(q.product ? i18n.pick(ctx.lang, q.product.title) : '')}</td><td>${h(q.paramsObj.departure ? i18n.date(ctx.lang, q.paramsObj.departure) : '')}</td>
        <td class="num">${q.sellObj && q.pricing_state === 'final' ? h(i18n.money(ctx.lang, q.sellObj.total, q.sellObj.currency)) : '—'}</td><td>${badge(ctx, q.pricing_state)}</td><td>${badge(ctx, q.status)}</td></tr>`).join('')}</tbody></table></div>`
        : empty(t('עדיין אין הצעות', 'No quotes yet'), t('צרו הצעה ראשונה בתוך פחות מדקה.', 'Create your first quote in under a minute.'), `<a class="btn" href="/partners/app/quotes/new">${h(t('הצעה חדשה', 'New quote'))}</a>`, 'quote')}`;
    ctx.page({ title: t('הצעות', 'Quotes'), body });
  });
  app.get('/partners/app/quotes/:ref', (ctx) => {
    const t = ctx.t;
    const q = quotes.get(ctx, ctx.params.ref);
    if (!q) return ctx.error(404, 'ההצעה לא נמצאה', 'Quote not found');
    const P = q.paramsObj; const s = q.sellObj;
    const client = q.client_id ? db.get('SELECT id, name FROM clients WHERE id=?', q.client_id) : null;
    let priceBlock;
    if (q.pricing_state === 'blocked') {
      priceBlock = `${notice('bad', `<b>${h(t('לא ניתן להפיק מחיר סופי', 'A final price cannot be produced'))}</b><ul>${q.blockersArr.map((b) => `<li>${h(b[ctx.lang] || b.en)}</li>`).join('')}</ul>
        <p class="small">${h(t('המערכת לא מציגה מחיר משוער. אפשר לשלוח ללקוח את המסלול ללא מחיר, או להגיש בקשת זמינות לצוות NYIKARA.', 'The system never shows an estimated price. You can send the itinerary without a price, or submit an availability request to the NYIKARA team.'))}</p>`)}`;
    } else {
      priceBlock = `<div class="card ${q.pricing_state === 'sample' ? 'watermark' : ''}" ${q.pricing_state === 'sample' ? `data-wm="${h(t('דוגמה בלבד', 'SAMPLE ONLY'))}"` : ''}>
        ${q.pricing_state === 'sample' ? notice('warn', h(t('מחיר לדוגמה לצורכי הדרכה בלבד, ממחירון בדיוני. לא ניתן לשתף או להזמין.', 'Sample price for training only, from a fictional rate card. It cannot be shared or booked.'))) : ''}
        <p class="eyebrow">${h(t('מחיר מכירה ללקוח', 'Client sell price'))}</p><p class="num" style="font-size:40px;font-family:var(--display);margin:0">${h(i18n.money(ctx.lang, s.total, s.currency))}</p>
        <p class="muted">${h(t(`${P.pax} נוסעים · ${i18n.money(ctx.lang, s.per_person, s.currency)} לאדם`, `${P.pax} travellers · ${i18n.money(ctx.lang, s.per_person, s.currency)} per person`))}</p>
        <ul class="list"><li><span>${h(t('העמלה שלך', 'Your commission'))}</span><b>${s.commission != null ? `${h(i18n.money(ctx.lang, s.commission, s.currency))} (${s.commission_pct}%)` : h(t('אין מודל עמלות מאושר', 'No approved commission model'))}</b></li>
        <li><span>${h(t('בתוקף עד', 'Valid until'))}</span><b>${h(i18n.date(ctx.lang, q.valid_until))}</b></li>
        <li><span>${h(t('מחירון', 'Rate card'))}</span><span class="small">${h(P.card?.name || '')} · v${h(q.rate_card_version || '')} · ${h(t('בתוקף עד', 'valid to'))} ${h(q.rate_valid_to || '')}</span></li>
        ${s.fx ? `<li><span>${h(t('שער המרה', 'Exchange rate'))}</span><span class="small">${h(s.fx.per_usd)} / USD · ${h(s.fx.source || '')} · ${h(s.fx.as_of || '')}</span></li>` : ''}</ul></div>`;
    }
    const canShare = q.pricing_state !== 'sample';
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/quotes">${h(t('הצעות', 'Quotes'))}</a> / <bdi class="ltr">${h(q.ref)}</bdi>`, eyebrow: `${badge(ctx, q.pricing_state)}`.replace(/<[^>]+>/g, ''),
      title: q.product ? i18n.pick(ctx.lang, q.product.title) : q.ref, lede: `${t('יציאה', 'Departure')} ${P.departure ? i18n.date(ctx.lang, P.departure) : '—'}${P.returnDate ? ` · ${t('חזרה', 'return')} ${i18n.date(ctx.lang, P.returnDate)}` : ''} · ${cat.tierLabel(ctx.lang, P.tier)}${client ? ` · ${client.name}` : ''}`,
      actions: `${canShare ? `<a class="btn" href="/partners/app/sales?product=${h(q.product?.slug || '')}&quote=${h(q.ref)}">${icon('send')} ${h(t('שיתוף ללקוח', 'Share with client'))}</a>` : ''}
        ${q.pricing_state !== 'sample' ? `<a class="btn secondary" href="/partners/app/bookings/new?quote=${h(q.ref)}">${icon('bag')} ${h(t('בקשת זמינות / הזמנה', 'Availability / booking request'))}</a>` : ''}
        <a class="btn ghost" href="/partners/app/quotes/new?product=${h(q.product?.slug || '')}">${icon('plus')} ${h(t('הצעה נוספת', 'Another quote'))}</a>` })}
      <div class="grid g-side"><div class="stack">${priceBlock}
        ${P.stays?.length ? `<div class="card"><h3>${h(t('לינה לפי המסלול', 'Stays on this route'))}</h3><ol class="days">${P.stays.map((x) => `<li><span class="d">${h(cat.areaLabel(ctx.lang, x.area))} · ${x.nights} ${h(t('לילות', 'nights'))}</span><p>${h(x.lodge || t('לא נקבע', 'not set'))}</p></li>`).join('')}</ol></div>` : ''}
      </div><div class="stack">${P.stays?.length ? ui.routeMap(ctx, P.stays) : ''}
        <div class="card"><h3>${h(t('פרטי ההצעה', 'Quote details'))}</h3><ul class="list"><li><span>${h(t('סטטוס', 'Status'))}</span>${badge(ctx, q.status)}</li><li><span>${h(t('נוסעים', 'Travellers'))}</span><span>${h(P.pax ?? '')}</span></li><li><span>${h(t('נוצרה', 'Created'))}</span><span>${h(i18n.date(ctx.lang, q.created_at.slice(0, 10)))}</span></li></ul>
        ${['draft', 'ready', 'shared'].includes(q.status) ? `<form method="post" action="/partners/app/quotes/${h(q.ref)}/withdraw" data-confirm="${h(t('לבטל את ההצעה?', 'Withdraw this quote?'))}">${csrfField(ctx)}<button class="btn ghost sm">${h(t('ביטול ההצעה', 'Withdraw quote'))}</button></form>` : ''}</div></div></div>`;
    ctx.page({ title: q.ref, body });
  });
  app.post('/partners/app/quotes/:ref/withdraw', (ctx) => {
    const q = quotes.get(ctx, ctx.params.ref);
    if (!q) return ctx.error(404, 'ההצעה לא נמצאה', 'Quote not found');
    db.run("UPDATE quotes SET status='withdrawn', updated_at=datetime('now') WHERE id=?", q.id);
    db.run("UPDATE share_links SET revoked=1 WHERE json_extract(payload,'$.quote_ref')=? AND agency_id=?", q.ref, q.agency_id);
    db.audit(ctx, 'quote.withdraw', 'quote', q.ref);
    ctx.redirect(`/partners/app/quotes/${q.ref}?m=saved`);
  });

  // ---------- Concierge ----------
  app.get('/partners/app/concierge', (ctx) => {
    const t = ctx.t;
    const hist = db.all("SELECT * FROM chat_messages WHERE user_id=? AND thread='concierge' ORDER BY id DESC LIMIT 20", ctx.user.id).reverse();
    const answer = ctx.query.a ? db.get("SELECT * FROM chat_messages WHERE id=? AND user_id=? AND thread='concierge'", sec.int(ctx.query.a, 1, 1e9, 0), ctx.user.id) : null;
    const examples = [t('יש לי 4 לקוחות שרוצים לטוס בספטמבר. תכין לי מסלול, מחיר, סרטון, קטלוג והודעת מכירה בעברית עם הלוגו שלי.', 'I have 4 clients who want to travel in September. Prepare an itinerary, price, video, catalogue and a sales message in English with my logo.'),
      t('מה ההבדל בין רמת סיגנצ׳ר לקלאסיק?', 'What is the difference between Signature and Classic?'), t('האם צריך ויזה לטנזניה?', 'Do travellers need a visa for Tanzania?'), t('כתוב הודעת WhatsApp ללקוח על ירח דבש', 'Write a WhatsApp message to a client about the honeymoon')];
    const body = `${pageHeader({ eyebrow: t('קונסיירז׳ AI', 'AI Concierge'), title: t('שאלו כל דבר על NYIKARA', 'Ask anything about NYIKARA'), lede: ctx.aiMode === 'live' ? t('מחובר למודל AI עם כלים מבוקרים. מחירים מגיעים רק ממנוע התמחור.', 'Connected to an AI model with controlled tools. Prices come only from the pricing engine.') : t('מצב חיפוש ידע: לא מחובר מודל AI. מוצגים רק פריטי ידע מאומתים עם מקור, ותהליכים קבועים (הצעה, הודעות, חבילת מכירה).', 'Knowledge-search mode: no AI model connected. You get verified knowledge items with sources, plus fixed workflows (quote, messages, sales package).') })}
      <div class="grid g-side"><div class="card"><div class="chat" style="max-height:none">${hist.map((m) => { const meta = db.json(m.meta, {}); return `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${h(m.content)}${meta?.sources?.length ? `<div class="src">${meta.sources.map((s) => `${s.url ? `<a href="${h(s.url)}" target="_blank" rel="noopener">${h(s.label)}</a>` : h(s.label)} · ${h(s.verified_at || '')}`).join('<br>')}</div>` : ''}</div>`; }).join('') || `<p class="muted small">${h(t('אין עדיין שיחה.', 'No conversation yet.'))}</p>`}
        ${answer ? '' : ''}</div>
        <form method="post" action="/partners/app/concierge" class="chat-form" style="border:0;padding:12px 0 0">${csrfField(ctx)}<label class="sr" for="cq">${h(t('הודעה', 'Message'))}</label><textarea id="cq" name="message" rows="2" maxlength="2000" required placeholder="${h(t('כתבו שאלה או בקשה…', 'Write a question or request…'))}"></textarea><button class="btn">${icon('send')}</button></form></div>
      <div class="stack"><div class="card"><h3>${h(t('נסו', 'Try'))}</h3><div class="prompts">${examples.map((e) => `<button type="button" data-ask="${h(e)}">${h(e)}</button>`).join('')}</div></div>
        <div class="card"><h3>${h(t('כללי הקונסיירז׳', 'Concierge rules'))}</h3><ul class="ticks small"><li>${h(t('עונה רק ממידע מאומת, עם מקור ותאריך בדיקה', 'Answers only from verified information, with source and check date'))}</li><li>${h(t('לא מחשב מחירים — רק מנוע התמחור', 'Never calculates prices — only the pricing engine does'))}</li><li>${h(t('כשחסר מידע — פותח בקשת בירור', 'Opens a clarification request when information is missing'))}</li><li>${h(t('לא שולח דבר ללקוחות — מכין טיוטות לאישורכם', 'Never sends anything to clients — prepares drafts for you'))}</li></ul></div></div></div>`;
    ctx.page({ title: t('קונסיירז׳', 'Concierge'), body });
  });
  app.post('/partners/app/concierge', async (ctx) => {
    if (!sec.rateLimit(`cc:${ctx.user.id}`, 30, 300).ok) return ctx.error(429, 'יותר מדי הודעות. המתינו מעט.', 'Too many messages. Please wait a moment.');
    await concierge.handle(ctx, sec.clean(ctx.body.message, 2000));
    ctx.redirect('/partners/app/concierge');
  });
  app.post('/partners/api/concierge', async (ctx) => {
    if (!sec.rateLimit(`cc:${ctx.user.id}`, 30, 300).ok) return ctx.json(429, { text: ctx.t('יותר מדי הודעות. המתינו מעט.', 'Too many messages. Please wait a moment.') });
    const msg = sec.clean(ctx.body.message, 4000);
    if (!msg) return ctx.json(400, { text: '' });
    const out = await concierge.handle(ctx, msg);
    ctx.json(200, { text: out.text, sources: out.sources || [], actions: out.actions || [], mode: out.mode });
  });

  // ---------- Sales Center ----------
  function payloadFrom(ctx, src) {
    const p = cat.product(src.product) || cat.products().find((x) => x.flagship);
    const items = [].concat(src.items || []).filter((x) => bundle.ITEMS.includes(x));
    const q = src.quote ? quotes.get(ctx, src.quote) : null;
    return { product_slug: p.slug, items: items.length ? items : ['itinerary', 'hotels', 'gallery', 'faq', 'terms', 'enquiry', ...(q ? ['quote'] : [])], quote_ref: q && q.pricing_state !== 'sample' && q.product?.slug === p.slug ? q.ref : null,
      client_name: sec.clean(src.client_name, 120), lang: src.dl === 'en' ? 'en' : src.dl === 'he' ? 'he' : ctx.lang, note: sec.clean(src.note, 600), client_id: src.client ? Number(src.client) : null };
  }
  app.get('/partners/app/sales', (ctx) => {
    const t = ctx.t;
    const pl = payloadFrom(ctx, { ...ctx.query, items: ctx.query.items ? String(ctx.query.items).split(',') : undefined });
    const p = cat.product(pl.product_slug);
    const myQuotes = quotes.list(ctx, { limit: 50 }).filter((q) => q.product?.slug === p.slug && q.pricing_state !== 'sample' && !['withdrawn', 'expired'].includes(q.status));
    const q = pl.quote_ref ? quotes.get(ctx, pl.quote_ref) : null;
    const u = ctx.user;
    const agent = { ...u };
    const links = db.all('SELECT * FROM share_links WHERE user_id=? ORDER BY id DESC LIMIT 8', u.id);
    const wa = msgs.whatsapp({ lang: pl.lang, product: p, agent: u, clientName: pl.client_name, link: null, quote: q });
    const em = msgs.email({ lang: pl.lang, product: p, agent: u, clientName: pl.client_name, link: null, quote: q });
    const white = u.branding_mode === 'white_label' && u.white_label_approved;
    const itemsUI = bundle.ITEMS.map((k) => {
      const dis = k === 'quote' && !q;
      return `<label class="check"><input type="checkbox" name="items" value="${k}"${pl.items.includes(k) && !dis ? ' checked' : ''}${dis ? ' disabled' : ''}> <span>${h(t(...bundle.ITEM_LABELS[k]))}${dis ? ` <span class="xs muted">(${h(t('בחרו הצעה תקפה', 'pick a valid quote'))})</span>` : ''}</span></label>`;
    }).join('');
    const body = `${pageHeader({ eyebrow: t('מרכז מכירות', 'Sales Center'), title: t('חבילת מכירה בלחיצה', 'One-click sales package'), lede: t('בחרו מה לכלול, צפו בתצוגה מקדימה ושתפו בעצמכם. שום דבר לא נשלח ללקוח בלי פעולה שלכם.', 'Choose what to include, preview it, and share it yourself. Nothing is ever sent to a client without your action.') })}
      <div class="grid g-side"><div class="stack">
        <form class="card stack" method="get" action="/partners/app/sales">
          <div class="field"><label for="s-p">${h(t('מסלול', 'Journey'))}</label><select id="s-p" name="product" data-autosubmit>${cat.products().map((x) => `<option value="${h(x.slug)}"${x.slug === p.slug ? ' selected' : ''}>${h(x.code)} · ${h(i18n.pick(ctx.lang, x.title))}</option>`).join('')}</select></div>
          <div class="form-row"><div class="field"><label for="s-q">${h(t('הצעת מחיר', 'Quote'))}</label><select id="s-q" name="quote"><option value="">${h(t('ללא מחיר', 'No price'))}</option>${myQuotes.map((x) => `<option value="${h(x.ref)}"${x.ref === pl.quote_ref ? ' selected' : ''}>${h(x.ref)} · ${h(x.pricing_state === 'final' ? i18n.money(ctx.lang, x.sellObj.total, x.sellObj.currency) : t('ללא מחיר סופי', 'no final price'))}</option>`).join('')}</select></div>
          <div class="field"><label for="s-l">${h(t('שפה', 'Language'))}</label><select id="s-l" name="dl"><option value="he"${pl.lang === 'he' ? ' selected' : ''}>עברית</option><option value="en"${pl.lang === 'en' ? ' selected' : ''}>English</option></select></div></div>
          <div class="field"><label for="s-c">${h(t('שם הלקוח (מופיע במסמך)', 'Client name (shown on the document)'))}</label><input id="s-c" name="client_name" value="${h(pl.client_name)}" maxlength="120"></div>
          <div class="field"><label for="s-n">${h(t('הערה אישית', 'Personal note'))}</label><textarea id="s-n" name="note" rows="2" maxlength="600">${h(pl.note)}</textarea></div>
          <fieldset><legend>${h(t('מה לכלול', 'Include'))}</legend><div class="grid g2">${itemsUI}</div></fieldset>
          <p class="small">${h(t('מיתוג', 'Branding'))}: <b>${h(white ? t('White label (מאושר בהסכם)', 'White label (approved by agreement)') : t('מיתוג משותף: הסוכנות שלכם + NYIKARA', 'Co-branded: your agency + NYIKARA'))}</b> · <a href="/partners/app/profile">${h(t('הלוגו והצבע', 'Logo & colour'))}</a></p>
          <div class="row" style="gap:8px"><button class="btn secondary" name="preview" value="1">${icon('eye')} ${h(t('תצוגה מקדימה', 'Preview'))}</button></div></form>
        ${ctx.query.preview ? `<div class="card"><div class="card-head"><h3>${h(t('תצוגה מקדימה — כך הלקוח יראה', 'Preview — what the client will see'))}</h3></div>${bundle.render(ctx, pl, { mode: 'preview', agent, quote: q })}
          <form method="post" action="/partners/app/sales/link" class="row" style="gap:8px;margin-top:16px">${csrfField(ctx)}
            ${Object.entries({ product: pl.product_slug, quote: pl.quote_ref || '', dl: pl.lang, client_name: pl.client_name, note: pl.note }).map(([k, v]) => `<input type="hidden" name="${k}" value="${h(v)}">`).join('')}${pl.items.map((i) => `<input type="hidden" name="items[]" value="${h(i)}">`).join('')}
            <label class="small" for="s-exp">${h(t('תוקף הקישור', 'Link valid for'))}</label><select id="s-exp" name="days"><option value="7">7 ${h(t('ימים', 'days'))}</option><option value="14" selected>14 ${h(t('ימים', 'days'))}</option><option value="30">30 ${h(t('ימים', 'days'))}</option></select>
            <button class="btn">${icon('link')} ${h(t('יצירת קישור מאובטח', 'Create secure link'))}</button></form></div>` : ''}
      </div><div class="stack">
        <div class="card"><h3>${icon('whatsapp')} WhatsApp</h3><textarea id="wa-text" rows="10" readonly>${h(wa)}</textarea><div class="row" style="gap:8px;margin-top:8px"><button class="btn sm secondary" type="button" data-copy="wa-text" data-done="${h(t('הועתק', 'Copied'))}">${h(t('העתקה', 'Copy'))}</button></div></div>
        <div class="card"><h3>${icon('mail')} ${h(t('אימייל', 'Email'))}</h3><input id="em-sub" value="${h(em.subject)}" readonly><textarea id="em-text" rows="10" readonly style="margin-top:8px">${h(em.body)}</textarea><button class="btn sm secondary" type="button" data-copy="em-text" data-done="${h(t('הועתק', 'Copied'))}" style="margin-top:8px">${h(t('העתקה', 'Copy'))}</button></div>
        <div class="card"><h3>${h(t('קישורים ששיתפתי', 'My shared links'))}</h3>${links.length ? `<ul class="list">${links.map((l) => { const d = db.json(l.payload, {}); return `<li><div><b>${h(d.client_name || d.product_slug)}</b><div class="xs muted">${h(t('נפתח', 'Opened'))} ${l.opens}× · ${h(t('עד', 'until'))} ${h(l.expires_at.slice(0, 10))}${l.revoked ? ' · ' + h(t('בוטל', 'revoked')) : ''}</div></div>${l.revoked ? '' : `<form method="post" action="/partners/app/sales/link/${l.id}/revoke">${csrfField(ctx)}<button class="btn ghost sm">${h(t('ביטול', 'Revoke'))}</button></form>`}</li>`; }).join('')}</ul>` : `<p class="small muted">${h(t('עוד לא נוצרו קישורים.', 'No links yet.'))}</p>`}</div>
      </div></div>`;
    ctx.page({ title: t('מרכז מכירות', 'Sales Center'), body });
  });
  app.post('/partners/app/sales/link', (ctx) => {
    const t = ctx.t;
    const pl = payloadFrom(ctx, ctx.body);
    if (pl.quote_ref) {
      const q = quotes.get(ctx, pl.quote_ref);
      if (!q || q.pricing_state === 'sample') return ctx.error(422, 'לא ניתן לשתף הצעה לדוגמה', 'A sample quote cannot be shared');
    }
    const days = sec.oneOf(String(ctx.body.days), ['7', '14', '30'], '14');
    const raw = sec.token(24);
    const exp = new Date(Date.now() + Number(days) * 864e5).toISOString();
    const id = db.run("INSERT INTO share_links (token_hash, agency_id, user_id, kind, payload, expires_at) VALUES (?,?,?, 'bundle', ?, ?)", sec.sha256(raw), ctx.user.agency_id, ctx.user.id, JSON.stringify(pl), exp).lastInsertRowid;
    if (pl.quote_ref) db.run("UPDATE quotes SET status='shared', updated_at=datetime('now') WHERE ref=? AND agency_id=? AND status='ready'", pl.quote_ref, ctx.user.agency_id);
    db.audit(ctx, 'share.create', 'share_link', id, { product: pl.product_slug, quote: pl.quote_ref });
    const url = `${baseUrl(ctx)}/partners/s/${raw}`;
    const p = cat.product(pl.product_slug);
    const q = pl.quote_ref ? quotes.get(ctx, pl.quote_ref) : null;
    const wa = msgs.whatsapp({ lang: pl.lang, product: p, agent: ctx.user, clientName: pl.client_name, link: url, quote: q });
    const em = msgs.email({ lang: pl.lang, product: p, agent: ctx.user, clientName: pl.client_name, link: url, quote: q });
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/sales">${h(t('מרכז מכירות', 'Sales Center'))}</a>`, title: t('הקישור המאובטח מוכן', 'Your secure link is ready'), lede: t('הקישור מוצג פעם אחת בלבד. שמרו או שתפו אותו עכשיו. אפשר לבטל אותו בכל עת.', 'The link is shown only once. Copy or share it now. You can revoke it any time.') })}
      <div class="grid g2"><div class="card stack"><label class="label" for="lnk">${h(t('קישור', 'Link'))}</label><input id="lnk" value="${h(url)}" readonly dir="ltr">
        <div class="row" style="gap:8px"><button class="btn sm" type="button" data-copy="lnk" data-done="${h(t('הועתק', 'Copied'))}">${h(t('העתקה', 'Copy'))}</button><a class="btn sm secondary" href="${h(url)}" target="_blank" rel="noopener">${icon('eye')} ${h(t('פתיחה', 'Open'))}</a><a class="btn sm secondary" href="/partners/s/${raw}/print" target="_blank" rel="noopener">${icon('download')} PDF</a></div>
        <p class="xs muted">${h(t(`בתוקף עד ${i18n.date(ctx.lang, exp.slice(0, 10))}. פניות מהקישור נרשמות אליכם.`, `Valid until ${i18n.date(ctx.lang, exp.slice(0, 10))}. Enquiries from this link are attributed to you.`))}</p></div>
        <div class="card stack"><h3>${h(t('שליחה — בלחיצה שלכם', 'Send — with your own click'))}</h3><textarea id="wa2" rows="8" readonly>${h(wa)}</textarea>
          <div class="row" style="gap:8px"><a class="btn sm" href="https://wa.me/?text=${encodeURIComponent(wa)}" target="_blank" rel="noopener">${icon('whatsapp')} ${h(t('פתיחה ב־WhatsApp', 'Open in WhatsApp'))}</a>
          <a class="btn sm secondary" href="mailto:?subject=${encodeURIComponent(em.subject)}&body=${encodeURIComponent(em.body)}">${icon('mail')} ${h(t('פתיחה במייל', 'Open in email'))}</a><button class="btn sm ghost" type="button" data-copy="wa2" data-done="${h(t('הועתק', 'Copied'))}">${h(t('העתקה', 'Copy'))}</button></div></div></div>`;
    ctx.page({ title: t('קישור מוכן', 'Link ready'), body });
  });
  app.post('/partners/app/sales/link/:id/revoke', (ctx) => {
    const s = scope(ctx);
    db.run(`UPDATE share_links SET revoked=1 WHERE id=? AND ${s.sql}`, sec.int(ctx.params.id, 1, 1e9, 0), ...s.args);
    db.audit(ctx, 'share.revoke', 'share_link', ctx.params.id);
    ctx.redirect('/partners/app/sales?m=saved');
  });

  // ---------- Marketing ----------
  app.get('/partners/app/marketing', (ctx) => {
    const t = ctx.t;
    const media = db.all("SELECT * FROM media_assets WHERE status='approved' AND (license_expires IS NULL OR license_expires >= date('now')) ORDER BY id DESC");
    const ps = cat.products();
    const posts = ps.slice(0, 6).map((p) => ({ p, text: t(`✦ ${i18n.pick('he', p.title)}\n${i18n.pick('he', p.pitch)}\n${p.days} ימים · ספארי פרטי בטנזניה\nלפרטים ולהצעה אישית — שלחו הודעה.`, `✦ ${i18n.pick('en', p.title)}\n${i18n.pick('en', p.pitch)}\n${p.days} days · private Tanzania safari\nMessage me for details and a personal proposal.`) }));
    const body = `${pageHeader({ eyebrow: t('שיווק', 'Marketing'), title: t('מרכז שיווק', 'Marketing Center'), lede: t('רק חומרים עם זכויות שימוש מאושרות. כל פריט מציג בעלים, רישיון ומה מותר לעשות בו.', 'Only materials with approved usage rights. Each item shows owner, licence and what you may do with it.') })}
      ${notice('warn', h(t('צילומים וסרטונים של הלודג׳ים: הבקשות לזכויות שימוש נשלחו לספקים וממתינות לאישור. לא נעשה שימוש בתמונות ללא אישור.', 'Lodge photos and videos: usage-rights requests were sent to suppliers and are pending. No imagery is used without permission.')))}
      <h2>${h(t('ספריית מדיה מאושרת', 'Approved media library'))}</h2>
      ${media.length ? `<div class="pgrid">${media.map((m) => `<article class="pcard"><div class="img"><img src="${h(m.thumb_url || m.url)}" alt="${h(m.title)}" loading="lazy"></div><div class="b"><h3>${h(m.title)}</h3>
        <p class="xs muted">© ${h(m.owner)} · ${h(m.license)}${m.license_expires ? ` · ${h(t('עד', 'until'))} ${h(m.license_expires)}` : ''}</p>
        <p class="xs">${m.may_distribute ? '✓ ' + h(t('הפצה', 'Distribute')) : '✕ ' + h(t('הפצה', 'Distribute'))} · ${m.may_edit ? '✓ ' + h(t('עריכה', 'Edit')) : '✕ ' + h(t('עריכה', 'Edit'))} · ${m.may_brand ? '✓ ' + h(t('מיתוג', 'Brand')) : '✕ ' + h(t('מיתוג', 'Brand'))}</p>
        ${m.may_distribute ? `<a class="btn sm secondary" href="${h(m.url)}" download>${icon('download')} ${h(t('הורדה', 'Download'))}</a>` : ''}</div></article>`).join('')}</div>` : empty(t('אין עדיין מדיה מאושרת', 'No approved media yet'), t('הפריטים יופיעו כאן ברגע שיתקבל אישור זכויות.', 'Items appear here once rights are approved.'), '', 'image')}
      <h2 style="margin-top:32px">${h(t('טקסטים מוכנים לרשתות', 'Ready-to-post captions'))}</h2><p class="small muted">${h(t('מבוססים על תוכן הקטלוג המאומת בלבד. ללא מחירים, ללא הבטחות לתצפיות.', 'Based only on verified catalogue content. No prices, no sighting promises.'))}</p>
      <div class="grid g2">${posts.map((x, i) => `<div class="card"><h3>${h(i18n.pick(ctx.lang, x.p.title))}</h3><textarea id="post-${i}" rows="5" readonly>${h(x.text)}</textarea><button class="btn sm secondary" type="button" data-copy="post-${i}" data-done="${h(t('הועתק', 'Copied'))}" style="margin-top:8px">${h(t('העתקה', 'Copy'))}</button></div>`).join('')}</div>`;
    ctx.page({ title: t('שיווק', 'Marketing'), body });
  });

  // ---------- My sales page ----------
  app.get('/partners/app/page', (ctx) => {
    const t = ctx.t; const u = ctx.user;
    const leads = db.get("SELECT COUNT(*) n FROM leads WHERE user_id=? AND source='agent_page'", u.id).n;
    const path = u.page_slug ? `/partners/a/${u.page_slug}` : null;
    const body = `${pageHeader({ eyebrow: t('העמוד שלי', 'My page'), title: t('עמוד המכירה האישי', 'Personal sales page'), lede: t('עמוד ממותג עם המסלולים וטופס פנייה. כל פנייה נרשמת אליכם ושייכת לכם בלבד.', 'A branded page with journeys and an enquiry form. Every enquiry is attributed to you and stays yours.') })}
      <div class="grid g2"><form method="post" action="/partners/app/page" class="card stack">${csrfField(ctx)}
        <div class="field"><label for="pg-s">${h(t('כתובת העמוד', 'Page address'))}</label><input id="pg-s" name="slug" value="${h(u.page_slug || '')}" pattern="[a-z0-9]+(-[a-z0-9]+)*" minlength="3" maxlength="40" dir="ltr" required><span class="hint">${h(t('אותיות לטיניות קטנות, ספרות ומקפים', 'Lowercase letters, digits and hyphens'))}</span></div>
        <div class="field"><label for="pg-t">${h(t('תואר', 'Title'))}</label><input id="pg-t" name="title" value="${h(u.title || '')}" maxlength="80"></div>
        <div class="field"><label for="pg-i">${h(t('פתיח', 'Intro'))}</label><textarea id="pg-i" name="intro" rows="3" maxlength="400">${h(u.page_intro || '')}</textarea></div>
        <button class="btn">${h(t('שמירה', 'Save'))}</button></form>
      <div class="card stack">${path ? `<p><a class="btn secondary" href="${h(path)}" target="_blank" rel="noopener">${icon('eye')} ${h(t('צפייה בעמוד', 'View page'))}</a></p><input id="pg-url" value="${h(baseUrl(ctx) + path)}" readonly dir="ltr"><button class="btn sm secondary" type="button" data-copy="pg-url" data-done="${h(t('הועתק', 'Copied'))}">${h(t('העתקת קישור', 'Copy link'))}</button>
        <div class="qr"><img src="/partners/qr.svg?u=${encodeURIComponent(path)}" alt="${h(t('קוד QR לעמוד', 'QR code for the page'))}" width="180" height="180"></div><p class="xs muted">${h(t('הדפיסו את קוד ה־QR על כרטיס ביקור או בחלון הסוכנות.', 'Print the QR code on a business card or in your agency window.'))}</p>` : notice('info', h(t('בחרו כתובת לעמוד כדי לפרסם אותו.', 'Choose an address to publish your page.')))}
        <p>${h(t('פניות מהעמוד', 'Enquiries from your page'))}: <b class="num">${leads}</b></p></div></div>`;
    ctx.page({ title: t('העמוד שלי', 'My page'), body, flash: flashMsg(ctx) });
  });
  app.post('/partners/app/page', (ctx) => {
    const slug = sec.clean(ctx.body.slug, 40).toLowerCase();
    if (!/^[a-z0-9-]{3,40}$/.test(slug)) return ctx.error(422, 'כתובת לא תקינה', 'Invalid address');
    const taken = db.get('SELECT id FROM users WHERE page_slug=? AND id<>?', slug, ctx.user.id);
    if (taken) return ctx.error(409, 'הכתובת תפוסה. בחרו אחרת.', 'That address is taken. Choose another.');
    db.run('UPDATE users SET page_slug=?, title=?, page_intro=? WHERE id=?', slug, sec.clean(ctx.body.title, 80) || null, sec.clean(ctx.body.intro, 400) || null, ctx.user.id);
    db.audit(ctx, 'page.update', 'user', ctx.user.id);
    ctx.redirect('/partners/app/page?m=saved');
  });

  // ---------- CRM ----------
  app.get('/partners/app/clients', (ctx) => {
    const t = ctx.t;
    const list = ownClients(ctx);
    const view = ctx.query.view === 'list' ? 'list' : 'board';
    const owners = ctx.user.role !== 'agent' ? Object.fromEntries(db.all('SELECT id, name FROM users WHERE agency_id=?', ctx.user.agency_id ?? -1).map((x) => [x.id, x.name])) : {};
    const body = `${pageHeader({ eyebrow: t('לקוחות', 'Clients'), title: t('הלקוחות שלי', 'My clients'), actions: `<a class="btn" href="/partners/app/clients/new">${icon('plus')} ${h(t('לקוח חדש', 'New client'))}</a><a class="btn ghost" href="/partners/app/clients/export.csv">${icon('download')} CSV</a>` })}
      <div class="tabs"><a href="?view=board" ${view === 'board' ? 'aria-current="page"' : ''}>${h(t('לוח', 'Board'))}</a><a href="?view=list" ${view === 'list' ? 'aria-current="page"' : ''}>${h(t('רשימה', 'List'))}</a></div>
      ${!list.length ? empty(t('עדיין אין לקוחות', 'No clients yet'), t('הוסיפו לקוח או שתפו את העמוד האישי כדי לקבל פניות.', 'Add a client or share your personal page to receive enquiries.'), `<a class="btn" href="/partners/app/clients/new">${h(t('לקוח חדש', 'New client'))}</a>`, 'users')
        : view === 'board' ? `<div class="kanban">${STAGES.map((st) => { const cs = list.filter((c) => c.stage === st); return `<section class="kcol"><h4>${h(stageLabel(ctx, st))} <span class="num">${cs.length}</span></h4>${cs.map((c) => `<a class="kcard" href="/partners/app/clients/${c.id}"><b>${h(c.name)}</b><span class="xs muted">${h([c.party, c.travel_month].filter(Boolean).join(' · '))}</span>${owners[c.owner_user_id] ? `<span class="xs faint">${h(owners[c.owner_user_id])}</span>` : ''}</a>`).join('')}</section>`; }).join('')}</div>`
        : `<div class="table-wrap"><table class="table"><thead><tr><th>${h(t('שם', 'Name'))}</th><th>${h(t('שלב', 'Stage'))}</th><th>${h(t('מקור', 'Source'))}</th><th>${h(t('עודכן', 'Updated'))}</th></tr></thead><tbody>${list.map((c) => `<tr><td><a href="/partners/app/clients/${c.id}">${h(c.name)}</a></td><td>${h(stageLabel(ctx, c.stage))}</td><td>${h(c.source || '')}</td><td>${h(i18n.date(ctx.lang, c.updated_at.slice(0, 10)))}</td></tr>`).join('')}</tbody></table></div>`}`;
    ctx.page({ title: t('לקוחות', 'Clients'), body, flash: flashMsg(ctx) });
  });
  const clientForm = (ctx, c = {}) => {
    const t = ctx.t;
    const f = (n, l, type = 'text', extra = '') => `<div class="field"><label for="c-${n}">${h(l)}</label><input id="c-${n}" type="${type}" name="${n}" value="${h(c[n] || '')}" ${extra}></div>`;
    return `${csrfField(ctx)}${f('name', t('שם', 'Name'), 'text', 'required maxlength="120"')}<div class="form-row">${f('email', t('אימייל', 'Email'), 'email', 'maxlength="200"')}${f('phone', t('טלפון', 'Phone'), 'tel', 'maxlength="30"')}</div>
      <div class="form-row">${f('party', t('הרכב (לדוגמה: 2 מבוגרים, 2 ילדים)', 'Party (e.g. 2 adults, 2 children)'), 'text', 'maxlength="120"')}${f('travel_month', t('חודש נסיעה', 'Travel month'), 'text', 'maxlength="40"')}</div>
      ${f('budget_note', t('הערת תקציב', 'Budget note'), 'text', 'maxlength="200"')}
      <div class="field"><label for="c-stage">${h(t('שלב', 'Stage'))}</label><select id="c-stage" name="stage">${STAGES.map((s) => `<option value="${s}"${(c.stage || 'new') === s ? ' selected' : ''}>${h(stageLabel(ctx, s))}</option>`).join('')}</select></div>
      <label class="check"><input type="checkbox" name="consent" value="1"${c.consent ? ' checked' : ''}> <span>${h(t('הלקוח הסכים לשמירת פרטיו וליצירת קשר', 'The client agreed to storing their details and being contacted'))}</span></label>`;
  };
  const clientVals = (b) => ({ name: sec.clean(b.name, 120), email: sec.isEmail(b.email) ? sec.clean(b.email, 200).toLowerCase() : null, phone: sec.isPhone(b.phone) ? sec.clean(b.phone, 30) : null,
    party: sec.clean(b.party, 120) || null, travel_month: sec.clean(b.travel_month, 40) || null, budget_note: sec.clean(b.budget_note, 200) || null, stage: sec.oneOf(b.stage, STAGES, 'new'), consent: b.consent === '1' ? 1 : 0 });
  app.get('/partners/app/clients/new', (ctx) => ctx.page({ title: ctx.t('לקוח חדש', 'New client'), body: `${pageHeader({ crumbs: `<a href="/partners/app/clients">${h(ctx.t('לקוחות', 'Clients'))}</a>`, title: ctx.t('לקוח חדש', 'New client') })}<form method="post" action="/partners/app/clients" class="card stack" style="max-width:720px" data-draft="client">${clientForm(ctx)}<button class="btn">${h(ctx.t('שמירה', 'Save'))}</button></form>` }));
  app.post('/partners/app/clients', (ctx) => {
    if (ctx.user.role === 'admin') return ctx.error(403, 'מנהלי NYIKARA אינם מנהלים לקוחות של סוכנויות', 'NYIKARA admins do not own agency clients');
    const v = clientVals(ctx.body);
    if (!v.name) return ctx.error(422, 'יש להזין שם', 'Name is required');
    const id = db.run('INSERT INTO clients (agency_id, owner_user_id, name, email, phone, party, travel_month, budget_note, stage, source, consent, locale) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      ctx.user.agency_id, ctx.user.id, v.name, v.email, v.phone, v.party, v.travel_month, v.budget_note, v.stage, 'manual', v.consent, ctx.lang).lastInsertRowid;
    db.audit(ctx, 'client.create', 'client', id);
    ctx.redirect(`/partners/app/clients/${id}?m=created`);
  });
  app.get('/partners/app/clients/export.csv', (ctx) => {
    const rows = ownClients(ctx);
    const esc = (v) => { const s = String(v ?? ''); const safe = /^[=+\-@]/.test(s) ? "'" + s : s; return `"${safe.replace(/"/g, '""')}"`; }; // CSV-injection safe
    const csv = ['name,email,phone,party,travel_month,stage,source,consent,created_at', ...rows.map((c) => [c.name, c.email, c.phone, c.party, c.travel_month, c.stage, c.source, c.consent, c.created_at].map(esc).join(','))].join('\n');
    db.audit(ctx, 'client.export', 'client', null, { n: rows.length });
    ctx.res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="clients.csv"', 'Cache-Control': 'no-store' });
    ctx.res.end('﻿' + csv);
  });
  app.get('/partners/app/clients/:id', (ctx) => {
    const t = ctx.t;
    const c = ownedClient(ctx, ctx.params.id);
    if (!c) return ctx.error(404, 'הלקוח לא נמצא', 'Client not found');
    const notes = db.all('SELECT n.*, u.name uname FROM client_notes n JOIN users u ON u.id=n.user_id WHERE n.client_id=? ORDER BY n.id DESC', c.id);
    const tasks = db.all('SELECT * FROM tasks WHERE client_id=? ORDER BY done, due_at', c.id);
    const qs = quotes.list(ctx, { clientId: c.id });
    const leads = db.all('SELECT * FROM leads WHERE client_id=? ORDER BY id DESC', c.id);
    const books = db.all('SELECT * FROM booking_requests WHERE client_id=? AND agency_id=? ORDER BY id DESC', c.id, c.agency_id);
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/clients">${h(t('לקוחות', 'Clients'))}</a>`, title: c.name, lede: [c.email, c.phone, c.party].filter(Boolean).join(' · '),
      actions: `<a class="btn" href="/partners/app/quotes/new?client=${c.id}">${icon('quote')} ${h(t('הצעה', 'Quote'))}</a>${c.phone ? `<a class="btn secondary" href="https://wa.me/${h(c.phone.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a>` : ''}` })}
      <div class="grid g-side"><div class="stack">
        <form method="post" action="/partners/app/clients/${c.id}" class="card stack">${clientForm(ctx, c)}<button class="btn">${h(t('שמירה', 'Save'))}</button></form>
        <div class="card"><h3>${h(t('הערות', 'Notes'))}</h3><form method="post" action="/partners/app/clients/${c.id}/notes" class="stack">${csrfField(ctx)}<textarea name="body" rows="2" maxlength="2000" required></textarea><button class="btn sm">${h(t('הוספת הערה', 'Add note'))}</button></form>
          <ul class="list">${notes.map((n) => `<li><div><p style="margin:0;white-space:pre-wrap">${h(n.body)}</p><span class="xs muted">${h(n.uname)} · ${h(n.created_at.slice(0, 16))}</span></div></li>`).join('')}</ul></div>
      </div><div class="stack">
        <div class="card"><h3>${h(t('משימות', 'Tasks'))}</h3><form method="post" action="/partners/app/clients/${c.id}/tasks" class="stack">${csrfField(ctx)}<input name="title" maxlength="160" required placeholder="${h(t('לדוגמה: לשלוח מעקב', 'e.g. Send follow-up'))}"><input type="date" name="due" aria-label="${h(t('תאריך יעד', 'Due date'))}"><button class="btn sm">${h(t('הוספה', 'Add'))}</button></form>
          <ul class="list">${tasks.map((k) => `<li><span${k.done ? ' style="text-decoration:line-through"' : ''}>${h(k.title)}${k.due_at ? ` <span class="xs muted">${h(k.due_at)}</span>` : ''}</span>${k.done ? '' : `<form method="post" action="/partners/app/tasks/${k.id}/done">${csrfField(ctx)}<button class="btn ghost sm" aria-label="${h(t('סימון כבוצע', 'Mark done'))}">${icon('check')}</button></form>`}</li>`).join('')}</ul></div>
        <div class="card"><h3>${h(t('הצעות', 'Quotes'))}</h3>${qs.length ? `<ul class="list">${qs.map((q) => `<li><a href="/partners/app/quotes/${h(q.ref)}"><bdi class="ltr">${h(q.ref)}</bdi></a>${badge(ctx, q.pricing_state)}</li>`).join('')}</ul>` : `<p class="small muted">—</p>`}</div>
        <div class="card"><h3>${h(t('בקשות הזמנה', 'Booking requests'))}</h3>${books.length ? `<ul class="list">${books.map((b) => `<li><a href="/partners/app/bookings/${h(b.ref)}">${h(b.ref)}</a>${bstatus(ctx, b.status)}</li>`).join('')}</ul>` : `<p class="small muted">—</p>`}</div>
        <div class="card"><h3>${h(t('ייחוס', 'Attribution'))}</h3><p class="small">${h(t('מקור', 'Source'))}: ${h(c.source || '—')}</p>${leads.map((l) => `<p class="xs muted">${h(l.created_at.slice(0, 10))} · ${h(l.source)}${l.product_slug ? ' · ' + h(l.product_slug) : ''}${l.message ? `<br>“${h(l.message)}”` : ''}</p>`).join('')}</div>
        ${ctx.user.role !== 'agent' || c.owner_user_id === ctx.user.id ? `<form method="post" action="/partners/app/clients/${c.id}/delete" data-confirm="${h(t('למחוק את הלקוח וכל הנתונים שלו לצמיתות?', 'Permanently delete this client and all their data?'))}">${csrfField(ctx)}<button class="btn danger sm">${h(t('מחיקת הלקוח (זכות להישכח)', 'Delete client (right to erasure)'))}</button></form>` : ''}
      </div></div>`;
    ctx.page({ title: c.name, body, flash: flashMsg(ctx) });
  });
  app.post('/partners/app/clients/:id', (ctx) => {
    const c = ownedClient(ctx, ctx.params.id);
    if (!c) return ctx.error(404, 'הלקוח לא נמצא', 'Client not found');
    const v = clientVals(ctx.body);
    if (!v.name) return ctx.error(422, 'יש להזין שם', 'Name is required');
    db.run("UPDATE clients SET name=?, email=?, phone=?, party=?, travel_month=?, budget_note=?, stage=?, consent=?, updated_at=datetime('now') WHERE id=?", v.name, v.email, v.phone, v.party, v.travel_month, v.budget_note, v.stage, v.consent, c.id);
    db.audit(ctx, 'client.update', 'client', c.id, { stage: v.stage });
    ctx.redirect(`/partners/app/clients/${c.id}?m=saved`);
  });
  app.post('/partners/app/clients/:id/notes', (ctx) => {
    const c = ownedClient(ctx, ctx.params.id);
    if (!c) return ctx.error(404, 'הלקוח לא נמצא', 'Client not found');
    const b = sec.clean(ctx.body.body, 2000);
    if (b) { db.run('INSERT INTO client_notes (agency_id, client_id, user_id, body) VALUES (?,?,?,?)', c.agency_id, c.id, ctx.user.id, b); db.run("UPDATE clients SET updated_at=datetime('now') WHERE id=?", c.id); }
    ctx.redirect(`/partners/app/clients/${c.id}`);
  });
  app.post('/partners/app/clients/:id/tasks', (ctx) => {
    const c = ownedClient(ctx, ctx.params.id);
    if (!c) return ctx.error(404, 'הלקוח לא נמצא', 'Client not found');
    const title = sec.clean(ctx.body.title, 160);
    if (title) db.run('INSERT INTO tasks (agency_id, client_id, user_id, title, due_at) VALUES (?,?,?,?,?)', c.agency_id, c.id, ctx.user.id, title, sec.isDate(ctx.body.due) ? ctx.body.due : null);
    ctx.redirect(`/partners/app/clients/${c.id}`);
  });
  app.post('/partners/app/tasks/:id/done', (ctx) => {
    const k = db.get('SELECT * FROM tasks WHERE id=? AND user_id=?', sec.int(ctx.params.id, 1, 1e9, 0), ctx.user.id);
    if (!k) return ctx.error(404, 'לא נמצא', 'Not found');
    db.run('UPDATE tasks SET done=1 WHERE id=?', k.id);
    ctx.redirect(k.client_id ? `/partners/app/clients/${k.client_id}` : '/partners/app');
  });
  app.post('/partners/app/clients/:id/delete', (ctx) => {
    const c = ownedClient(ctx, ctx.params.id);
    if (!c) return ctx.error(404, 'הלקוח לא נמצא', 'Client not found');
    db.tx(() => {
      db.run('UPDATE quotes SET client_id=NULL WHERE client_id=?', c.id);
      db.run('UPDATE booking_requests SET client_id=NULL WHERE client_id=?', c.id);
      db.run("UPDATE leads SET name='[erased]', email=NULL, phone=NULL, message=NULL, client_id=NULL WHERE client_id=?", c.id);
      db.run('DELETE FROM clients WHERE id=?', c.id);
    });
    db.audit(ctx, 'client.erase', 'client', c.id);
    ctx.redirect('/partners/app/clients?m=deleted');
  });

  // ---------- Bookings (availability requests — never binding) ----------
  app.get('/partners/app/bookings', (ctx) => {
    const t = ctx.t; const s = scope(ctx);
    const list = db.all(`SELECT b.*, c.name cname FROM booking_requests b LEFT JOIN clients c ON c.id=b.client_id WHERE ${s.sql.replace(/agency_id|user_id/g, (m) => 'b.' + m)} ORDER BY b.id DESC`, ...s.args);
    const body = `${pageHeader({ eyebrow: t('בקשות הזמנה', 'Booking requests'), title: t('מרכז ההזמנות', 'Booking Center'), lede: t('בשלב זה ניתן להגיש בקשות זמינות בלבד. אין הזמנה מחייבת ואין תשלום עד לאישור משפטי, מסחרי ותפעולי של NYIKARA.', 'At this stage you can submit availability requests only. No binding booking and no payment until NYIKARA’s legal, commercial and operational approval.'),
      actions: `<a class="btn" href="/partners/app/bookings/new">${icon('plus')} ${h(t('בקשה חדשה', 'New request'))}</a>` })}
      ${notice('info', h(t('אין חיבור לזמינות בזמן אמת אצל הספקים. צוות NYIKARA בודק כל בקשה ידנית ומעדכן כאן.', 'There is no real-time supplier availability connection. The NYIKARA team checks every request manually and updates it here.')))}
      ${list.length ? `<div class="table-wrap" style="margin-top:16px"><table class="table"><thead><tr><th>${h(t('אסמכתה', 'Ref'))}</th><th>${h(t('לקוח', 'Client'))}</th><th>${h(t('תאריכים', 'Dates'))}</th><th>${h(t('סטטוס', 'Status'))}</th></tr></thead><tbody>${list.map((b) => `<tr><td><a href="/partners/app/bookings/${h(b.ref)}">${h(b.ref)}</a></td><td>${h(b.cname || '—')}</td><td>${h(b.travel_from || '')}${b.travel_to ? ' → ' + h(b.travel_to) : ''}</td><td>${bstatus(ctx, b.status)}</td></tr>`).join('')}</tbody></table></div>`
        : empty(t('אין בקשות', 'No requests yet'), t('הגישו בקשת זמינות מתוך הצעה או ישירות.', 'Submit an availability request from a quote or directly.'), '', 'bag')}`;
    ctx.page({ title: t('בקשות הזמנה', 'Booking requests'), body, flash: flashMsg(ctx) });
  });
  app.get('/partners/app/bookings/new', (ctx) => {
    const t = ctx.t;
    const q = ctx.query.quote ? quotes.get(ctx, ctx.query.quote) : null;
    const clients = ownClients(ctx);
    const P = q?.paramsObj || {};
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/bookings">${h(t('בקשות הזמנה', 'Booking requests'))}</a>`, title: t('בקשת זמינות', 'Availability request') })}
      <form method="post" action="/partners/app/bookings" class="card stack" style="max-width:720px">${csrfField(ctx)}
        ${q ? `<input type="hidden" name="quote" value="${h(q.ref)}"><p>${h(t('מבוסס על הצעה', 'Based on quote'))} <bdi class="ltr">${h(q.ref)}</bdi> · ${h(i18n.pick(ctx.lang, q.product.title))}</p>`
          : `<div class="field"><label for="b-p">${h(t('מסלול', 'Journey'))}</label><select id="b-p" name="product">${cat.products().map((p) => `<option value="${h(p.slug)}">${h(p.code)} · ${h(i18n.pick(ctx.lang, p.title))}</option>`).join('')}</select></div>`}
        <div class="form-row"><div class="field"><label for="b-f">${h(t('מתאריך', 'From'))}</label><input id="b-f" type="date" name="from" value="${h(P.departure || '')}" required></div><div class="field"><label for="b-t">${h(t('עד', 'To'))}</label><input id="b-t" type="date" name="to" value="${h(P.returnDate || '')}"></div></div>
        <div class="field"><label for="b-party">${h(t('הרכב הנוסעים', 'Travellers'))}</label><input id="b-party" name="party" maxlength="200" value="${h(P.pax ? `${P.pax} ${t('נוסעים', 'travellers')}` : '')}" required></div>
        <div class="field"><label for="b-c">${h(t('לקוח', 'Client'))}</label><select id="b-c" name="client"><option value="">—</option>${clients.map((c) => `<option value="${c.id}"${q?.client_id === c.id ? ' selected' : ''}>${h(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="b-n">${h(t('הערות ובקשות מיוחדות', 'Notes and special requests'))}</label><textarea id="b-n" name="notes" rows="3" maxlength="2000"></textarea></div>
        ${notice('warn', h(t('זו בקשת זמינות בלבד ואינה הזמנה מחייבת. לא ייגבה תשלום בשלב זה.', 'This is an availability request only, not a binding booking. No payment is taken at this stage.')))}
        <button class="btn">${h(t('שליחת הבקשה', 'Submit request'))}</button></form>`;
    ctx.page({ title: t('בקשת זמינות', 'Availability request'), body });
  });
  app.post('/partners/app/bookings', (ctx) => {
    if (ctx.user.role === 'admin') return ctx.error(403, 'בקשות מוגשות על ידי סוכנים', 'Requests are submitted by agents');
    const b = ctx.body;
    const q = b.quote ? quotes.get(ctx, b.quote) : null;
    if (q && q.pricing_state === 'sample') return ctx.error(422, 'לא ניתן להזמין הצעה לדוגמה', 'A sample quote cannot be booked');
    const p = q ? cat.product(q.product.slug) : cat.product(b.product);
    if (!p || !sec.isDate(b.from)) return ctx.error(422, 'חסרים פרטים', 'Missing details');
    const client = b.client ? ownedClient(ctx, b.client) : null;
    const ref = quotes.newRef('B');
    const id = db.run("INSERT INTO booking_requests (ref, agency_id, user_id, client_id, quote_id, product_id, travel_from, travel_to, party, notes, status) VALUES (?,?,?,?,?,?,?,?,?,?, 'submitted')",
      ref, ctx.user.agency_id, ctx.user.id, client?.id || null, q?.id || null, p.id, b.from, sec.isDate(b.to) ? b.to : null, sec.clean(b.party, 200), sec.clean(b.notes, 2000) || null).lastInsertRowid;
    db.run("INSERT INTO booking_events (booking_id, user_id, status, note) VALUES (?,?, 'submitted', ?)", id, ctx.user.id, 'Submitted by agent');
    if (client) db.run("UPDATE clients SET stage='booking_requested', updated_at=datetime('now') WHERE id=?", client.id);
    notifyAdmins(`Availability request ${ref}`, `${ctx.user.agency_name}: ${p.code} ${b.from}`, `/partners/admin/bookings`);
    db.audit(ctx, 'booking.request', 'booking', ref);
    ctx.redirect(`/partners/app/bookings/${ref}?m=requested`);
  });
  app.get('/partners/app/bookings/:ref', (ctx) => {
    const t = ctx.t; const s = scope(ctx);
    const b = db.get(`SELECT * FROM booking_requests WHERE ref=? AND ${s.sql}`, String(ctx.params.ref), ...s.args);
    if (!b) return ctx.error(404, 'הבקשה לא נמצאה', 'Request not found');
    const ev = db.all(`SELECT * FROM booking_events WHERE booking_id=? ${ctx.user.role === 'admin' ? '' : 'AND internal=0'} ORDER BY id`, b.id);
    const p = cat.productById(b.product_id);
    const order = ['submitted', 'reviewing', 'checking', 'options_sent', 'on_hold'];
    const cur = order.indexOf(b.status);
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/bookings">${h(t('בקשות הזמנה', 'Booking requests'))}</a>`, title: `${b.ref}`, lede: `${p ? i18n.pick(ctx.lang, p.title) : ''} · ${b.travel_from}${b.travel_to ? ' → ' + b.travel_to : ''} · ${b.party || ''}` })}
      <div class="grid g-side"><div class="card"><h3>${h(t('התקדמות', 'Progress'))}</h3><ol class="steps">${order.map((st, i) => `<li class="${i < cur ? 'done' : i === cur ? 'now' : ''}"><span class="k">${i + 1}</span>${h(ctx.t(...BOOKING_STATUS[st].slice(0, 2)))}</li>`).join('')}</ol>
        ${['declined', 'cancelled'].includes(b.status) ? bstatus(ctx, b.status) : ''}
        <h3 style="margin-top:24px">${h(t('יומן', 'Timeline'))}</h3><ul class="list">${ev.map((e) => `<li><div>${bstatus(ctx, e.status)} <span class="small">${h(e.note || '')}</span><div class="xs muted">${h(e.at)}</div></div></li>`).join('')}</ul></div>
      <div class="card">${notice('info', h(t('אין זו הזמנה מחייבת. אישור סופי ותשלום יתאפשרו רק לאחר פתיחת ההזמנות על ידי NYIKARA.', 'This is not a binding booking. Final confirmation and payment become possible only once NYIKARA opens bookings.')))}${b.notes ? `<p class="small" style="white-space:pre-wrap">${h(b.notes)}</p>` : ''}</div></div>`;
    ctx.page({ title: b.ref, body, flash: flashMsg(ctx) });
  });

  // ---------- Commissions ----------
  app.get('/partners/app/commissions', (ctx) => {
    const t = ctx.t; const s = scope(ctx);
    const model = require('../pricing').findCommissionModel(ctx.user.agency_id, null) || db.get("SELECT * FROM commission_models WHERE status='approved' AND (agency_id=? OR agency_id IS NULL) ORDER BY agency_id IS NOT NULL DESC LIMIT 1", ctx.user.agency_id ?? -1);
    const rows = db.all(`SELECT * FROM commissions WHERE ${s.sql} ORDER BY id DESC`, ...s.args);
    const sum = (st) => rows.filter((r) => r.status === st).reduce((a, r) => a + r.amount, 0);
    const cur = rows[0]?.currency || 'USD';
    const body = `${pageHeader({ eyebrow: t('עמלות', 'Commissions'), title: t('מרכז העמלות', 'Commission Center') })}
      ${model ? notice('ok', h(t(`מודל עמלות מאושר: ${model.name} — ${model.rate_pct}%`, `Approved commission model: ${model.name} — ${model.rate_pct}%`)))
        : notice('warn', `<b>${h(t('טרם אושר מודל עמלות', 'No commission model has been approved yet'))}</b><br>${h(t('שיעור העמלה ייקבע בהסכם סוכנות חתום. עד אז לא יוצגו סכומי עמלה בהצעות.', 'The commission rate will be set in a signed agency agreement. Until then no commission amounts are shown on quotes.'))}`)}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin:20px 0">${['expected', 'pending', 'approved', 'paid'].map((st) => `<div class="metric"><div class="l">${badge(ctx, st === 'pending' ? 'pending' : st)}</div><div class="v num">${h(i18n.money(ctx.lang, sum(st), cur))}</div></div>`).join('')}</div>
      ${rows.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${h(t('הזמנה', 'Booking'))}</th><th>${h(t('סכום', 'Amount'))}</th><th>${h(t('סטטוס', 'Status'))}</th><th>${h(t('שולם', 'Paid'))}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${h(r.ref || r.booking_id || '')}</td><td class="num">${h(i18n.money(ctx.lang, r.amount, r.currency))}</td><td>${badge(ctx, r.status)}</td><td>${h(r.paid_at || '—')}</td></tr>`).join('')}</tbody></table></div>`
        : empty(t('אין עדיין עמלות', 'No commissions yet'), t('עמלות יופיעו כאן לאחר הזמנות מאושרות, לפי המודל המאושר בהסכם.', 'Commissions appear here after confirmed bookings, under the model approved in your agreement.'), '', 'coins')}`;
    ctx.page({ title: t('עמלות', 'Commissions'), body });
  });

  require('./learn')(app);
};
module.exports.STAGES = STAGES;
module.exports.BOOKING_STATUS = BOOKING_STATUS;
