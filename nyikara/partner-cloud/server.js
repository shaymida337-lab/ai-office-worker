'use strict';
// NYIKARA Partner Cloud — HTTP server (no framework).
// Serves: the preserved public site snapshot at "/", the Partner Cloud at "/partners/".
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Minimal .env loader (no dependency). Real secrets live only on the server.
(function loadEnv() {
  const f = path.join(__dirname, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
  }
})();

const db = require('./src/db');
const sec = require('./src/security');
const i18n = require('./src/i18n');
const provider = require('./src/ai/provider');
const ui = require('./src/views/ui');

const PORT = Number(process.env.PORT || 8787);
const PROD = process.env.NODE_ENV === 'production';
const SITE_DIR = process.env.SITE_DIR || path.join(__dirname, '..', 'public-site-snapshot');
const STATIC_DIR = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.woff2': 'font/woff2' };

if (PROD && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) {
  console.error('SESSION_SECRET (32+ chars) is required in production.'); process.exit(1);
}

// ---------- Router ----------
const routes = [];
// auth: 'public' | 'user' (active agent/owner/admin) | 'owner' (agency_owner/admin) | 'admin'
function route(method, pattern, handler, auth = 'user') {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:([a-z_]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, re, keys, handler, auth });
}
const app = { route, get: (p, f, a) => route('GET', p, f, a), post: (p, f, a) => route('POST', p, f, a) };
require('./src/routes/public')(app);
require('./src/routes/agent')(app);
require('./src/routes/admin')(app);

