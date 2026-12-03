'use strict';
const { h } = require('../security');
const i18n = require('../i18n');

// ---- Icons: one consistent 24px, 1.5px-stroke line set (original) ----
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  quote: 'M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M9 13h6M9 17h4',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18',
  chat: 'M4 5h16v11H9l-5 4z',
  send: 'M4 12 20 4l-6 16-3-7z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
  cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.5 3-6 7-6s7 2.5 7 6M16 3.5a4 4 0 0 1 0 7.5M18 15c2.5.5 4 2.8 4 6',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  coins: 'M12 7c4 0 7-1.3 7-3s-3-3-7-3-7 1.3-7 3 3 3 7 3zM5 4v6c0 1.7 3 3 7 3s7-1.3 7-3V4M5 10v6c0 1.7 3 3 7 3s7-1.3 7-3v-6',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  life: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  shield: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 21l5-3 5 3-1.5-7',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7',
  x: 'M6 6l12 12M18 6 6 18',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5',
  alert: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  menu: 'M4 7h16M4 12h16M4 17h16',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
  whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 8.5c0 3 2.5 6.5 6.5 6.5l1-1.5-2-1-1 1c-1-.5-2.5-2-3-3l1-1-1-2z',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  play: 'M7 4v16l13-8z',
  calendar: 'M4 6h16v15H4zM4 10h16M9 3v5M15 3v5',
  file: 'M7 3h7l5 5v13H7zM14 3v5h5',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z',
};
const icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.info}"/></svg>`;

const T = (ctx) => (he, en) => i18n.t(ctx.lang, he, en);

// Status badges with consistent wording across the system.
const STATUS = {
  awaiting_rates: ['warn', 'ממתין לתעריפים מאומתים', 'Awaiting verified rates'],
  enquiries_only: ['info', 'פתוח לבקשות זמינות', 'Open for availability requests'],
  bookable: ['ok', 'ניתן להזמנה', 'Bookable'],
  draft: ['plain', 'טיוטה', 'Draft'], retired: ['plain', 'לא פעיל', 'Retired'],
  final: ['ok', 'מחיר סופי מאומת', 'Final verified price'], blocked: ['bad', 'חסום — חסרים נתונים', 'Blocked — data missing'], sample: ['warn', 'דוגמה בלבד', 'Sample only'],
  ready: ['ok', 'מוכן לשיתוף', 'Ready to share'], shared: ['info', 'שותף', 'Shared'], accepted: ['ok', 'התקבל', 'Accepted'], expired: ['plain', 'פג תוקף', 'Expired'], withdrawn: ['plain', 'בוטל', 'Withdrawn'],
  approved: ['ok', 'מאושר', 'Approved'], pending: ['warn', 'ממתין', 'Pending'], active: ['ok', 'פעיל', 'Active'], suspended: ['bad', 'מושעה', 'Suspended'], rejected: ['bad', 'נדחה', 'Rejected'],
  open: ['warn', 'פתוח', 'Open'], answered: ['ok', 'נענה', 'Answered'], closed: ['plain', 'סגור', 'Closed'],
  expected: ['info', 'צפויה', 'Expected'], paid: ['ok', 'שולמה', 'Paid'], void: ['plain', 'בוטלה', 'Void'],
  valid: ['ok', 'בתוקף', 'Valid'], refresh_required: ['warn', 'נדרש רענון', 'Refresh required'], revoked: ['bad', 'בוטלה', 'Revoked'],
  awaiting_content: ['warn', 'ממתין לתוכן מאושר', 'Awaiting approved content'], published: ['ok', 'פורסם', 'Published'],
  none: ['plain', 'אין הסכם', 'No agreement'], requested: ['warn', 'נשלחה בקשה', 'Requested'], negotiating: ['info', 'במו״מ', 'Negotiating'], signed: ['ok', 'נחתם', 'Signed'],
  superseded: ['plain', 'הוחלף', 'Superseded'], withdrawn_media: ['plain', 'הוסר', 'Withdrawn'],
};
function badge(ctx, status) {
  const s = STATUS[status];
  if (!s) return `<span class="badge plain">${h(status)}</span>`;
  return `<span class="badge ${s[0]}">${h(i18n.t(ctx.lang, s[1], s[2]))}</span>`;
}

