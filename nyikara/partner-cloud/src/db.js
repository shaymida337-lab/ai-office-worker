'use strict';
// Data layer. SQLite (node:sqlite) for dev/private preview; the production target is
// PostgreSQL with Row Level Security — see db/schema.postgres.sql, which mirrors this schema.
// Tenant isolation is enforced here in code: every agency-owned read goes through scoped()
// helpers that require an agency_id taken from the authenticated session, never from input.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS agencies (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT, license_no TEXT, website TEXT,
  brand_color TEXT DEFAULT '#173726',
  logo_data TEXT,                       -- data: URL (validated PNG/JPEG/WebP, max 200 KB)
  branding_mode TEXT NOT NULL DEFAULT 'co_branded' CHECK (branding_mode IN ('co_branded','white_label')),
  white_label_approved INTEGER NOT NULL DEFAULT 0, -- only admin can approve white label (per agreement)
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  agency_id INTEGER REFERENCES agencies(id),
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  phone TEXT, whatsapp TEXT, title TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin','agency_owner','agent')),
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended','rejected')),
  locale TEXT NOT NULL DEFAULT 'he',
  page_slug TEXT UNIQUE,
  page_intro TEXT,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,                 -- sha256 of the cookie token (raw token never stored)
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  ip TEXT, ua TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  user_id INTEGER, agency_id INTEGER,
  action TEXT NOT NULL, entity TEXT, entity_id TEXT, meta TEXT, ip TEXT
);

-- ---------- Catalogue ----------
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE,
  data TEXT NOT NULL,                  -- JSON: titles, plan, segments, incl, faq, etc. (from catalog)
  commercial_status TEXT NOT NULL DEFAULT 'awaiting_rates'
    CHECK (commercial_status IN ('draft','awaiting_rates','enquiries_only','bookable','retired')),
  flagship INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  source TEXT, verified_at TEXT
);

CREATE TABLE IF NOT EXISTS lodges (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  area TEXT, room TEXT, operator TEXT, meal_basis TEXT, closed_months TEXT, levels TEXT,
  rack_note TEXT, rack_source TEXT, verified_at TEXT,
  partnership TEXT NOT NULL DEFAULT 'none' -- 'none' until a signed agreement exists
);

CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL, kind TEXT, contact TEXT,
  agreement_status TEXT NOT NULL DEFAULT 'none' CHECK (agreement_status IN ('none','requested','negotiating','signed','expired')),
  agreement_ref TEXT, notes TEXT, updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Pricing (INTERNAL — never exposed to agents) ----------
