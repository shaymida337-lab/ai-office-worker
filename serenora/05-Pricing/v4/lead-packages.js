#!/usr/bin/env node
// Phase 4: three lead packages (scenarios A/B/C sent to suppliers) with VERIFIED international fares
// (Google Flights, observed 2026-12-03) replacing the engine's $950 estimate, plus a full-cost P&L
// for the ₪50k / ₪100k monthly profit targets. Land costs remain ESTIMATES until supplier NET quotes arrive.
'use strict';
const fs = require('fs'), path = require('path');
const rates = require('../engine/rates-2027.json');
const V = require('../engine/engine-v3.js');
const cat = require('../../04-Packages/catalog/itineraries.json');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const csv = (rows) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';

// Verified fares, ILS per person one way, economy, cheapest 1-stop on Google Flights (market IL), observed 2026-12-03.
// Checked bag NOT included on flydubai Lite fares → BAG_EST added (estimate).
const FARES = {
  A: { out: { ils: 2710, via: 'ET TLV-ADD-JRO 6 Sep 2027' }, back: { ils: 2556, via: 'FZ ZNZ-DXB-TLV 17 Sep 2027' } },
  B: { out: { ils: 2504, via: 'ET TLV-ADD-JRO 8 Feb 2027' }, back: { ils: 2550, via: 'FZ ZNZ-DXB-TLV 17 Feb 2027' } },
  C: { out: { ils: 2710, via: 'ET TLV-ADD-JRO 19 Jul 2027' }, back: { ils: 2480, via: 'FZ ZNZ-DXB-TLV 30 Jul 2027' } },
};
const BAG_EST_ILS_PP = 300; // estimate: one checked bag on the FZ leg; confirm at booking
const SCEN = [
  { k: 'A', id: 'NY05', name: 'Signature 12d – 2 adults – Sep 2027', month: 9, ages: [40, 40] },
  { k: 'B', id: 'NY03', name: 'Safari & Zanzibar couples 10d – 2 adults – Feb 2027', month: 2, ages: [40, 40] },
  { k: 'C', id: 'NY06', name: 'Family 12d – 2+2 (13,10) – Jul 2027', month: 7, ages: [42, 40, 13, 10] },
];
const ORGANIC_CAC_ILS = 1000; // estimate: content, photography licences, consult time per won client (no paid ads)
const PARTNER_COMMISSION = 0.05; // D19 referral rate
const VAT_CASES = { full: 1, settlement_50pct: 0.5 }; // 2017 ITTAA–Tax Authority settlement: inseparable package → 50% of margin zero-rated (accountant to confirm)

const rows = [['scenario', 'package', 'pax', 'tier', 'model', 'land_cost_ils_estimate', 'flights_engine_ils', 'flights_verified_ils', 'total_cost_ils', 'margin_pct', 'sell_ils', 'sell_pp_ils', 'sell_pp_usd', 'net_direct_vatfull', 'net_direct_vat50', 'net_partner_vatfull', 'net_partner_vat50', 'estimate_share_of_cost']];
const unit = {};
for (const s of SCEN) {
  const it = cat.find((x) => x.id === s.id);
  const T = s.ages.map((age) => ({ age }));
  const c = V.costV3(rates, { segments: it.segments, tier: 'signature', month: s.month, travellers: T, model: 'M1', options: { vehicleMax: it.vehicle_max_guests, balloon: false } });
  const fx = c.fx;
  const engFlightUsd = c.lines.filter((l) => /^International/.test(l.label)).reduce((a, l) => a + l.amount, 0);
  const verUsd = s.ages.length * (FARES[s.k].out.ils + FARES[s.k].back.ils + BAG_EST_ILS_PP) / fx;
  const adj = JSON.parse(JSON.stringify(c));
  adj.cost.cost_usd = c.cost.cost_usd + (verUsd - engFlightUsd); // flights bought at fare; no buffer added
  const estShare = Math.round(((c.confidence.estimate || 0) + (c.confidence.to_confirm || 0)) * 100);
  for (const mp of [0.15, 0.2, 0.25]) {
    const base = V.economics(adj, { marginPct: mp, cacIls: ORGANIC_CAC_ILS });
    const vatFull = base.vat_ils != null ? base.vat_ils : null;
    // Recompute VAT variants from gross (economics uses full 18/118)
    const g = base.gross_ils, vat = Math.max(0, g) * 18 / 118;
    const netFull = base.net_profit_ils, net50 = Math.round(netFull + vat * (1 - VAT_CASES.settlement_50pct));
    const comm = base.sell_ils * PARTNER_COMMISSION;
    const pFull = Math.round(netFull + ORGANIC_CAC_ILS - comm), p50 = Math.round(net50 + ORGANIC_CAC_ILS - comm);
    rows.push([s.k, s.name, s.ages.length, 'signature', 'M1', Math.round((c.cost.cost_usd - engFlightUsd) * fx), Math.round(engFlightUsd * fx), Math.round(verUsd * fx), base.cost_ils, mp, base.sell_ils, base.sell_ils_pp, Math.round(base.sell_ils_pp / fx), netFull, net50, pFull, p50, estShare + '%']);
    if (mp === 0.2) unit[s.k] = { name: s.name, sell: base.sell_ils, netFull, net50, pFull, p50 };
  }
}
fs.writeFileSync(path.join(OUT, 'lead-packages.csv'), csv(rows));

