'use strict';
// Quote service: runs the pricing engine, stores the result with the rate-card version, source and
// validity it was priced from, and returns only agent-safe fields (sell + commission). Internal
// cost/margin are stored for admins and never leave this module for non-admins.
const db = require('../db');
const pricing = require('../pricing');
const { token } = require('../security');
const { scope } = require('../scope');

function newRef(prefix) {
  const d = new Date();
  return `${prefix}-${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}-${token(4).replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase()}`;
}

function enrich(row, ctx) {
  if (!row) return null;
  const out = { ...row, sellObj: db.json(row.sell), blockersArr: db.json(row.blockers, []), paramsObj: db.json(row.params, {}) };
  const p = db.get('SELECT slug, code, data FROM products WHERE id=?', row.product_id);
  out.product = p ? { ...db.json(p.data), slug: p.slug, code: p.code } : null;
  if (!ctx || ctx.user?.role !== 'admin') delete out.internal; // agents never receive cost/margin
  else out.internalObj = db.json(row.internal);
  return out;
}

function create(ctx, input) {
  const params = {
    productId: Number(input.productId), tier: input.tier, departure: input.departure,
    rooms: (input.rooms || []).slice(0, 6).map((r) => ({ adults: Math.max(0, Math.min(4, Number(r.adults) || 0)), childAges: (r.childAges || []).slice(0, 4).map((a) => Math.max(0, Math.min(17, Number(a) || 0))), single: !!r.single })),
    addons: (input.addons || []).slice(0, 5), currency: input.currency || 'USD', agencyId: ctx.user.agency_id,
  };
  const r = pricing.quote(params, { allowSample: true });
  let clientId = null;
  if (input.clientId) { // the client must belong to the caller's scope (IDOR protection)
    const s = scope(ctx, { ownerCol: 'owner_user_id' });
    const c = db.get(`SELECT id FROM clients WHERE id=? AND ${s.sql}`, Number(input.clientId), ...s.args);
    clientId = c ? c.id : null;
  }
  const ref = newRef('Q');
  const info = db.run(`INSERT INTO quotes (ref, agency_id, user_id, client_id, product_id, params, sell, internal, pricing_state, blockers,
      rate_card_id, rate_card_version, rate_valid_to, status, currency, lang, valid_until) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ref, ctx.user.agency_id ?? 0, ctx.user.id, clientId, params.productId, JSON.stringify({ ...params, stays: r.stays, returnDate: r.returnDate, pax: r.pax, card: r.card }),
    r.sell ? JSON.stringify(r.sell) : null, r.internal ? JSON.stringify(r.internal) : null, r.state, JSON.stringify(r.blockers || []),
    r.card?.id ?? null, r.card?.version ?? null, r.card?.valid_to ?? null, r.state === 'final' ? 'ready' : 'draft', params.currency, input.lang === 'en' ? 'en' : 'he', r.validUntil || null);
  db.audit(ctx, 'quote.create', 'quote', ref, { state: r.state });
  return enrich(db.get('SELECT * FROM quotes WHERE id=?', info.lastInsertRowid), ctx);
}

function get(ctx, ref) {
  const s = scope(ctx);
  const row = db.get(`SELECT * FROM quotes WHERE ref=? AND ${s.sql}`, String(ref), ...s.args);
  if (row && row.valid_until && row.valid_until < new Date().toISOString().slice(0, 10) && ['ready', 'shared', 'draft'].includes(row.status) && row.pricing_state === 'final') {
    db.run("UPDATE quotes SET status='expired' WHERE id=?", row.id); row.status = 'expired';
  }
  return enrich(row, ctx);
}
function list(ctx, { limit = 100, clientId } = {}) {
  const s = scope(ctx);
  const rows = db.all(`SELECT * FROM quotes WHERE ${s.sql} ${clientId ? 'AND client_id = ?' : ''} ORDER BY id DESC LIMIT ?`, ...s.args, ...(clientId ? [clientId] : []), limit);
  return rows.map((r) => enrich(r, ctx));
}
module.exports = { create, get, list, enrich, newRef };
