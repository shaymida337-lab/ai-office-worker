'use strict';
// NYIKARA pricing engine.
// Rules (from the brief and the public site's own policy):
//  * Prices are computed ONLY from rate items on an admin-approved rate card valid for the travel dates,
//    plus an admin-approved pricing policy. The AI never computes prices; it calls this engine.
//  * Any missing / expired / closed component => the quote is BLOCKED (not "estimated"), with a list of blockers.
//  * A card with status 'sample' yields a SAMPLE quote: training only, watermarked, cannot be shared or booked.
//  * Agents receive `sell` (gross sell price + their approved commission). Cost and margin stay in `internal`.
const db = require('./db');

const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function inMonths(spec, m) {
  return String(spec || '1-12').split(',').some((part) => {
    const [a, b] = part.split('-').map((x) => Number.parseInt(x, 10));
    if (!b) return m === a;
    return a <= b ? m >= a && m <= b : m >= a || m <= b; // wrap e.g. 12-2
  });
}
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const monthOf = (iso) => Number(iso.slice(5, 7));
const round2 = (n) => Math.round(n * 100) / 100;

function loadCatalogMeta() {
  return db.json(db.get("SELECT value FROM meta WHERE key='catalog_meta'")?.value, { zones: {}, lodges: {} });
}

// Resolve the itinerary into nights per lodge, with each night's month.
function resolveStays(product, tier, departure, meta) {
  const stays = [];
  let cursor = departure; // day 1 = arrival
  for (const seg of product.segments || []) {
    const startMonth = monthOf(cursor);
    let lodgeName = meta.lodges?.[tier]?.[seg.area];
    let zone = null;
    if (lodgeName && typeof lodgeName === 'object') {
      zone = seg.zone || meta.zones?.[String(startMonth)] || 'central';
      lodgeName = lodgeName[zone];
    }
    const nights = [];
    for (let i = 0; i < seg.nights; i++) nights.push(addDays(cursor, i));
    stays.push({ area: seg.area, zone, lodge: lodgeName || null, lodgeSlug: lodgeName ? slugify(lodgeName) : null, nights });
    cursor = addDays(cursor, seg.nights);
  }
  return { stays, returnDate: cursor };
}

function requiredFlights(product, stays) {
  const areas = stays.map((s) => s.area);
  const out = [];
  const si = areas.indexOf('serengeti');
  if (si >= 0 && stays[si].zone === 'north') out.push('manyara-kogatende');
  if (si >= 0 && areas[si + 1] === 'zanzibar') out.push('serengeti-zanzibar');
  else if (si >= 0 && si === areas.length - 1) out.push('serengeti-arusha');
  return out;
}

/**
 * @param {object} input {productId, tier, departure (YYYY-MM-DD), rooms:[{adults, childAges:[]}], addons:[], currency, agencyId}
 * @returns {{state, blockers, sell, internal, card, validUntil}}
 */
