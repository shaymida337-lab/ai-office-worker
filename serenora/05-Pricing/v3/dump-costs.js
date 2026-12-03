// Dump cost-only rows (USD) for the xlsx calculator. Commercial math lives in Excel formulas.
const fs = require('fs'), path = require('path');
const rates = require('../engine/rates-2027.json'), V = require('../engine/engine-v3.js'), cat = require('../../04-Packages/catalog/itineraries.json');
const SEASONS = { green_may: 5, shoulder_nov: 11, calving_feb: 2, peak_aug: 8 };
const PAX = { 2: 2, 4: 4, 6: 6, 8: 8 };
const rows = [];
for (const it of cat) for (const tier of it.tiers) for (const [s, m] of Object.entries(SEASONS)) for (const n of Object.values(PAX)) for (const model of ['rack', 'M1', 'M2', 'M3']) {
  const c = V.costV3(rates, { segments: it.segments, tier, month: m, travellers: Array.from({ length: n }, () => ({ age: 40 })), model, options: { vehicleMax: it.vehicle_max_guests, bushDinner: it.extras.includes('bush_dinner') } });
  const g = {}; for (const l of c.lines) { const k = l.group.startsWith('Flights') ? (/International/.test(l.label) ? 'intl_flights' : 'dom_flights') : l.group; g[k] = (g[k] || 0) + l.amount; }
  rows.push({ key: `${it.id}|${tier}|${s}|${n}|${model}`, id: it.id, title: it.title.en, days: it.days, tier, season: s, month: m, pax: n, model, vehicles: c.vehicles, suppliers: c.suppliers.length,
    lodging: g.Accommodation || 0, parks: g['Park & conservation fees'] || 0, ground: (g['Private guide & vehicle'] || 0) + (g.Transfers || 0), dom_flights: g.dom_flights || 0, intl_flights: g.intl_flights || 0, other: (g.Experiences || 0) + (g['Entry, visa & protection'] || 0) + (g.Service || 0),
    direct: c.cost.direct_usd, wire_usd: c.cost.wire_usd, estimate_share: (c.confidence.estimate || 0) + (c.confidence.to_confirm || 0) });
}
fs.writeFileSync(path.join(__dirname, 'out', 'cost-rows.json'), JSON.stringify(rows));
fs.writeFileSync(path.join(__dirname, 'out', 'assume.json'), JSON.stringify({ A: V.ASSUME, fx: rates._meta.fx.USD_ILS, card: rates.service_costs.card_processing_pct, fxbuf: rates.service_costs.fx_buffer_pct, cont: rates.service_costs.contingency_pct }));
console.log(rows.length);