CREATE TABLE IF NOT EXISTS rate_cards (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL, version TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  source TEXT NOT NULL,                -- e.g. "Lemala 2027 contract rate sheet, received by email"
  received_at TEXT, valid_from TEXT NOT NULL, valid_to TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sample','approved','superseded')),
  approved_by INTEGER, approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS rate_items (
  id INTEGER PRIMARY KEY,
  rate_card_id INTEGER NOT NULL REFERENCES rate_cards(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                  -- lodge_ppn | single_supp_pct | child_pct | vehicle_day | park_fee_ppd | flight_pp | fixed_pp | addon_pp
  key TEXT NOT NULL,                   -- lodge slug, area, route or addon code
  months TEXT NOT NULL DEFAULT '1-12', -- inclusive month ranges e.g. "6-10" or "1-3,12"
  amount REAL NOT NULL,
  note TEXT
);
CREATE TABLE IF NOT EXISTS pricing_policy (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  markup_pct REAL NOT NULL DEFAULT 0,
  min_margin_pct REAL NOT NULL DEFAULT 0,
  fx_buffer_pct REAL NOT NULL DEFAULT 0,
  reserve_pct REAL NOT NULL DEFAULT 0,
  tax_pct REAL NOT NULL DEFAULT 0,
  approved INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS fx_rates (
  currency TEXT PRIMARY KEY, per_usd REAL, source TEXT, as_of TEXT
);

-- ---------- Commissions ----------
CREATE TABLE IF NOT EXISTS commission_models (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  rate_pct REAL NOT NULL,
  agency_id INTEGER REFERENCES agencies(id),   -- null = default for all
  product_code TEXT,                            -- null = all products
  market TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','retired')),
  agreement_ref TEXT, approved_by INTEGER, approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS commissions (
  id INTEGER PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agencies(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  booking_id INTEGER REFERENCES booking_requests(id),
  model_id INTEGER REFERENCES commission_models(id),
  amount REAL NOT NULL, currency TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'expected' CHECK (status IN ('expected','pending','approved','paid','void')),
  paid_at TEXT, ref TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- CRM (agency-owned) ----------
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agencies(id),
  owner_user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL, email TEXT, phone TEXT, locale TEXT DEFAULT 'he',
  party TEXT, travel_month TEXT, budget_note TEXT,
  stage TEXT NOT NULL DEFAULT 'new',
  source TEXT, consent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS client_notes (
  id INTEGER PRIMARY KEY,
  agency_id INTEGER NOT NULL, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY,
  agency_id INTEGER NOT NULL, client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL, title TEXT NOT NULL, due_at TEXT, done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Quotes & sharing ----------
CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  agency_id INTEGER NOT NULL REFERENCES agencies(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  client_id INTEGER REFERENCES clients(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  params TEXT NOT NULL,                -- JSON input
  sell TEXT,                           -- JSON: what agents/clients may see (sell price, commission)
  internal TEXT,                       -- JSON: cost, margin — admin only
  pricing_state TEXT NOT NULL,         -- 'final' | 'blocked' | 'sample'
  blockers TEXT,                       -- JSON list of missing/invalid components
  rate_card_id INTEGER, rate_card_version TEXT, rate_valid_to TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready','shared','accepted','expired','withdrawn')),
  currency TEXT NOT NULL, lang TEXT NOT NULL,
  valid_until TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS share_links (
  id INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  agency_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,                  -- 'bundle'
  payload TEXT NOT NULL,               -- JSON: product, items, quote id, client name, lang, currency
  expires_at TEXT NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  track_opens INTEGER NOT NULL DEFAULT 1,
  opens INTEGER NOT NULL DEFAULT 0, last_open_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY,
  agency_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
  source TEXT NOT NULL, name TEXT NOT NULL, email TEXT, phone TEXT, message TEXT,
  product_slug TEXT, consent INTEGER NOT NULL DEFAULT 0, client_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Bookings ----------
CREATE TABLE IF NOT EXISTS booking_requests (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  agency_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
  client_id INTEGER, quote_id INTEGER, product_id INTEGER,
  travel_from TEXT, travel_to TEXT, party TEXT, notes TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS booking_events (
  id INTEGER PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES booking_requests(id) ON DELETE CASCADE,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  user_id INTEGER, status TEXT, note TEXT, internal INTEGER NOT NULL DEFAULT 0
);

-- ---------- Academy & certification ----------
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,                 -- JSON {he,en}
  summary TEXT, product_code TEXT,
  pass_mark INTEGER NOT NULL DEFAULT 80,
  cert_name TEXT,                      -- JSON {he,en}
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','retired')),
  content_version INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL, slug TEXT NOT NULL,
  title TEXT NOT NULL,                 -- JSON {he,en}
  body TEXT NOT NULL,                  -- JSON {he:[blocks],en:[blocks]}
  takeaways TEXT, quiz TEXT,           -- JSON
  sources TEXT,                        -- JSON list of {label,url}
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','awaiting_content','draft')),
  is_exam INTEGER NOT NULL DEFAULT 0,
  UNIQUE(course_id, slug)
);
CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL, lesson_id INTEGER NOT NULL,
  completed_at TEXT, quiz_score INTEGER, attempts INTEGER NOT NULL DEFAULT 0,
  content_version INTEGER,
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER PRIMARY KEY,
  number TEXT NOT NULL UNIQUE, verify_token TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL, course_id INTEGER NOT NULL,
  score INTEGER NOT NULL, content_version INTEGER NOT NULL,
  issued_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','refresh_required','revoked'))
);
CREATE TABLE IF NOT EXISTS sim_sessions (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, persona TEXT NOT NULL,
  transcript TEXT NOT NULL, result TEXT, mode TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Knowledge ----------
CREATE TABLE IF NOT EXISTS knowledge (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL,
  q_he TEXT, q_en TEXT, a_he TEXT, a_en TEXT,
  source_label TEXT, source_url TEXT,
  verified_at TEXT, valid_until TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('approved','pending','retired')),
  access TEXT NOT NULL DEFAULT 'agent' CHECK (access IN ('public','agent','internal')),
  tags TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS clarifications (
  id INTEGER PRIMARY KEY, agency_id INTEGER, user_id INTEGER NOT NULL,
  question TEXT NOT NULL, context TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','closed')),
  answer TEXT, knowledge_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), answered_at TEXT
);

-- ---------- Media rights ----------
CREATE TABLE IF NOT EXISTS media_assets (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL, media_type TEXT NOT NULL,
  url TEXT NOT NULL, thumb_url TEXT,
  destination TEXT, product_code TEXT, lodge_slug TEXT, audience TEXT, lang TEXT,
  owner TEXT NOT NULL, license TEXT NOT NULL,
  license_expires TEXT,
  may_edit INTEGER NOT NULL DEFAULT 0, may_distribute INTEGER NOT NULL DEFAULT 0, may_brand INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('approved','pending','expired','withdrawn')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Communications & ops ----------
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, user_id INTEGER, agency_id INTEGER,
  title TEXT NOT NULL, body TEXT, link TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notification_reads (user_id INTEGER NOT NULL, notification_id INTEGER NOT NULL, PRIMARY KEY(user_id, notification_id));
CREATE TABLE IF NOT EXISTS support_tickets (
  id INTEGER PRIMARY KEY, agency_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
  subject TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
  reply TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT (datetime('now')),
  user_id INTEGER, agency_id INTEGER, provider TEXT, model TEXT, feature TEXT,
  input_tokens INTEGER DEFAULT 0, output_tokens INTEGER DEFAULT 0, cost_usd REAL DEFAULT 0,
  blocked_reason TEXT
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, thread TEXT NOT NULL,
  role TEXT NOT NULL, content TEXT NOT NULL, meta TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);

CREATE INDEX IF NOT EXISTS ix_clients_agency ON clients(agency_id, owner_user_id);
CREATE INDEX IF NOT EXISTS ix_quotes_agency ON quotes(agency_id, user_id);
CREATE INDEX IF NOT EXISTS ix_bookings_agency ON booking_requests(agency_id, user_id);
CREATE INDEX IF NOT EXISTS ix_leads_agency ON leads(agency_id, user_id);
CREATE INDEX IF NOT EXISTS ix_audit_at ON audit_log(at);
`;

let db;
function open(file) {
  if (db) return db;
  const p = file || process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'partner-cloud.db');
  if (p !== ':memory:') fs.mkdirSync(path.dirname(p), { recursive: true });
  db = new DatabaseSync(p);
  db.exec(SCHEMA);
  return db;
}
function close() { if (db) { db.close(); db = undefined; } }

// Small query helpers — always parameterised (no string-built SQL with user input).
const all = (sql, ...a) => open().prepare(sql).all(...a);
const get = (sql, ...a) => open().prepare(sql).get(...a);
const run = (sql, ...a) => open().prepare(sql).run(...a);
function tx(fn) {
  const d = open();
  d.exec('BEGIN');
  try { const r = fn(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; }
}
const json = (s, d = null) => { if (s == null || s === '') return d; try { return JSON.parse(s); } catch { return d; } };

function audit(ctx, action, entity, entityId, meta) {
  run('INSERT INTO audit_log (user_id, agency_id, action, entity, entity_id, meta, ip) VALUES (?,?,?,?,?,?,?)',
    ctx?.user?.id ?? null, ctx?.user?.agency_id ?? null, action, entity ?? null,
    entityId == null ? null : String(entityId), meta ? JSON.stringify(meta) : null, ctx?.ip ?? null);
}

module.exports = { open, close, all, get, run, tx, json, audit };
