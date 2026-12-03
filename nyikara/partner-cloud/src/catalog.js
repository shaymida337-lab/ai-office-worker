'use strict';
// Read helpers over the imported NYIKARA catalogue.
const db = require('./db');
const i18n = require('./i18n');
const { slugify, resolveStays } = require('./pricing');

const TIERS = { smart: ['סמארט', 'Smart'], signature: ['סיגנצ׳ר', 'Signature'], luxury: ['קלאסיק', 'Classic'], ultra: ['אולטרה', 'Ultra'] };
const AREAS = { arusha: ['ארושה', 'Arusha'], tarangire: ['טרנגירה', 'Tarangire'], ngorongoro: ['נגורונגורו', 'Ngorongoro'], serengeti: ['סרנגטי', 'Serengeti'], zanzibar: ['זנזיבר', 'Zanzibar'] };
const AUD = { couples: ['זוגות', 'Couples'], families: ['משפחות', 'Families'], private: ['פרטי', 'Private'], photographers: ['צלמים', 'Photographers'], groups: ['קבוצות', 'Groups'], honeymoon: ['ירח דבש', 'Honeymoon'] };
const tierLabel = (lang, t) => (TIERS[t] ? i18n.t(lang, TIERS[t][0], TIERS[t][1]) : t);
const areaLabel = (lang, a) => (AREAS[a] ? i18n.t(lang, AREAS[a][0], AREAS[a][1]) : a);
const audLabel = (lang, a) => (AUD[a] ? i18n.t(lang, AUD[a][0], AUD[a][1]) : a);

const meta = () => db.json(db.get("SELECT value FROM meta WHERE key='catalog_meta'")?.value, { zones: {}, lodges: {} });
function row2p(r) { return r && { ...db.json(r.data), id: r.id, code: r.code, slug: r.slug, status: r.commercial_status, flagship: !!r.flagship, version: r.version, verified_at: r.verified_at, source: r.source }; }
const products = (includeRetired = false) => db.all(`SELECT * FROM products ${includeRetired ? '' : "WHERE commercial_status != 'retired'"} ORDER BY flagship DESC, code`).map(row2p);
const product = (slug) => row2p(db.get('SELECT * FROM products WHERE slug=?', String(slug)));
const productById = (id) => row2p(db.get('SELECT * FROM products WHERE id=?', Number(id)));
const lodgeByName = (name) => (name ? db.get('SELECT * FROM lodges WHERE slug=?', slugify(name)) : null);

// Stays for display: from a priced quote, or resolved for the first recommended month.
function displayStays(p, tier = 'signature', month) {
  const m = month || p.best?.[0] || 7;
  const y = new Date().getUTCFullYear() + 1;
  const dep = `${y}-${String(m).padStart(2, '0')}-10`;
  const t = p.tiers.includes(tier) ? tier : p.tiers[0];
  return resolveStays(p, t, dep, meta()).stays.map((s) => ({ area: s.area, zone: s.zone, lodge: s.lodge, nights: s.nights.length }));
}
// Lodge options per area for a tier (Serengeti varies by season zone).
function lodgesFor(p, tier) {
  const L = meta().lodges?.[tier] || {};
  return (p.segments || []).map((s) => {
    const v = L[s.area];
    const names = v && typeof v === 'object' ? [...new Set(Object.values(v))] : v ? [v] : [];
    return { area: s.area, nights: s.nights, lodges: names.map((n) => lodgeByName(n) || { name: n }) };
  });
}
module.exports = { TIERS, tierLabel, areaLabel, audLabel, meta, products, product, productById, lodgeByName, displayStays, lodgesFor };
