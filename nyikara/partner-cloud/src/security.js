'use strict';
const crypto = require('node:crypto');
const db = require('./db');

const SESSION_DAYS = 7;
const SECRET = () => {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is required in production');
  return s || 'dev-only-secret-do-not-use-in-production';
};

// ---- Passwords (scrypt, per-user salt) ----
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
function verifyPassword(pw, stored) {
  try {
    const [alg, s, k] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const key = crypto.scryptSync(pw, Buffer.from(s, 'base64'), 64, { N: 16384, r: 8, p: 1 });
    const want = Buffer.from(k, 'base64');
    return want.length === key.length && crypto.timingSafeEqual(want, key);
  } catch { return false; }
}
function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 12) return 'password_short';
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return 'password_weak';
  return null;
}

const token = (n = 32) => crypto.randomBytes(n).toString('base64url');
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const hmac = (s) => crypto.createHmac('sha256', SECRET()).update(String(s)).digest('base64url');

// ---- Sessions ----
function createSession(userId, req) {
  const raw = token(32);
  const csrf = token(24);
  const exp = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  db.run('INSERT INTO sessions (id, user_id, csrf, expires_at, ip, ua) VALUES (?,?,?,?,?,?)',
    sha256(raw), userId, csrf, exp, req.ip, String(req.headers['user-agent'] || '').slice(0, 200));
  return raw;
}
function loadSession(raw) {
  if (!raw || raw.length > 100) return null;
  const s = db.get(`SELECT s.id sid, s.csrf, s.expires_at, u.*, a.name agency_name, a.status agency_status,
      a.brand_color, a.logo_data, a.branding_mode, a.white_label_approved
    FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN agencies a ON a.id = u.agency_id
    WHERE s.id = ?`, sha256(raw));
  if (!s) return null;
  if (s.expires_at < new Date().toISOString() || s.status !== 'active') { db.run('DELETE FROM sessions WHERE id=?', s.sid); return null; }
  if (s.role !== 'admin' && s.agency_status !== 'active') return null;
  delete s.password_hash;
  return s;
}
function destroySession(raw) { if (raw) db.run('DELETE FROM sessions WHERE id=?', sha256(raw)); }

function sessionCookie(raw, secure) {
  return `pc_sid=${raw}; Path=/partners; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`;
}
const clearCookie = (secure) => `pc_sid=; Path=/partners; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;

// ---- Rate limiting (fixed window, persisted so it survives restarts) ----
function rateLimit(key, limit, windowSec) {
  const now = Date.now();
  const row = db.get('SELECT count, reset_at FROM rate_limits WHERE key=?', key);
  if (!row || row.reset_at < now) {
    db.run('INSERT OR REPLACE INTO rate_limits (key, count, reset_at) VALUES (?,?,?)', key, 1, now + windowSec * 1000);
    return { ok: true, remaining: limit - 1 };
  }
  if (row.count >= limit) return { ok: false, retryAfter: Math.ceil((row.reset_at - now) / 1000) };
  db.run('UPDATE rate_limits SET count = count + 1 WHERE key=?', key);
  return { ok: true, remaining: limit - row.count - 1 };
}

// ---- Output escaping ----
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
const h = (v) => (v == null ? '' : String(v).replace(/[&<>"'`]/g, (c) => ESC[c]));

// ---- Input validation ----
const clean = (v, max = 500) => (v == null ? '' : String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max));
const isEmail = (v) => /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i.test(String(v || ''));
const isPhone = (v) => /^\+?[0-9 ()-]{7,20}$/.test(String(v || ''));
const int = (v, min, max, d = min) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
function safeColor(v, d = '#173726') { return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? v : d; }
function safeHttpUrl(v) {
  try { const u = new URL(String(v)); return ['http:', 'https:'].includes(u.protocol) ? u.toString() : ''; } catch { return ''; }
}
function safeImageDataUrl(v) {
  const m = /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
  if (!m) return null;
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > 200 * 1024) return null;
  const sig = buf.subarray(0, 12).toString('hex');
  const okSig = (m[2] === 'png' && sig.startsWith('89504e47')) || (m[2] === 'jpeg' && sig.startsWith('ffd8ff')) || (m[2] === 'webp' && sig.slice(16, 24) === '57454250');
  return okSig ? `data:${m[1]};base64,${m[3]}` : null;
}

// ---- Headers ----
function securityHeaders(res, nonce) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", "img-src 'self' data:", `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
    "connect-src 'self'", "form-action 'self' https://wa.me mailto:", "frame-ancestors 'self'", "base-uri 'none'", "object-src 'none'",
  ].join('; '));
  if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

module.exports = {
  hashPassword, verifyPassword, passwordProblem, token, sha256, hmac,
  createSession, loadSession, destroySession, sessionCookie, clearCookie,
  rateLimit, h, clean, isEmail, isPhone, int, isDate, oneOf, safeColor, safeHttpUrl, safeImageDataUrl, securityHeaders,
};
