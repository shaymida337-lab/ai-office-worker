#!/usr/bin/env node
// Fills REPORT.template.md with tables computed by analysis.js / score_suppliers.py.
// Run after both: node 17-Procurement/build_report.js
'use strict';
const fs = require('fs');
const path = require('path');
const H = __dirname;
const S = JSON.parse(fs.readFileSync(path.join(H, 'out/summary.json'), 'utf8'));
const rates = require('../05-Pricing/engine/rates-2027.json');
const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`);
const money = (s) => String(s).split('–').map((x) => '$' + Number(x).toLocaleString('en-US')).join('–');
const ils = (s) => String(s).split('–').map((x) => '₪' + Number(x).toLocaleString('en-US')).join('–');
const TN = { luxury: 'A · Classic', signature: 'B · Signature', icons: 'C · Icons', smart: 'D · Smart', ultra: 'Ultra (ייחוס)' };
const SEASONS = ['Green (Apr–May)', 'Shoulder (Mar, Jun, Nov)', 'Calving & festive (Dec–Feb)', 'Peak migration (Jul–Oct)'];
const SH = { 'Green (Apr–May)': 'ירוקה (אפר׳–מאי)', 'Shoulder (Mar, Jun, Nov)': 'ביניים (מרץ, יוני, נוב׳)', 'Calving & festive (Dec–Feb)': 'המלטות וחגים (דצמ׳–פבר׳)', 'Peak migration (Jul–Oct)': 'שיא הנדידה (יולי–אוק׳)' };
const bdi = (s) => `<bdi>${s}</bdi>`;

// Season tables per tier: rows = season, cols = 2/4/6 pax (rack per couple, NET est per couple)
function seasonTable(tier) {
  const rows = SEASONS.map((s) => {
    const c = [2, 4, 6].map((p) => S.season.find((x) => x.tier === tier && x.season === s && x.pax === p));
    return `| ${SH[s]} | ${bdi(money(c[0].rack))} | ${bdi(money(c[0].net))} | ${bdi(money(c[1].rack))} | ${bdi(money(c[2].rack))} | ${bdi(ils(c[0].sellPP))} | ${bdi(money(c[0].landPP))} |`;
  });
  return `| עונה | זוג: עלות ציבורית | זוג: NET משוער | 4 נוסעים: עלות לזוג | 6 נוסעים: עלות לזוג | מחיר מכירה לאדם כולל טיסה מת״א (12%) | מחיר Land-only לאדם (12%) |\n|---|---|---|---|---|---|---|\n${rows.join('\n')}`;
}
const stays = (tier) => {
  const t = rates.tiers[tier]; const n = Object.assign({}, rates.nights, t.nights || {});
  const nm = (key) => { const l = rates.lodges[key]; return `${l.name.split(' – ')[0]} (${l.tripadvisor || '—'})`; };
  return Object.entries(t.stays).map(([a, v]) => `- **${a}** · ${n[a]} לילות: ${typeof v === 'string' ? nm(v) : Object.entries(v).map(([z, key]) => `${z}: ${nm(key)}`).join(' · ')}`).join('\n');
};
const top = fs.readFileSync(path.join(H, 'out/top30-suppliers.csv'), 'utf8').trim().split('\n').slice(1).map((l) => {
  const out = []; let cur = '', q = false;
  for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out;
});
const topTable = `| # | ספק | קטגוריה | ציון | איכות | אמינות | רישוי | בטיחות | מחיר | סחר | לא אומת |\n|---|---|---|---|---|---|---|---|---|---|---|\n` +
  top.map((r, i) => `| ${i + 1} | ${r[0]} ${r[1]} | ${r[2]} | **${r[10]}** | ${r[4]} | ${r[5]} | ${r[6]} | ${r[7]} | ${r[8]} | ${r[9]} | ${r[13]} |`).join('\n');
const evidence = top.map((r, i) => `${i + 1}. **${r[1]}**: ${r[11]} *הפצה, white label ומדיה:* ${r[12]}`).join('\n');