function quote(input, opts = {}) {
  const today = opts.today || new Date().toISOString().slice(0, 10);
  const blockers = [];
  const B = (code, he, en, extra) => blockers.push({ code, he, en, ...extra });

  const prow = db.get('SELECT * FROM products WHERE id=?', input.productId);
  if (!prow) return { state: 'blocked', blockers: [{ code: 'product', he: 'החבילה לא נמצאה', en: 'Product not found' }] };
  const product = db.json(prow.data, {});
  if (prow.commercial_status === 'retired' || prow.commercial_status === 'draft') B('product_status', 'החבילה אינה פתוחה למכירה', 'This product is not open for sale');
  if (!(product.tiers || []).includes(input.tier)) B('tier', 'רמת האירוח אינה זמינה בחבילה זו', 'This level is not offered for this journey');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.departure || '') || input.departure <= today) {
    return { state: 'blocked', blockers: [{ code: 'date', he: 'יש לבחור תאריך יציאה עתידי', en: 'Choose a future departure date' }] };
  }
  const rooms = (input.rooms || []).filter((r) => r.adults > 0);
  const adults = rooms.reduce((a, r) => a + r.adults, 0);
  const childAges = rooms.flatMap((r) => r.childAges || []);
  const pax = adults + childAges.length;
  if (!rooms.length || adults < 1) return { state: 'blocked', blockers: [{ code: 'pax', he: 'נדרש לפחות מבוגר אחד בכל חדר', en: 'Each room needs at least one adult' }] };
  if (pax > 12) B('pax_large', 'קבוצה מעל 12 נוסעים מתומחרת ידנית', 'Parties over 12 are priced manually');

  const meta = loadCatalogMeta();
  const { stays, returnDate } = resolveStays(product, input.tier, input.departure, meta);

  // Rate card: approved (or explicitly-requested sample) and covering every travel date.
  const cards = db.all("SELECT * FROM rate_cards WHERE status IN ('approved','sample') AND valid_from <= ? AND valid_to >= ? ORDER BY status='approved' DESC, id DESC",
    input.departure, returnDate);
  const card = cards.find((c) => c.status === 'approved') || (opts.allowSample ? cards.find((c) => c.status === 'sample') : null);
  if (!card) {
    B('no_rate_card', 'אין מחירון ספקים מאושר ובתוקף לתאריכים אלה', 'No approved supplier rate card is valid for these dates');
    return finish();
  }
  const items = db.all('SELECT * FROM rate_items WHERE rate_card_id=?', card.id);
  const find = (kind, key, month) => items.find((i) => i.kind === kind && i.key === key && inMonths(i.months, month))
    || items.find((i) => i.kind === kind && i.key === '*' && inMonths(i.months, month));
  const childRule = (target, age, month) => {
    const rs = items.filter((i) => i.kind === 'child_pct' && inMonths(i.months, month));
    const match = (k) => rs.find((r) => { const [t, range] = r.key.split(':'); const [a, b] = (range || '').split('-').map(Number); return t === k && age >= a && age <= b; });
    return match(target) || match('*');
  };

  const ZERO = { markup_pct: 0, min_margin_pct: 0, fx_buffer_pct: 0, reserve_pct: 0, tax_pct: 0, approved: 0 };
  let policy = db.get('SELECT * FROM pricing_policy WHERE id=1');
  if (card.status === 'sample') policy = { ...ZERO, ...(policy || {}) }; // training only — never shareable
  else if (!policy || !policy.approved) B('policy', 'מדיניות התמחור טרם אושרה', 'The pricing policy has not been approved');

  const cost = []; // internal component lines
  const add = (group, label, amount, detail) => cost.push({ group, label, amount: round2(amount), detail });

  // Accommodation
  for (const s of stays) {
    if (!s.lodge) { B('lodge_unassigned', `לא הוגדר לודג׳ באזור ${s.area}`, `No lodge assigned for ${s.area}`, { area: s.area }); continue; }
    const closedRow = db.get('SELECT closed_months FROM lodges WHERE slug=?', s.lodgeSlug);
    for (const night of s.nights) {
      const m = monthOf(night);
      if (closedRow?.closed_months && inMonths(closedRow.closed_months, m)) {
        B('lodge_closed', `${s.lodge} סגור בחודש זה — נדרשת חלופה`, `${s.lodge} is closed that month — an alternative is needed`, { lodge: s.lodge, month: m });
        break;
      }
      const r = find('lodge_ppn', s.lodgeSlug, m);
      if (!r) { B('rate_missing', `חסר תעריף עבור ${s.lodge} (חודש ${m})`, `Missing rate for ${s.lodge} (month ${m})`, { lodge: s.lodge, month: m }); break; }
      for (const room of rooms) {
        const single = room.adults === 1 && !(room.childAges || []).length;
        let roomCost = r.amount * room.adults;
        if (single) {
          const ss = find('single_supp_pct', s.lodgeSlug, m);
          if (!ss) { B('single_missing', `חסרה תוספת יחיד עבור ${s.lodge}`, `Missing single supplement for ${s.lodge}`, { lodge: s.lodge }); }
          else roomCost += r.amount * ss.amount / 100;
        }
        for (const age of room.childAges || []) {
          const cr = childRule(s.lodgeSlug, age, m);
          if (!cr) { B('child_missing', `חסר כלל תמחור ילד בגיל ${age} ב־${s.lodge}`, `Missing child rate (age ${age}) at ${s.lodge}`, { lodge: s.lodge, age }); continue; }
          roomCost += r.amount * cr.amount / 100;
        }
        add('accommodation', `${s.lodge} · ${night}`, roomCost);
      }
    }
  }

  // Park & conservation fees (per person per day/night in fee areas)
  for (const s of stays) {
    if (['arusha', 'zanzibar'].includes(s.area)) continue;
    for (const night of s.nights) {
      const m = monthOf(night);
      const f = find('park_fee_ppd', s.area, m);
      if (!f) { B('park_missing', `חסרים דמי שמורה עבור ${s.area}`, `Missing park fees for ${s.area}`, { area: s.area }); break; }
      let total = f.amount * adults;
      for (const age of childAges) {
        const cr = childRule('park', age, m);
        if (!cr) { B('park_child_missing', `חסר תעריף שמורה לילד בגיל ${age}`, `Missing child park fee (age ${age})`); continue; }
        total += f.amount * cr.amount / 100;
      }
      add('park_fees', `${s.area} · ${night}`, total);
    }
  }

  // Private vehicle & guide (one vehicle per `vmax` travellers) for safari days
  const safariDays = stays.filter((s) => s.area !== 'zanzibar').reduce((a, s) => a + s.nights.length, 0) + 1;
  const vehicles = Math.ceil(pax / (product.vmax || 4));
  const v = find('vehicle_day', 'private_vehicle', monthOf(input.departure));
  if (!v) B('vehicle_missing', 'חסר תעריף רכב ומדריך', 'Missing private vehicle & guide rate');
  else add('vehicle', `${vehicles} × ${safariDays}`, v.amount * vehicles * safariDays);
  if (stays.some((s) => s.area === 'ngorongoro')) {
    const cf = find('vehicle_fixed', 'ngorongoro_crater', monthOf(input.departure));
    if (!cf) B('crater_missing', 'חסרה אגרת רכב לירידה למכתש', 'Missing crater vehicle fee');
    else add('vehicle', 'crater', cf.amount * vehicles);
  }

  // Domestic flights
  for (const route of requiredFlights(product, stays)) {
    const f = find('flight_pp', route, monthOf(input.departure));
    if (!f) { B('flight_missing', `חסר תעריף טיסה פנימית ${route}`, `Missing domestic flight rate ${route}`, { route }); continue; }
    add('flights', route, f.amount * pax);
  }

  // Fixed per-person items included in every journey (insurance, evacuation cover, kit)
  for (const fx of items.filter((i) => i.kind === 'fixed_pp' && inMonths(i.months, monthOf(input.departure)))) add('fixed', fx.key, fx.amount * pax);
  if (!items.some((i) => i.kind === 'fixed_pp')) B('fixed_missing', 'חסרים רכיבים קבועים (ביטוח כניסה, כיסוי פינוי)', 'Missing fixed components (entry insurance, evacuation cover)');

  // Add-ons
  for (const code of input.addons || []) {
    const a = find('addon_pp', code, monthOf(input.departure));
    if (!a) { B('addon_missing', `התוספת ${code} אינה מתומחרת`, `Add-on ${code} has no rate`, { addon: code }); continue; }
    add('addons', code, a.amount * pax);
  }

  // Currency
  let fx = 1;
  let fxRow = null;
  const currency = input.currency || 'USD';
  if (currency !== card.currency) {
    if (card.currency !== 'USD') B('fx_base', 'מטבע מחירון לא נתמך', 'Unsupported rate card currency');
    fxRow = db.get('SELECT * FROM fx_rates WHERE currency=?', currency);
    const fresh = fxRow?.as_of && (Date.parse(today) - Date.parse(fxRow.as_of)) / 864e5 <= 7;
    if (!fxRow?.per_usd || !fresh) B('fx_stale', `אין שער מטבע עדכני (עד 7 ימים) עבור ${currency}`, `No current exchange rate (≤7 days) for ${currency}`);
    else fx = fxRow.per_usd;
  }
  return finish();

  function finish() {
    const state = blockers.length ? 'blocked' : card?.status === 'sample' ? 'sample' : 'final';
    const base = { state, blockers, card: card ? { id: card.id, name: card.name, version: card.version, valid_to: card.valid_to, status: card.status, source: card.source } : null,
      stays: stays.map((s) => ({ area: s.area, zone: s.zone, lodge: s.lodge, nights: s.nights.length })),
      departure: input.departure, returnDate, pax, adults, children: childAges.length };
    if (state === 'blocked') return base;

    const costTotal = cost.reduce((a, c) => a + c.amount, 0);
    const p = policy;
    const withBuffers = costTotal * (1 + (p.fx_buffer_pct + p.reserve_pct) / 100);
    let net = withBuffers * (1 + p.markup_pct / 100);
    const minNet = costTotal * (1 + p.min_margin_pct / 100);
    if (net < minNet) net = minNet; // enforce minimum business margin
    const commissionModel = findCommissionModel(input.agencyId, prow.code);
    const commPct = commissionModel ? commissionModel.rate_pct : 0;
    // Gross sell so that the agent's commission is paid out of the sell price.
    let sellUsd = net / (1 - commPct / 100);
    sellUsd *= 1 + p.tax_pct / 100;
    const sell = Math.ceil((sellUsd * fx) / 10) * 10;
    const commission = commissionModel ? round2(sell / (1 + p.tax_pct / 100) * commPct / 100) : null;
    const validUntil = [card.valid_to, addDays(today, 14)].sort()[0];
    return {
      ...base,
      validUntil,
      sell: {
        currency, total: sell, per_person: round2(sell / pax),
        commission: commission, commission_pct: commissionModel ? commPct : null,
        commission_state: commissionModel ? 'approved_model' : 'no_approved_model',
        includes: [...new Set(cost.map((c) => c.group))],
        fx: fxRow ? { per_usd: fxRow.per_usd, as_of: fxRow.as_of, source: fxRow.source } : null,
      },
      internal: { cost_usd: round2(costTotal), net_usd: round2(net), margin_usd: round2(net - costTotal),
        margin_pct: round2(((net - costTotal) / net) * 100), lines: cost, policy: { ...p } },
    };
  }
}

function findCommissionModel(agencyId, productCode) {
  return db.get(`SELECT * FROM commission_models WHERE status='approved'
      AND (agency_id = ? OR agency_id IS NULL) AND (product_code = ? OR product_code IS NULL)
    ORDER BY (agency_id IS NOT NULL) DESC, (product_code IS NOT NULL) DESC, id DESC LIMIT 1`, agencyId ?? -1, productCode);
}

module.exports = { quote, slugify, inMonths, resolveStays, requiredFlights, findCommissionModel, addDays };