function notice(kind, html, ic) {
  const i = ic || ({ warn: 'alert', bad: 'alert', ok: 'check' }[kind] || 'info');
  return `<div class="notice ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}">${icon(i)}<div>${html}</div></div>`;
}
function empty(title, body, action = '', ic = 'compass') {
  return `<div class="empty">${icon(ic)}<h3>${h(title)}</h3><p class="small">${h(body)}</p>${action}</div>`;
}
const csrfField = (ctx) => `<input type="hidden" name="_csrf" value="${h(ctx.csrf || '')}">`;
const ART = { arusha: 'lodge', tarangire: 'tarangire', ngorongoro: 'crater', serengeti: 'migration', zanzibar: 'zanzibar', safari: 'savanna', migration: 'migration', safari_beach: 'savanna' };
const art = (key) => `/assets/scenes/${ART[key] || key || 'savanna'}.svg`;

// ---- Navigation ----
function navItems(ctx) {
  const t = T(ctx);
  const u = ctx.user;
  const groups = [
    [null, [['/partners/app', 'home', t('בית', 'Home')], ['/partners/app/quotes/new', 'quote', t('הצעה מהירה', 'Quick quote')], ['/partners/app/concierge', 'spark', t('קונסיירז׳ AI', 'AI Concierge')]]],
    [t('מכירה', 'Sell'), [['/partners/app/catalog', 'compass', t('קטלוג', 'Catalogue')], ['/partners/app/sales', 'send', t('מרכז מכירות', 'Sales Center')], ['/partners/app/marketing', 'image', t('שיווק', 'Marketing')], ['/partners/app/page', 'link', t('העמוד שלי', 'My sales page')]]],
    [t('לקוחות ועסקאות', 'Clients & deals'), [['/partners/app/clients', 'users', t('לקוחות', 'Clients')], ['/partners/app/quotes', 'file', t('הצעות', 'Quotes')], ['/partners/app/bookings', 'bag', t('בקשות הזמנה', 'Booking requests')], ['/partners/app/commissions', 'coins', t('עמלות', 'Commissions')]]],
    [t('למידה', 'Learn'), [['/partners/app/academy', 'cap', t('אקדמיה', 'Academy')], ['/partners/app/simulator', 'chat', t('סימולטור מכירה', 'Sales simulator')], ['/partners/app/knowledge', 'book', t('מרכז ידע', 'Knowledge')], ['/partners/app/certificates', 'award', t('תעודות', 'Certificates')]]],
    [t('עזרה', 'Help'), [['/partners/app/trust', 'shield', t('מרכז אמינות', 'Trust Center')], ['/partners/app/support', 'life', t('תמיכה', 'Support')], ['/partners/app/profile', 'gear', t('פרופיל ומיתוג', 'Profile & branding')]]],
  ];
  if (u?.role === 'admin') {
    groups.unshift([t('ניהול', 'Admin'), [['/partners/admin', 'shield', t('מרכז ניהול', 'Command Center')]]]);
  }
  return groups;
}
function sideNav(ctx) {
  const path = ctx.url.pathname;
  const cur = (href) => (href === '/partners/app' ? path === href : path === href || path.startsWith(href + '/')) ? ' aria-current="page"' : '';
  return navItems(ctx).map(([g, items]) => `${g ? `<div class="grp">${h(g)}</div>` : ''}${items.map(([href, ic, label]) => `<a href="${href}"${cur(href)}>${icon(ic)}<span>${h(label)}</span></a>`).join('')}`).join('');
}

function head(ctx, title) {
  return `<!doctype html><html lang="${ctx.lang}" dir="${i18n.dir(ctx.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(title)} · NYIKARA Partner Cloud</title><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#173726"><meta name="csrf" content="${h(ctx.csrf || '')}">
<link rel="icon" href="/assets/img/seal.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Frank+Ruhl+Libre:wght@400;500&family=Heebo:wght@400;500&display=swap">
<link rel="stylesheet" href="/partners/static/css/pc.css?v=1"></head>`;
}
const previewBar = (ctx) => `<div class="preview-bar"><b>${h(T(ctx)('תצוגה מקדימה פרטית', 'Private preview'))}</b> · ${h(T(ctx)('המערכת אינה פתוחה לציבור. ההזמנות סגורות ומחירים מוצגים רק לאחר אימות מול ספקים.', 'Not open to the public. Bookings are closed and prices appear only after supplier verification.'))}</div>`;

