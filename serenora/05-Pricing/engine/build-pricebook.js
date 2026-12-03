// Builds the 2027 seasonal price book (CSV + Markdown) from rates-2027.json.
const fs = require('fs');
const path = require('path');
const { quote } = require('./engine');
const rates = JSON.parse(fs.readFileSync(path.join(__dirname, 'rates-2027.json'), 'utf8'));
const parties = {
  'couple': [{ age: 35 }, { age: 35 }],
  'honeymoon': [{ age: 30 }, { age: 30 }],
  'family_2A_2C_8_10': [{ age: 42 }, { age: 40 }, { age: 8 }, { age: 10 }],
  'bar_mitzvah_2A_12_15': [{ age: 45 }, { age: 43 }, { age: 12 }, { age: 15 }],
  'two_couples_4A': [{ age: 50 }, { age: 50 }, { age: 50 }, { age: 50 }],
  'private_group_6A': Array.from({ length: 6 }, () => ({ age: 45 })),
};
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const rows = [['tier','party','month','zone','pax','direct_cost_usd','total_cost_usd','sell_usd','sell_ils','sell_ils_pp','margin_ils','margin_pct','share_rack_published','share_third_party','share_estimate','scenario']];
for (const scenario of ['rack', 'net_hypothesis']) {
  for (const tier of Object.keys(rates.tiers)) for (const [pname, tr] of Object.entries(parties)) for (let m = 1; m <= 12; m++) {
    const q = quote(rates, { tier, month: m, travellers: tr, options: { netScenario: scenario !== 'rack' } });
    const c = q.confidence;
    rows.push([tier, pname, months[m-1], q.zone, tr.length, q.totals.direct_cost_usd, q.totals.total_cost_usd, q.totals.sell_usd, q.totals.sell_ils, q.totals.sell_ils_per_person, q.totals.margin_ils, q.totals.margin_pct_of_sell, c.rack_published||0, c.public_third_party||0, c.estimate||0, scenario]);
  }
}
const out = path.join(__dirname, '..');
fs.writeFileSync(path.join(out, 'pricebook-2027.csv'), rows.map(r => r.join(',')).join('\n'));
// Detailed example quotes for the books
const ex = {
  luxury_couple_aug: quote(rates, { tier: 'luxury', month: 8, travellers: parties.couple }),
  luxury_couple_feb: quote(rates, { tier: 'luxury', month: 2, travellers: parties.couple }),
  ultra_couple_aug: quote(rates, { tier: 'ultra', month: 8, travellers: parties.couple }),
  luxury_barmitzvah_jul: quote(rates, { tier: 'luxury', month: 7, travellers: parties.bar_mitzvah_2A_12_15 }),
  luxury_family_dec: quote(rates, { tier: 'luxury', month: 12, travellers: parties.family_2A_2C_8_10 }),
};
fs.writeFileSync(path.join(out, 'example-quotes-2027.json'), JSON.stringify(ex, null, 2));
console.log('rows', rows.length - 1);
