#!/usr/bin/env node
// Phase 2 – procurement & profitability analysis. Run: node 17-Procurement/analysis.js
// Reads the shared engine + rates, writes CSV/JSON under 17-Procurement/out/.
// Every assumption that is not in rates-2027.json is listed in ASSUME with its status.
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../05-Pricing/engine/engine.js');
const rates = require('../05-Pricing/engine/rates-2027.json');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const FX = rates._meta.fx.USD_ILS;
const r0 = (n) => Math.round(n);
const csv = (rows) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';

const TIERS = ['luxury', 'signature', 'icons', 'smart', 'ultra'];
const TIER_NAME = { luxury: 'A · Classic Luxury (Elewana, current flagship)', signature: 'B · Signature (Lemala + Baraza)', icons: 'C · Icons Hybrid', smart: 'D · Smart Luxury 12D', ultra: 'Ultra (reference)' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEASONS = { 'Green (Apr–May)': [4, 5], 'Shoulder (Mar, Jun, Nov)': [3, 6, 11], 'Calving & festive (Dec–Feb)': [12, 1, 2], 'Peak migration (Jul–Oct)': [7, 8, 9, 10] };
const adults = (n) => Array.from({ length: n }, () => ({ age: 40 }));
const NET = { rack: { netScenario: false }, net20: { netScenario: true } };

// Assumptions used only by this analysis (not in the rates file).
const ASSUME = {
  net_discount_alt: { value: 0.30, status: 'estimate', note: 'Upper end of a contract (STO) discount, for sensitivity only.' },
  dmc_markup_on_net: { value: 0.15, status: 'estimate', note: 'Typical DMC margin on lodge NET + own ground. Replace with the DMC quotes.' },
  dmc_vehicle_day: { value: 300, status: 'estimate', note: 'DMC own-fleet cost per vehicle-day (vs our $380 bought retail).' },
  cancellation_reserve_pct_sell: { value: 0.015, status: 'estimate', note: 'Unrecoverable supplier deposits, chargebacks and re-booking.' },
  wire_fees_pct_cost: { value: 0.006, status: 'public_third_party', note: 'Order of magnitude of Wise/bank USD transfer costs; confirm with the bank.' },
  fx_buffer_consumed: { value: 0.33, status: 'estimate', note: 'Share of the 3% FX buffer we expect to lose on average if supplier payments are not hedged.' },
  contingency_consumed: { value: 0.5, status: 'estimate', note: 'Share of the 2% contingency we expect to use.' },
  cac_direct_ils: { value: 2500, status: 'estimate', note: 'Marketing cost per direct booking (90-day plan, no paid ads approved).' },
  ops_per_booking_ils: { value: 1200, status: 'estimate', note: 'Planning, documents, on-trip support time.' },
  agent_support_ils: { value: 600, status: 'estimate', note: 'Agent training, materials, FAM credit per booking.' },
  vat_on_margin_pct: { value: 0.18, status: 'to_confirm', note: 'Israeli VAT 18% applied to our margin as a CONSERVATIVE case. Treatment of tourism services abroad must be confirmed by an accountant.' },
  installments_extra_pct: { value: 0.015, status: 'estimate', note: 'Extra clearing cost if we offer card installments (תשלומים).' },
};

function groups(q) {
  const g = { lodging: 0, parks: 0, ground: 0, dom_flights: 0, intl_flights: 0, experiences: 0, entry: 0, service: 0 };
  for (const l of q.lines) {
    if (l.group === 'Accommodation') g.lodging += l.amount;
    else if (l.group === 'Park & conservation fees') g.parks += l.amount;
    else if (l.group === 'Private guide & vehicle' || l.group === 'Transfers') g.ground += l.amount;
    else if (l.group === 'Flights') { if (/International/.test(l.label)) g.intl_flights += l.amount; else g.dom_flights += l.amount; }
    else if (l.group === 'Experiences') g.experiences += l.amount;
    else if (l.group.startsWith('Entry')) g.entry += l.amount;
    else g.service += l.amount;
  }
  return g;
}
const q = (tier, m, pax, scen, extra = {}) => E.quote(rates, { tier, month: m, travellers: adults(pax), options: Object.assign({}, NET[scen], extra) });

// 1) Costing grid: tier × month × 2/4/6 adults × rack/net, with and without flights from Israel.
const grid = [['tier', 'month', 'zone', 'pax', 'scenario', 'land_cost_usd', 'land_cost_per_couple_usd', 'land_cost_pp_usd', 'full_cost_usd_incl_TLV_flights', 'sell_full_ils', 'sell_full_ils_pp', 'sell_land_only_usd_pp', 'margin_ils', 'vehicles', 'share_rack_published', 'share_public_third_party', 'share_estimate', 'share_net_verified', 'lodges']];
const G = [];
for (const tier of TIERS) for (let m = 1; m <= 12; m++) for (const pax of [2, 4, 6]) for (const scen of ['rack', 'net20']) {
  const full = q(tier, m, pax, scen), land = q(tier, m, pax, scen, { landOnly: true });
  const landCost = full.totals.direct_cost_usd - groups(full).intl_flights;
  const c = full.confidence;
  const row = { tier, m, zone: full.zone, pax, scen, landCost, perCouple: landCost / (pax / 2), pp: landCost / pax, full: full.totals.direct_cost_usd, sellFull: full.totals.sell_ils, sellFullPP: full.totals.sell_ils_per_person, sellLandPP: land.totals.sell_usd / pax, margin: full.totals.margin_ils, veh: full.vehicles, c, stays: full.stays };
  G.push(row);
  grid.push([tier, MONTHS[m - 1], full.zone, pax, scen, r0(landCost), r0(row.perCouple), r0(row.pp), r0(row.full), row.sellFull, row.sellFullPP, r0(row.sellLandPP), row.margin, row.veh, c.rack_published || 0, c.public_third_party || 0, c.estimate || 0, c.net_verified || 0, Object.values(full.stays).join(' | ')]);
}
fs.writeFileSync(path.join(OUT, 'costing-2-4-6-by-month.csv'), csv(grid));

// 2) Season summary (min–max across the months of each season).
const seas = [['tier', 'season', 'pax', 'land_cost_per_couple_rack_usd', 'land_cost_per_couple_net_est_usd', 'land_cost_pp_rack_usd', 'sell_ils_pp_incl_flights_rack', 'sell_land_only_usd_pp_rack']];
const SEAS = [];
const rng = (a) => { const lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? `${r0(lo)}` : `${r0(lo)}–${r0(hi)}`; };
for (const tier of TIERS) for (const [sname, months] of Object.entries(SEASONS)) for (const pax of [2, 4, 6]) {
  const R = G.filter((x) => x.tier === tier && months.includes(x.m) && x.pax === pax);
  const rack = R.filter((x) => x.scen === 'rack'), net = R.filter((x) => x.scen === 'net20');
  const rec = { tier, sname, pax, rackPC: rack.map((x) => x.perCouple), netPC: net.map((x) => x.perCouple), sellPP: rack.map((x) => x.sellFullPP), landPP: rack.map((x) => x.sellLandPP), ppRack: rack.map((x) => x.pp) };
  SEAS.push(rec);
  seas.push([tier, sname, pax, rng(rec.rackPC), rng(rec.netPC), rng(rec.ppRack), rng(rec.sellPP), rng(rec.landPP)]);
}
fs.writeFileSync(path.join(OUT, 'costing-by-season.csv'), csv(seas));

// 3) Target test: $11,000–13,000 per couple, land only (no flights from Israel).
const target = [];
for (const tier of TIERS) for (let m = 1; m <= 12; m++) {
  const out = { tier, month: MONTHS[m - 1] };
  for (const [k, opt] of Object.entries({ rack: { netScenario: false }, net20: { netScenario: true }, net20_noBalloon: { netScenario: true, balloon: false } })) {
    const x = E.quote(rates, { tier, month: m, travellers: adults(2), options: opt });
    const g = groups(x);
    out[k] = r0(x.totals.direct_cost_usd - g.intl_flights);
    if (k === 'rack') Object.assign(out, { lodging_rack: r0(g.lodging), non_lodging: r0(x.totals.direct_cost_usd - g.intl_flights - g.lodging) });
  }
  // 30% discount on every lodge (sensitivity): scale the rack lodging line.
  out.net30 = r0(out.non_lodging + out.lodging_rack * (1 - ASSUME.net_discount_alt.value));
  target.push(out);
}
const floor = target.reduce((s, t) => Math.min(s, t.non_lodging), Infinity);
const personNights = 2 * 11;
const tgt = { lo: 11000, hi: 13000, floor_non_lodging_usd_per_couple: floor, lodging_budget_pppn_at_11k: r0((11000 - floor) / personNights), lodging_budget_pppn_at_13k: r0((13000 - floor) / personNights) };
fs.writeFileSync(path.join(OUT, 'target-11-13k.csv'), csv([['tier', 'month', 'land_cost_rack', 'land_cost_net20_est', 'land_cost_net30_est', 'land_cost_net20_no_balloon', 'lodging_rack', 'non_lodging'], ...target.map((t) => [t.tier, t.month, t.rack, t.net20, t.net30, t.net20_noBalloon, t.lodging_rack, t.non_lodging])]));

// Weighted average lodge rate actually used (rack, per person per night) for each tier, by month.
const pppn = {};
for (const tier of TIERS) pppn[tier] = Array.from({ length: 12 }, (_, i) => r0(groups(q(tier, i + 1, 2, 'rack')).lodging / personNights));

// 4) Profitability waterfall, couple, per tier, for three reference months; direct vs agent.
function waterfall(tier, m, channel, marginPct) {
  // channel: direct_IL (incl. flights, card), agent_IL (incl. flights, card, 50/50 split), agent_intl (land only, wire, 50/50)
  const land = channel === 'agent_intl';
  const x = E.quote(rates, { tier, month: m, travellers: adults(2), options: { landOnly: land } });
  const t = x.totals;
  const cost = t.direct_cost_usd; // supplier payments
  const pre = cost + t.fx_buffer_usd + t.contingency_usd;
  // Gross margin: either the engine policy (12% with ILS clamp) or a flat % of sell for the sensitivity runs.
  let marginUSD = marginPct == null ? t.margin_usd : pre / (1 - marginPct) - pre;
  const procPct = land ? 0.005 : rates.service_costs.card_processing_pct;
  const sell = (pre + marginUSD) / (1 - procPct);
  const w = { tier, month: MONTHS[m - 1], channel, margin_basis: marginPct == null ? 'policy 12% (ILS-clamped)' : `${Math.round(marginPct * 100)}% of sell`, sell_usd: r0(sell), supplier_cost_usd: r0(cost) };
  w.processing = r0(sell * procPct);
  w.fx_buffer_in_price = r0(t.fx_buffer_usd);
  w.contingency_in_price = r0(t.contingency_usd);
  w.gross_margin = r0(marginUSD);
  w.agent_share = channel === 'direct_IL' ? 0 : r0(marginUSD * 0.5);
  w.agent_share_pct_of_sell = +(w.agent_share / sell * 100).toFixed(1);
  w.fx_loss_expected = r0(t.fx_buffer_usd * ASSUME.fx_buffer_consumed.value);
  w.contingency_used = r0(t.contingency_usd * ASSUME.contingency_consumed.value);
  w.cancellation_reserve = r0(sell * ASSUME.cancellation_reserve_pct_sell.value);
  w.wire_fees = r0(cost * ASSUME.wire_fees_pct_cost.value);
  w.cac = r0((channel === 'direct_IL' ? ASSUME.cac_direct_ils.value : ASSUME.agent_support_ils.value) / FX);
  w.ops = r0(ASSUME.ops_per_booking_ils.value / FX);
  const ourMargin = marginUSD - w.agent_share;
  w.vat_on_margin_conservative = channel === 'agent_intl' ? 0 : r0(ourMargin * ASSUME.vat_on_margin_pct.value / (1 + ASSUME.vat_on_margin_pct.value));
  const unusedBuffers = t.fx_buffer_usd + t.contingency_usd - w.fx_loss_expected - w.contingency_used;
  w.net_contribution_usd = r0(ourMargin + unusedBuffers - w.cancellation_reserve - w.wire_fees - w.cac - w.ops - w.vat_on_margin_conservative);
  w.net_contribution_ils = r0(w.net_contribution_usd * FX);
  w.net_contribution_pct_of_sell = +(w.net_contribution_usd / sell * 100).toFixed(1);
  return w;
}
const WF = [];
for (const tier of TIERS) for (const m of [2, 4, 8]) for (const ch of ['direct_IL', 'agent_IL', 'agent_intl']) for (const mp of [null, 0.2, 0.25]) WF.push(waterfall(tier, m, ch, mp));
const wfCols = Object.keys(WF[0]);
fs.writeFileSync(path.join(OUT, 'profitability-direct-vs-agent.csv'), csv([wfCols, ...WF.map((w) => wfCols.map((k) => w[k]))]));

// 5) DMC full package vs buying components (couple, land only).
const dmc = [];
for (const tier of ['luxury', 'signature', 'smart']) for (const m of [2, 4, 8]) {
  const x = q(tier, m, 2, 'rack'), g = groups(x);
  const land = x.totals.direct_cost_usd - g.intl_flights;
  const lodgeNet = g.lodging * (1 - rates.assumed_net_discount_vs_rack.value);
  const groundDmc = g.ground - rates.ground.private_vehicle_guide_per_day.amount * rates.ground.safari_days * x.vehicles + ASSUME.dmc_vehicle_day.value * rates.ground.safari_days * x.vehicles;
  const dmcCost = (lodgeNet + groundDmc + g.parks + g.dom_flights + g.experiences + g.entry) * (1 + ASSUME.dmc_markup_on_net.value) + g.service;
  dmc.push({ tier, month: MONTHS[m - 1], components_at_rack: r0(land), components_at_net20: r0(land - g.lodging * rates.assumed_net_discount_vs_rack.value), dmc_package_modelled: r0(dmcCost), lodging_share_pct: r0(100 * g.lodging / land) });
}
fs.writeFileSync(path.join(OUT, 'dmc-vs-components.csv'), csv([Object.keys(dmc[0]), ...dmc.map((d) => Object.values(d))]));

// 6) April–May alternatives (couple, rack, incl. flights).
const am = [];
for (const tier of TIERS) for (const m of [4, 5]) {
  const x = q(tier, m, 2, 'rack');
  am.push({ tier, month: MONTHS[m - 1], substitutions: x.lines.filter((l) => l.note === 'substituted').map((l) => l.label).join(' / ') || '—', lodges: Object.values(x.stays).map((k) => rates.lodges[k].name.split(' – ')[0]).join(' · '), sell_ils_couple: x.totals.sell_ils, land_cost_usd: r0(x.totals.direct_cost_usd - groups(x).intl_flights) });
}
fs.writeFileSync(path.join(OUT, 'april-may.csv'), csv([Object.keys(am[0]), ...am.map((d) => Object.values(d))]));

// 7) Competitor like-for-like (per person, land only, excl. flights). Our price uses the engine's 12% policy.
const COMP = [
  { op: 'The Luxury Africa', pkg: '12-day Tanzania + Zanzibar – luxury', pp: 10700, basis: 'pp from', ref: 'PK017' },
  { op: 'The Luxury Africa', pkg: '12-day Tanzania + Zanzibar – midrange', pp: 7250, basis: 'pp from', ref: 'PK016' },
  { op: 'Bald Eagle Safaris', pkg: '12-day Migration & Zanzibar Honeymoon Luxury', pp: 10157, basis: 'pp', ref: 'PK024' },
  { op: 'Thomson Safaris', pkg: 'Founders Signature 11 days (small group)', pp: 13190, basis: 'pp from', ref: 'PK019' },
  { op: 'Thomson Safaris', pkg: 'Ultimate Tanzania 13 days (small group)', pp: 14290, basis: 'pp from', ref: 'PK020' },
  { op: 'Tanda Afrika', pkg: '11 days incl. Arusha Coffee Lodge (private)', pp: 16900, basis: 'pp sharing from', ref: 'PK033' },
  { op: 'Scott Dunn', pkg: 'Ultimate Tanzania 12 nights (private)', pp: 21600, basis: 'pp from', ref: 'PK014' },
  { op: 'Micato', pkg: 'Tanzania Spectacular 10 days 2027', pp: 21900, basis: 'pp', ref: 'PK018' },
  { op: 'Abercrombie & Kent', pkg: 'Ultimate Tanzania Safari (small group)', pp: 9795, basis: 'pp from', ref: 'PK011' },
];
const ours = {};
for (const tier of TIERS) {
  const pps = Array.from({ length: 12 }, (_, i) => E.quote(rates, { tier, month: i + 1, travellers: adults(2), options: { landOnly: true } }).totals.sell_usd / 2);
  const ppsNet = Array.from({ length: 12 }, (_, i) => E.quote(rates, { tier, month: i + 1, travellers: adults(2), options: { landOnly: true, netScenario: true } }).totals.sell_usd / 2);
  ours[tier] = { min: r0(Math.min(...pps)), max: r0(Math.max(...pps)), minNet: r0(Math.min(...ppsNet)), maxNet: r0(Math.max(...ppsNet)), byMonth: pps.map(r0) };
}

for (const tier of TIERS) {
  const s20 = Array.from({ length: 12 }, (_, i) => waterfall(tier, i + 1, 'agent_intl', 0.2).sell_usd / 2);
  Object.assign(ours[tier], { min20: r0(Math.min(...s20)), max20: r0(Math.max(...s20)), byMonth20: s20.map(r0) });
}
const summary = { generated: new Date().toISOString().slice(0, 10), fx: FX, assumptions: ASSUME, tiers: TIER_NAME, target: tgt, pppn, season: SEAS.map((s) => ({ tier: s.tier, season: s.sname, pax: s.pax, rack: rng(s.rackPC), net: rng(s.netPC), sellPP: rng(s.sellPP), landPP: rng(s.landPP) })), targetByMonth: target, waterfall: WF, dmc, aprilMay: am, competitors: COMP, ours };
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ tgt, ours, pppn }, null, 0));