function langSwitch(ctx) {
  const other = ctx.lang === 'he' ? 'en' : 'he';
  const u = new URL(ctx.url); u.searchParams.set('lang', other);
  return `<a class="iconbtn" href="${h(u.pathname + u.search)}" title="${other === 'he' ? 'עברית' : 'English'}" aria-label="${other === 'he' ? 'עברית' : 'English'}">${icon('globe')}</a>`;
}

function layout(ctx, { title, body, flash = '' }) {
  const t = T(ctx);
  const u = ctx.user;
  const initials = (u?.name || '?').split(/\s+/).map((x) => x[0]).slice(0, 2).join('');
  const mobCur = (p) => (ctx.url.pathname === p ? ' aria-current="page"' : '');
  return `${head(ctx, title)}<body>
<a class="skip" href="#main">${h(t('דלג לתוכן', 'Skip to content'))}</a>
${previewBar(ctx)}
<div class="shell">
  <aside class="side" id="side" aria-label="${h(t('ניווט ראשי', 'Main navigation'))}">
    <a class="brand" href="/partners/app"><b>NYIKARA</b><span>Partner Cloud</span></a>
    <nav class="nav">${sideNav(ctx)}</nav>
    <div class="side-foot">${h(u?.agency_name || 'NYIKARA')}<br>
      <form method="post" action="/partners/logout" style="margin-top:8px">${csrfField(ctx)}<button class="btn ghost sm" style="color:#c9d2c7;padding:0">${icon('logout')} ${h(t('התנתקות', 'Sign out'))}</button></form></div>
  </aside>
  <div class="main">
    <header class="top">
      <button class="iconbtn menu-btn" data-menu aria-controls="side" aria-expanded="false" aria-label="${h(t('תפריט', 'Menu'))}">${icon('menu')}</button>
      <form class="search" action="/partners/app/search" role="search">${icon('search')}<input type="search" name="q" placeholder="${h(t('חיפוש בחבילות, ידע, לקוחות…', 'Search journeys, knowledge, clients…'))}" aria-label="${h(t('חיפוש', 'Search'))}"></form>
      <div class="spacer"></div>
      ${langSwitch(ctx)}
      <a class="iconbtn" href="/partners/app/notifications" aria-label="${h(t('התראות', 'Notifications'))}">${icon('bell')}${ctx.unread ? '<span class="dot"></span>' : ''}</a>
      <a href="/partners/app/profile" class="avatar" aria-label="${h(t('פרופיל', 'Profile'))}">${h(initials)}</a>
    </header>
    <main id="main" class="content">${flash}${body}</main>
  </div>
</div>
<nav class="mob-nav" aria-label="${h(t('ניווט מהיר', 'Quick navigation'))}">
  <a href="/partners/app"${mobCur('/partners/app')}>${icon('home')}${h(t('בית', 'Home'))}</a>
  <a href="/partners/app/catalog"${mobCur('/partners/app/catalog')}>${icon('compass')}${h(t('קטלוג', 'Catalogue'))}</a>
  <a href="/partners/app/quotes/new"${mobCur('/partners/app/quotes/new')}>${icon('quote')}${h(t('הצעה', 'Quote'))}</a>
  <button type="button" data-cc-open>${icon('spark')}${h(t('קונסיירז׳', 'Concierge'))}</button>
  <a href="/partners/app/clients"${mobCur('/partners/app/clients')}>${icon('users')}${h(t('לקוחות', 'Clients'))}</a>
</nav>
<button class="cc-fab" type="button" data-cc-open>${icon('spark')}${h(t('שאלו את הקונסיירז׳', 'Ask the Concierge'))}</button>
${conciergeDrawer(ctx)}
<script nonce="${ctx.nonce}" src="/partners/static/js/app.js?v=1" defer></script>
</body></html>`;
}