const tgt = S.target;
const tBy = (tier, m) => S.targetByMonth.find((x) => x.tier === tier && x.month === m);
const targetTable = `| חבילה | חודש | עלות ציבורית | NET ‎−20%‎ (משוער) | NET ‎−30%‎ (רגישות) | NET ‎−20%‎ בלי בלון | לינה (ציבורי) | כל השאר |\n|---|---|---|---|---|---|---|---|\n` +
  ['luxury', 'signature', 'icons', 'smart'].flatMap((t) => ['Apr', 'Nov', 'Feb', 'Aug'].map((m) => { const x = tBy(t, m); return `| ${TN[t]} | ${m} | ${bdi(money(x.rack))} | ${bdi(money(x.net20))} | ${bdi(money(x.net30))} | ${bdi(money(x.net20_noBalloon))} | ${bdi(money(x.lodging_rack))} | ${bdi(money(x.non_lodging))} |`; })).join('\n');
const pppnTable = `| חבילה | ${['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'].join(' | ')} |\n|---|${'---|'.repeat(12)}\n` +
  Object.entries(S.pppn).map(([t, a]) => `| ${TN[t]} | ${a.map((v) => '$' + v).join(' | ')} |`).join('\n');

const wf = (tier, m, ch, basis) => S.waterfall.find((w) => w.tier === tier && w.month === m && w.channel === ch && w.margin_basis.startsWith(basis));
const CH = { direct_IL: 'ישיר, ישראל (כולל טיסה, כרטיס אשראי)', agent_IL: 'סוכן בישראל (חלוקה 50/50)', agent_intl: 'סוכן בחו״ל, Land-only (העברה בנקאית, חלוקה 50/50)' };
const wfTable = (tier, m) => `| ערוץ | בסיס מרווח | מחיר מכירה | מרווח גולמי | חלק הסוכן | חלק הסוכן מהמכירה | מע״מ על המרווח (שמרני) | תרומה נטו לנו | תרומה נטו מהמכירה |\n|---|---|---|---|---|---|---|---|---|\n` +
  ['direct_IL', 'agent_IL', 'agent_intl'].flatMap((ch) => ['policy', '20%', '25%'].map((b) => { const w = wf(tier, m, ch, b); return `| ${CH[ch]} | ${b === 'policy' ? '12% (מדיניות נוכחית)' : b} | ${bdi(money(w.sell_usd))} | ${bdi(money(w.gross_margin))} | ${bdi(money(w.agent_share))} | ${w.agent_share_pct_of_sell}% | ${bdi(money(w.vat_on_margin_conservative))} | **${bdi(ils(w.net_contribution_ils))}** | ${w.net_contribution_pct_of_sell}% |`; })).join('\n');
const wfDetail = (() => { const w = wf('signature', 'Aug', 'direct_IL', 'policy'); return `| רכיב | דולר |\n|---|---|\n| מחיר מכירה | ${bdi(money(w.sell_usd))} |\n| תשלומים לספקים | ${bdi(money(w.supplier_cost_usd))} |\n| עמלת סליקה (1.5%) | ${bdi(money(w.processing))} |\n| כרית מט״ח במחיר (3%), מתוכה צפוי להיצרך שליש | ${bdi(money(w.fx_buffer_in_price))} / ${bdi(money(w.fx_loss_expected))} |\n| רזרבה לבלתי צפוי במחיר (2%), מתוכה צפויה להיצרך מחצית | ${bdi(money(w.contingency_in_price))} / ${bdi(money(w.contingency_used))} |\n| מרווח גולמי | ${bdi(money(w.gross_margin))} |\n| רזרבת ביטולים (1.5% מהמכירה) | ${bdi(money(w.cancellation_reserve))} |\n| עמלות העברה לספקים (0.6%) | ${bdi(money(w.wire_fees))} |\n| עלות רכישת לקוח (₪2,500) | ${bdi(money(w.cac))} |\n| תפעול להזמנה (₪1,200) | ${bdi(money(w.ops))} |\n| מע״מ על המרווח (18%, תרחיש שמרני, לאישור רו״ח) | ${bdi(money(w.vat_on_margin_conservative))} |\n| **תרומה נטו** | **${bdi(money(w.net_contribution_usd))} = ${bdi(ils(w.net_contribution_ils))} (${w.net_contribution_pct_of_sell}%)** |`; })();