// Monthly fixed costs (ILS). status: published | estimate | to_quote.
const FIXED = [
  ['Accountant: bookkeeping, VAT reports, annual statements (Ltd)', 1500, 2500, 'to_quote'],
  ['Lawyer: T&Cs, supplier/partner agreements (one-off ~₪15–25k amortised 12m)', 1700, 1700, 'to_quote'],
  ['s.12A client-money security (insurance policy/guarantee)', 1500, 2500, 'to_quote – no public price found'],
  ['Professional liability + business insurance', 500, 800, 'to_quote'],
  ['ITTAA membership (optional; base ₪4,500/yr + turnover-based addition, per passportnews)', 375, 700, 'published (year not verified)'],
  ['Software: Workspace, CRM, WhatsApp Business, domain ($12/yr), hosting (Vercel free)', 400, 700, 'estimate'],
  ['Organic content: photo licences, freelance writing/video', 3000, 5000, 'estimate'],
  ['Familiarisation trip to Tanzania (≈₪24k/yr amortised)', 2000, 2000, 'estimate'],
  ['Phone, bank, card terminal monthly, misc', 800, 1200, 'estimate'],
  ['Operations assistant (needed at ~6+ bookings/month)', 0, 12000, 'estimate'],
];
const fixed50 = FIXED.reduce((a, r) => a + r[1], 0), fixed100 = FIXED.reduce((a, r) => a + r[2], 0);
fs.writeFileSync(path.join(OUT, 'fixed-costs.csv'), csv([['item', 'monthly_ils_at_50k_level', 'monthly_ils_at_100k_level', 'status'], ...FIXED, ['TOTAL', fixed50, fixed100, '']]));

// Bookings needed: equal mix of A/B/C, channel mix 60% direct-organic / 40% partner.
const mix = (key) => ['A', 'B', 'C'].reduce((a, k) => a + unit[k][key], 0) / 3;
const perBooking = { vatFull: 0.6 * mix('netFull') + 0.4 * mix('pFull'), vat50: 0.6 * mix('net50') + 0.4 * mix('p50') };
const t = [['target_profit_ils_month', 'fixed_costs_ils_month', 'vat_case', 'net_per_booking_ils', 'bookings_per_month', 'bookings_per_year', 'avg_sell_ils', 'monthly_sales_ils', 'note']];
for (const [target, fixed] of [[50000, fixed50], [100000, fixed100]]) for (const [vk, v] of Object.entries(perBooking)) {
  const n = (target + fixed) / v;
  t.push([target, fixed, vk, Math.round(v), n.toFixed(1), Math.round(n * 12), Math.round(mix('sell')), Math.round(n * mix('sell')), 'pre-tax; equal A/B/C mix; 60% direct organic / 40% partner']);
}
fs.writeFileSync(path.join(OUT, 'profit-targets-v4.csv'), csv(t));
console.log(csv(rows)); console.log(csv(t)); console.log('fixed', fixed50, fixed100);