function conciergeDrawer(ctx) {
  const t = T(ctx);
  const live = ctx.aiMode === 'live';
  return `<aside class="drawer" id="cc" aria-label="${h(t('קונסיירז׳ AI', 'AI Concierge'))}" aria-hidden="true">
  <header><b>${h(t('קונסיירז׳', 'Concierge'))}</b><button class="iconbtn" data-cc-close aria-label="${h(t('סגירה', 'Close'))}">${icon('x')}</button></header>
  <div class="mode${live ? ' live' : ''}">${h(live ? t('מחובר למודל AI · תשובות מבוססות מקורות מאומתים', 'Connected to an AI model · answers grounded in verified sources')
    : t('מצב חיפוש ידע: לא מחובר מודל AI. התשובות הן פריטי ידע מאומתים בלבד, עם מקור.', 'Knowledge-search mode: no AI model is connected. Answers are verified knowledge items only, with sources.'))}</div>
  <div class="chat" id="cc-chat" aria-live="polite">
    <div class="msg a">${h(t('שלום! אפשר לשאול על חבילות, עונות, לודג׳ים, כניסה לטנזניה — או לבקש הצעת מחיר, הודעת WhatsApp ומייל ללקוח.', 'Hello! Ask about journeys, seasons, lodges or entry rules — or ask for a quote, a WhatsApp message or an email for a client.'))}
      <div class="prompts" style="margin-top:10px">
        <button type="button" data-prompt="${h(t('מתי הזמן הטוב לראות את מעברי המארה?', 'When is the best time for the Mara crossings?'))}">${h(t('מעברי המארה', 'Mara crossings'))}</button>
        <button type="button" data-prompt="${h(t('מה כלול במסלול Signature?', 'What is included in Signature?'))}">${h(t('מה כלול', 'Inclusions'))}</button>
        <button type="button" data-prompt="${h(t('מה תנאי הביטול?', 'What are the cancellation terms?'))}">${h(t('תנאי ביטול', 'Cancellation'))}</button>
      </div></div>
  </div>
  <form class="chat-form" id="cc-form"><label class="sr" for="cc-in">${h(t('הודעה', 'Message'))}</label><textarea id="cc-in" name="message" rows="1" maxlength="2000" placeholder="${h(t('כתבו שאלה…', 'Write a question…'))}"></textarea>
  <button class="btn" type="submit" aria-label="${h(t('שליחה', 'Send'))}">${icon('send')}</button></form>
</aside>`;
}

// Minimal public layout (login, apply, shared pages, agent sales pages)
function publicLayout(ctx, { title, body, bare = false }) {
  return `${head(ctx, title)}<body>${bare ? '' : previewBar(ctx)}${body}<script nonce="${ctx.nonce}" src="/partners/static/js/app.js?v=1" defer></script></body></html>`;
}

function pageHeader({ crumbs = '', eyebrow = '', title, lede = '', actions = '' }) {
  return `<div class="ph"><div>${crumbs ? `<div class="crumbs">${crumbs}</div>` : ''}${eyebrow ? `<p class="eyebrow">${h(eyebrow)}</p>` : ''}<h1>${h(title)}</h1>${lede ? `<p class="lede" style="margin:.4em 0 0">${h(lede)}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
}