const dmcTable = `| חבילה | חודש | רכיבים במחיר ציבורי | רכיבים ב-NET ‎−20%‎ | חבילת DMC (NET + 15%, רכב ב-$300 ליום) | נתח הלינה מהעלות |\n|---|---|---|---|---|---|\n` +
  S.dmc.map((d) => `| ${TN[d.tier]} | ${d.month} | ${bdi(money(d.components_at_rack))} | ${bdi(money(d.components_at_net20))} | ${bdi(money(d.dmc_package_modelled))} | ${d.lodging_share_pct}% |`).join('\n');

const o = S.ours;
const compTable = `| מתחרה | חבילה | מחיר לאדם, בלי טיסות | בסיס | מספר בקובץ |\n|---|---|---|---|---|\n` + S.competitors.map((c) => `| ${c.op} | ${c.pkg} | ${bdi(money(c.pp))} | ${c.basis} | ${c.ref} |`).join('\n');
const oursTable = `| חבילה | מרווח 12%, מחיר ציבורי | מרווח 12%, NET משוער | מרווח 20%, מחיר ציבורי | המתחרים הקרובים ביותר |\n|---|---|---|---|---|\n` +
  [['luxury', 'Tanda Afrika ‏$16.9k, Scott Dunn ‏$21.6k (פרטי)'], ['signature', 'The Luxury Africa luxury ‏$10.7k, Bald Eagle ‏$10.2k, Thomson ‏$13.2–14.3k'], ['icons', 'Tanda ‏$16.9k, Scott Dunn ‏$21.6k, Micato ‏$21.9–25k'], ['smart', 'The Luxury Africa luxury ‏$10.7k, Bald Eagle ‏$10.2k'], ['ultra', 'Scott Dunn ‏$21.6k, Micato ‏$21.9–25k']]
    .map(([t, c]) => `| ${TN[t]} | ${bdi(money(`${o[t].min}–${o[t].max}`))} | ${bdi(money(`${o[t].minNet}–${o[t].maxNet}`))} | ${bdi(money(`${o[t].min20}–${o[t].max20}`))} | ${c} |`).join('\n');
const amTable = `| חבילה | חודש | החלפה | לודג׳ים | מחיר לזוג כולל טיסות | עלות Land |\n|---|---|---|---|---|---|\n` + S.aprilMay.map((a) => `| ${TN[a.tier]} | ${a.month} | ${a.substitutions.replace(/ is closed in this month → priced with /g, ' ← סגור, הוחלף ב: ')} | ${a.lodges} | ${bdi(ils(a.sell_ils_couple))} | ${bdi(money(a.land_cost_usd))} |`).join('\n');

let T = fs.readFileSync(path.join(H, 'REPORT.template.md'), 'utf8');
const map = { TOP30: topTable, EVIDENCE: evidence, TARGET: targetTable, PPPN: pppnTable, DMC: dmcTable, COMP: compTable, OURS: oursTable, AM: amTable, WF_DETAIL: wfDetail,
  WF_SIG_AUG: wfTable('signature', 'Aug'), WF_SIG_FEB: wfTable('signature', 'Feb'), FLOOR: money(tgt.floor_non_lodging_usd_per_couple), PPPN11: money(tgt.lodging_budget_pppn_at_11k), PPPN13: money(tgt.lodging_budget_pppn_at_13k) };
for (const t of ['luxury', 'signature', 'icons', 'smart', 'ultra']) { map['SEASON_' + t] = seasonTable(t); map['STAYS_' + t] = stays(t); }
T = T.replace(/\{\{(\w+)\}\}/g, (_, key) => { if (!(key in map)) throw new Error('missing ' + key); return map[key]; });
fs.writeFileSync(path.join(H, 'COMMERCIAL-REPORT-PHASE2.md'), T);
console.log('report written', T.length, 'chars');
