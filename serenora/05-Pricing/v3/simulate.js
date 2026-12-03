#!/usr/bin/env node
// Phase 3 pricing simulations: 15 itineraries × tiers × 2/4/6/8 pax × 4 seasons × 4 procurement models × margins 15–35%.
// Output CSVs in ./out. ALL figures are INTERNAL cost models (rack/estimate inputs) – NOT publishable prices.
'use strict';
const fs = require('fs'), path = require('path');
const rates = require('../engine/rates-2027.json');
const V = require('../engine/engine-v3.js');
const cat = require('../../04-Packages/catalog/itineraries.json');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const csv = (rows) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const SEASONS = { green_may: 5, shoulder_nov: 11, calving_feb: 2, peak_aug: 8 };
const PAX = { '2 adults': [40, 40], '4 adults': [40, 40, 40, 40], '6 adults': Array(6).fill(40), '8 adults': Array(8).fill(40), 'family 2+2 (10,14)': [42, 40, 14, 10] };
const MARGINS = [0.15, 0.2, 0.25, 0.3, 0.35];
const MODELS = ['rack', 'M1', 'M2', 'M3'];
const month = (it, m) => (it.best_months.includes(m) ? m : m); // keep all seasons; best_months flagged in output

const full = [['itinerary', 'title_en', 'days', 'tier', 'season', 'month', 'in_best_months', 'party', 'pax', 'vehicles', 'model', 'cost_usd', 'cost_ils', 'margin_pct', 'sell_ils', 'sell_ils_pp', 'gross_ils', 'gross_per_couple_ils', 'net_profit_ils', 'net_pct', 'breakeven_sell_ils', 'min_price_9k_gross_couple_ils', 'meets_9k_per_couple', 'share_estimate_inputs']];
const summary = [['itinerary', 'title_en', 'tier', 'season', 'party', 'reference_sell_ils (rack cost +20%)', 'net_M1_ils', 'net_M2_ils', 'net_M3_ils', 'best_model_at_same_price', 'best_cost_ils', 'rack_cost_ils', 'saving_vs_rack_ils', 'breakeven_ils', 'min_price_9k_couple_ils', 'min_margin_pct_for_9k_couple']];
for (const it of cat) {
  const opts = { vehicleMax: it.vehicle_max_guests, bushDinner: it.extras.includes('bush_dinner'), balloon: false };
  for (const tier of it.tiers) for (const [sName, m] of Object.entries(SEASONS)) for (const [party, ages] of Object.entries(PAX)) {
    if (party.startsWith('family') && !it.audience.some((a) => ['families', 'bar-mitzvah'].includes(a))) continue;
    const T = ages.map((age) => ({ age }));
    let rack = null; const costs = {};
    for (const model of MODELS) {
      const c = V.costV3(rates, { segments: it.segments, tier, month: m, travellers: T, model, options: opts });
      const est = Math.round(((c.confidence.estimate || 0) + (c.confidence.to_confirm || 0)) * 100);
      for (const mp of MARGINS) {
        const e = V.economics(c, { marginPct: mp });
        full.push([it.id, it.title.en, it.days, tier, sName, m, it.best_months.includes(m) ? 'yes' : 'no', party, T.length, c.vehicles, model, Math.round(c.cost.cost_usd), e.cost_ils, mp, e.sell_ils, e.sell_ils_pp, e.gross_ils, e.gross_per_couple_ils, e.net_profit_ils, e.net_pct_of_sell, e.breakeven_sell_ils, e.min_price_9k_gross_per_couple_ils, e.gross_per_couple_ils >= 9000 ? 'yes' : 'no', est + '%']);
      }
      costs[model] = c;
      if (model === 'rack') rack = V.economics(c, { marginPct: 0.2 });
    }
    // Compare procurement models at the SAME market price (rack cost + 20%): the cheaper supply chain keeps more profit.
    const atRef = Object.fromEntries(['M1', 'M2', 'M3'].map((k) => [k, V.economics(costs[k], { sellIls: rack.sell_ils })]));
    const bm = ['M1', 'M2', 'M3'].reduce((a, b) => (atRef[b].net_profit_ils > atRef[a].net_profit_ils ? b : a));
    const best = { model: bm, e: atRef[bm] };
    const minM = MARGINS.find((mp) => { return V.economics(costs[best.model], { marginPct: mp }).gross_per_couple_ils >= 9000; });
    summary.push([it.id, it.title.en, tier, sName, party, rack.sell_ils, atRef.M1.net_profit_ils, atRef.M2.net_profit_ils, atRef.M3.net_profit_ils, best.model, best.e.cost_ils, rack.cost_ils, rack.cost_ils - best.e.cost_ils, best.e.breakeven_sell_ils, best.e.min_price_9k_gross_per_couple_ils, minM != null ? minM : '>35%']);
  }
}
fs.writeFileSync(path.join(OUT, 'simulations-full.csv'), csv(full));
fs.writeFileSync(path.join(OUT, 'summary-best-model.csv'), csv(summary));
fs.writeFileSync(path.join(OUT, 'assumptions.csv'), csv([['key', 'value', 'status', 'note'], ...Object.entries(V.ASSUME).map(([k, a]) => [k, typeof a.value === 'object' ? JSON.stringify(a.value) : a.value, a.status, a.note || ''])]));
console.log('rows', full.length - 1, 'summary', summary.length - 1);