// ---- Content renderers ----
function renderBlocks(blocks, extras = {}) {
  let out = ''; let inList = false;
  for (const raw of blocks || []) {
    const b = String(raw);
    if (b.startsWith('- ')) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${h(b.slice(2))}</li>`; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    if (b.startsWith('## ')) out += `<h2>${h(b.slice(3))}</h2>`;
    else if (b.startsWith('> ')) out += `<blockquote>${h(b.slice(2))}</blockquote>`;
    else if (/^\[\[[a-z-]+\]\]$/.test(b)) out += extras[b.slice(2, -2)] || '';
    else out += `<p>${h(b)}</p>`;
  }
  if (inList) out += '</ul>';
  return out;
}

// Original schematic route map (not to scale): positions are approximate relative placement.
const PTS = { arusha: [214, 214], tarangire: [222, 286], ngorongoro: [140, 236], serengeti: [86, 150], serengeti_north: [96, 66], serengeti_south: [80, 196], zanzibar: [370, 330] };
function routeMap(ctx, stays) {
  const t = T(ctx);
  const names = { arusha: t('ארושה', 'Arusha'), tarangire: t('טרנגירה', 'Tarangire'), ngorongoro: t('נגורונגורו', 'Ngorongoro'), serengeti: t('סרנגטי', 'Serengeti'), zanzibar: t('זנזיבר', 'Zanzibar') };
  const pts = stays.map((s) => {
    const key = s.area === 'serengeti' && s.zone === 'north' ? 'serengeti_north' : s.area === 'serengeti' && s.zone === 'south' ? 'serengeti_south' : s.area;
    return { ...s, p: PTS[key] || PTS[s.area] || [200, 200] };
  });
  const road = []; const air = [];
  for (let i = 1; i < pts.length; i++) (pts[i].area === 'zanzibar' ? air : road).push([pts[i - 1].p, pts[i].p]);
  const line = ([a, b], dash) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${dash ? '#b8914f' : '#173726'}" stroke-width="2" ${dash ? 'stroke-dasharray="5 5"' : ''} stroke-linecap="round"/>`;
  return `<figure class="map" style="margin:0"><svg viewBox="0 0 440 380" role="img" aria-label="${h(t('מפת מסלול סכמטית', 'Schematic route map'))}">
  <path d="M30 30 L300 20 L330 120 L310 300 L250 360 L40 350 Z" fill="#e6dac0" stroke="#d6c9ad"/>
  <path d="M330 60 Q420 160 400 360" fill="none" stroke="#c9d8d6" stroke-width="22" opacity=".7"/>
  <text x="372" y="120" fill="#5c7f7a">${h(t('האוקיינוס ההודי', 'Indian Ocean'))}</text>
  <path d="M58 46 L150 40 L160 170 L70 190 Z" fill="#d9cfa9" opacity=".55"/>
  <circle cx="232" cy="176" r="10" fill="#cbbf9f"/><text x="246" y="172">Kilimanjaro</text>
  ${road.map((s) => line(s)).join('')}${air.map((s) => line(s, true)).join('')}
  ${pts.map((s, i) => `<g><circle cx="${s.p[0]}" cy="${s.p[1]}" r="7" fill="#173726" stroke="#f7f2e8" stroke-width="2"/><text x="${s.p[0] + 11}" y="${s.p[1] + 4}" font-weight="500">${i + 1}. ${h(names[s.area] || s.area)}${s.nights ? ` · ${s.nights}${t(' ל׳', 'n')}` : ''}</text></g>`).join('')}
</svg><figcaption class="xs faint" style="padding:8px 14px">${h(t('מפה סכמטית, לא בקנה מידה. קו מקווקו = טיסה קלה.', 'Schematic, not to scale. Dashed line = light aircraft.'))}</figcaption></figure>`;
}

function seasonChart(ctx, zones, highlight = []) {
  const t = T(ctx);
  const zn = { south: t('דרום', 'South'), central: t('מרכז', 'Central'), west_central: t('מערב', 'West'), north: t('צפון', 'North') };
  const strength = { south: 70, central: 48, west_central: 56, north: 82 };
  return `<div><div class="months">${Array.from({ length: 12 }, (_, i) => {
    const z = zones?.[String(i + 1)];
    return `<div class="m"><span class="z">${h(zn[z] || '')}</span><div class="bar${highlight.includes(i + 1) ? ' on' : ''}" style="height:${strength[z] || 30}px"></div><span>${h(i18n.monthName(ctx.lang, i + 1))}</span></div>`;
  }).join('')}</div><div class="legend"><span><i style="background:var(--gold)"></i>${h(t('חודשים מומלצים לחבילה', 'Recommended months for this journey'))}</span><span>${h(t('תווית: אזור העדרים בסרנגטי (דפוס כללי, לא הבטחה)', 'Label: Serengeti herd area (general pattern, not a guarantee)'))}</span></div></div>`;
}

module.exports = { icon, T, badge, notice, empty, csrfField, art, layout, publicLayout, pageHeader, renderBlocks, routeMap, seasonChart, head };