// ---------- Helpers ----------
function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function readBody(req, limit = 1_200_000) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const type = String(req.headers['content-type'] || '');
      if (type.includes('application/json')) { try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); } return; }
      const out = {};
      for (const [k, v] of new URLSearchParams(raw)) {
        if (k.endsWith('[]')) (out[k.slice(0, -2)] ||= []).push(v); else out[k] = v;
      }
      resolve(out);
    });
    req.on('error', reject);
  });
}
function send(res, status, body, type = 'text/html; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extra });
  res.end(body);
}
function serveFile(res, root, rel, cacheable) {
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root + path.sep) && file !== root) return false; // path traversal guard
  let st; try { st = fs.statSync(file); } catch { return false; }
  if (st.isDirectory()) return serveFile(res, root, path.join(rel, 'index.html'), cacheable);
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': cacheable ? 'public, max-age=3600' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(file).pipe(res);
  return true;
}
function sameOrigin(req) {
  const origin = req.headers.origin || req.headers.referer;
  if (!origin) return !PROD; // non-browser clients in dev; browsers always send Origin on POST
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

function errorPage(ctx, status, he, en) {
  const t = (a, b) => i18n.t(ctx.lang, a, b);
  const body = `<div class="auth" style="grid-template-columns:1fr"><div class="pane" style="margin:auto;max-width:520px;text-align:center">
    <p class="eyebrow">${status}</p><h1>${sec.h(t(he, en))}</h1>
    <p><a class="btn" href="${ctx.user ? '/partners/app' : '/partners/'}">${sec.h(t('חזרה', 'Go back'))}</a></p></div></div>`;
  return ui.publicLayout(ctx, { title: String(status), body });
}

// ---------- Request handling ----------
async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  req.ip = (req.socket.remoteAddress || '').replace('::ffff:', '');

  // Static assets
  if (p.startsWith('/partners/static/')) { if (serveFile(res, STATIC_DIR, p.slice('/partners/static/'.length), true)) return; return send(res, 404, 'Not found', 'text/plain'); }
  if (!p.startsWith('/partners')) {
    // Preserved public website (unchanged snapshot). Its own security headers come from vercel.json in production.
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (p === '/healthz') return send(res, 200, 'ok', 'text/plain');
    if (serveFile(res, SITE_DIR, decodeURIComponent(p).replace(/^\/+/, '') || 'index.html', p.startsWith('/assets/'))) return;
    if (serveFile(res, SITE_DIR, decodeURIComponent(p).replace(/^\/+/, '') + '.html', false)) return;
    res.statusCode = 404; return serveFile(res, SITE_DIR, '404.html', false) || send(res, 404, 'Not found', 'text/plain');
  }

  const nonce = crypto.randomBytes(16).toString('base64');
  sec.securityHeaders(res, nonce);
  const cookies = parseCookies(req);
  const user = sec.loadSession(cookies.pc_sid);
  const qLang = url.searchParams.get('lang');
  let lang = i18n.LANGS[qLang] ? qLang : i18n.LANGS[cookies.pc_lang] ? cookies.pc_lang : user?.locale || (/^he|^iw/i.test(String(req.headers['accept-language'] || 'he')) ? 'he' : 'en');
  if (!i18n.LANGS[lang]) lang = 'he';
  const setCookies = [];
  if (qLang && i18n.LANGS[qLang]) setCookies.push(`pc_lang=${qLang}; Path=/partners; SameSite=Lax; Max-Age=31536000${PROD ? '; Secure' : ''}`);

  const ctx = {
    req, res, url, lang, user, nonce, ip: req.ip, csrf: user?.csrf, query: Object.fromEntries(url.searchParams), body: {}, rawCookie: cookies.pc_sid, secure: PROD,
    aiMode: provider.config().live ? 'live' : 'knowledge', setCookies,
    unread: user ? db.get(`SELECT COUNT(*) n FROM notifications n WHERE (n.user_id = ? OR (n.user_id IS NULL AND (n.agency_id IS NULL OR n.agency_id = ?)))
        AND NOT EXISTS (SELECT 1 FROM notification_reads r WHERE r.user_id = ? AND r.notification_id = n.id)`, user.id, user.agency_id ?? -1, user.id).n : 0,
  };
  ctx.t = (he, en) => i18n.t(ctx.lang, he, en);
  ctx.html = (status, html) => send(res, status, html, 'text/html; charset=utf-8', setCookies.length ? { 'Set-Cookie': setCookies } : {});
  ctx.json = (status, obj) => send(res, status, JSON.stringify(obj), 'application/json; charset=utf-8', setCookies.length ? { 'Set-Cookie': setCookies } : {});
  ctx.redirect = (to, extraCookies = []) => {
    const safe = typeof to === 'string' && to.startsWith('/') && !to.startsWith('//') ? to : '/partners/';
    res.writeHead(303, { Location: safe, 'Cache-Control': 'no-store', 'Set-Cookie': [...setCookies, ...extraCookies] }); res.end();
  };
  ctx.page = (opts) => ctx.html(opts.status || 200, ui.layout(ctx, opts));
  ctx.error = (status, he, en) => ctx.html(status, errorPage(ctx, status, he, en));

  const r = routes.find((x) => x.method === (req.method === 'HEAD' ? 'GET' : req.method) && x.re.test(p));
  if (!r) return ctx.error(404, 'הדף לא נמצא', 'Page not found');
  const m = r.re.exec(p);
  ctx.params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));

  // Global rate limit per IP (generous) + tighter limits on sensitive routes in handlers.
  const rl = sec.rateLimit(`ip:${req.ip}`, 600, 60);
  if (!rl.ok) { res.setHeader('Retry-After', rl.retryAfter); return ctx.error(429, 'יותר מדי בקשות. נסו שוב בעוד רגע.', 'Too many requests. Please try again shortly.'); }

  if (r.auth !== 'public') {
    if (!user) return p.startsWith('/partners/api/') ? ctx.json(401, { error: 'auth' }) : ctx.redirect(`/partners/login?next=${encodeURIComponent(p + url.search)}`);
    if (r.auth === 'admin' && user.role !== 'admin') return ctx.error(403, 'אין הרשאה לדף זה', 'You do not have access to this page');
    if (r.auth === 'owner' && !['admin', 'agency_owner'].includes(user.role)) return ctx.error(403, 'זמין לבעלי סוכנות בלבד', 'Available to agency owners only');
  }
  if (req.method === 'POST') {
    try { ctx.body = await readBody(req); } catch (e) { return ctx.error(e.status || 400, 'הבקשה גדולה מדי', 'Request too large'); }
    if (!sameOrigin(req)) return ctx.error(403, 'בקשה חסומה (מקור לא תקין)', 'Request blocked (invalid origin)');
    if (user) {
      const tok = ctx.body._csrf || req.headers['x-csrf-token'];
      const ok = tok && tok.length === user.csrf.length && crypto.timingSafeEqual(Buffer.from(String(tok)), Buffer.from(user.csrf));
      if (!ok && r.auth !== 'public') return p.startsWith('/partners/api/') ? ctx.json(403, { error: 'csrf' }) : ctx.error(403, 'פג תוקף הטופס. רעננו ונסו שוב.', 'The form expired. Refresh and try again.');
    }
  }
  try {
    await r.handler(ctx);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) ctx.error(500, 'אירעה שגיאה. הצוות קיבל התראה.', 'Something went wrong. The team has been notified.');
  }
}

function start(port = PORT) {
  db.open();
  if (process.env.SEED_ON_START !== 'false') require('./src/seed').run();
  const server = http.createServer((req, res) => { handle(req, res).catch((e) => { console.error(e); if (!res.headersSent) send(res, 500, 'Error', 'text/plain'); }); });
  server.headersTimeout = 20_000; server.requestTimeout = 60_000;
  return new Promise((resolve) => server.listen(port, () => { console.log(`NYIKARA Partner Cloud on http://localhost:${port}/partners/`); resolve(server); }));
}
module.exports = { start, handle };
if (require.main === module) start();
