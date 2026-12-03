// NYIKARA branded quote / proposal → PDF.  Usage: node make-quote.js quote.json [out.pdf]
// Price is printed ONLY when price.verified && owner_approved && valid_until >= today. Otherwise the PDF is a
// "proposal – price on verification" with a DRAFT watermark. No passport or card data is ever read or printed.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const Q = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'sample-quote.json'), 'utf8'));
const out = process.argv[3] || path.join(__dirname, 'out', `${Q.quote_id}-v${Q.version}-${Q.lang}.pdf`);
const J = JSON.parse(fs.readFileSync(path.join(ROOT, '04-Packages/catalog/itineraries.json'), 'utf8')).find(j => j.id === Q.journey);
if (!J) throw new Error('Unknown journey ' + Q.journey);
if (!J.tiers.includes(Q.tier)) throw new Error(`Tier ${Q.tier} not offered on ${J.id}`);
const he = Q.lang === 'he', t = (a, b) => he ? a : b;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = new Date().toISOString().slice(0, 10);
const priced = !!(Q.price && Q.price.verified && Q.owner_approved && Q.valid_until >= today && Q.price.total_ils > 0);
const ils = n => '₪' + Math.round(n).toLocaleString('en-US');
const pax = Q.travellers.adults + (Q.travellers.children || 0);
const lodges = J.lodge_options[Q.tier].map(s => `<tr><td>${esc(s.lodges.join(' / '))}</td><td class="n">${s.nights}</td></tr>`).join('');
const days = J.day_by_day.map(d => `<li><b>${t('יום', 'Day')} ${d.day}</b> ${esc(d[Q.lang])}</li>`).join('');
const priceBlock = priced
  ? `<div class="price"><div><span>${t('מחיר כולל', 'Total price')}</span><strong>${ils(Q.price.total_ils)}</strong></div>
     <div><span>${t('לאדם', 'Per person')}</span><strong>${ils(Q.price.total_ils / pax)}</strong></div>
     <p>${esc(Q.price.basis)}</p>
     <p>${t('לוח תשלומים', 'Payment schedule')}: ${Q.payment_schedule_pct.map((p, i) => `${p}% ${i === 0 ? t('עם אישור ההזמנה', 'on confirmation') : t('עד 60 יום לפני היציאה', 'by 60 days before departure')}`).join(' · ')}</p></div>`
  : `<div class="price pending"><strong>${t('המחיר יימסר לאחר אימות', 'Price on verification')}</strong>
     <p>${t('אנחנו מבקשים מחירים וזמינות בכתב מהלודג׳ים ומספק הקרקע לתאריכים שלכם. רק אחרי אישור בכתב נמסור מחיר סופי ומחייב.', 'We are requesting written rates and availability from the lodges and ground operator for your dates. A final, binding price follows only after written confirmation.')}</p></div>`;
const html = `<!doctype html><html lang="${Q.lang}" dir="${he ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Frank+Ruhl+Libre:wght@400;500&family=Heebo:wght@400;500&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:16mm 15mm}
:root{--green:#173726;--gold:#b8914f;--paper:#f7f2e8;--ink:#18211b;--muted:#4f5a51;--line:#d6c9ad}
body{font:10.5pt/1.55 Heebo,Arial,sans-serif;color:var(--ink);margin:0}
h1,h2{font-family:'Frank Ruhl Libre','Cormorant Garamond',Georgia,serif;font-weight:500;color:var(--green);margin:0}
.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid var(--gold);padding-bottom:8px}
.brand{font:500 22pt 'Cormorant Garamond',Georgia,serif;letter-spacing:.18em;color:var(--green)}
.meta{font-size:9pt;color:var(--muted);text-align:end}
h1{font-size:21pt;margin:16px 0 4px}.pitch{color:var(--muted);margin:0 0 12px}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;background:var(--paper);padding:10px;border-radius:4px;font-size:9.5pt}
.facts b{display:block;color:var(--green)}
h2{font-size:13pt;margin:18px 0 6px;border-bottom:1px solid var(--line);padding-bottom:3px}
table{width:100%;border-collapse:collapse;font-size:9.5pt}td{padding:4px 0;border-bottom:1px solid #eee}.n{text-align:center;width:50px}
ol{list-style:none;padding:0;margin:0}ol li{margin:0 0 5px}ol b{color:var(--gold);margin-inline-end:6px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:18px}.cols ul{margin:0;padding-inline-start:16px;font-size:9.5pt}
.price{border:1px solid var(--gold);padding:12px;margin-top:16px;border-radius:4px}.price div{display:inline-block;margin-inline-end:30px}
.price span{display:block;font-size:9pt;color:var(--muted)}.price strong{font-size:16pt;color:var(--green)}
.price.pending strong{font-size:13pt}
.fine{font-size:8pt;color:var(--muted);margin-top:14px;border-top:1px solid var(--line);padding-top:6px}
.wm{position:fixed;top:40%;left:0;right:0;text-align:center;font-size:70pt;color:rgba(184,145,79,.12);transform:rotate(-24deg);font-family:Georgia,serif}
.note{font-style:italic;margin:6px 0 0}
</style></head><body>
${priced ? '' : `<div class="wm">${t('טיוטה', 'DRAFT')}</div>`}
<div class="top"><div class="brand">NYIKARA</div><div class="meta">${t('הצעה', 'Proposal')} ${esc(Q.quote_id)} · v${Q.version}<br>${t('תאריך', 'Date')} ${esc(Q.date)} · ${t('בתוקף עד', 'Valid until')} ${esc(Q.valid_until)}</div></div>
<h1>${esc(J.title[Q.lang])}</h1><p class="pitch">${esc(J.pitch[Q.lang])}</p>
<div class="facts"><div><b>${t('עבור', 'For')}</b>${esc(Q.client)}</div><div><b>${t('מטיילים', 'Travellers')}</b>${Q.travellers.adults} ${t('מבוגרים', 'adults')}${Q.travellers.children ? ` + ${Q.travellers.children} ${t('ילדים', 'children')}` : ''}</div>
<div><b>${t('תאריכים', 'Dates')}</b>${esc(Q.travel_dates)}</div><div><b>${t('רמה', 'Level')}</b>${esc(J.tier_labels[Q.tier][Q.lang])}</div></div>
${Q.personal_note ? `<p class="note">${esc(Q.personal_note)}</p>` : ''}
<h2>${t('לינה', 'Where you stay')}</h2><table><tr><td><b>${t('לודג׳', 'Lodge')}</b></td><td class="n"><b>${t('לילות', 'Nights')}</b></td></tr>${lodges}</table>
<p style="font-size:8.5pt;color:var(--muted)">${t('הלודג׳ים כפופים לזמינות. אם לודג׳ לא זמין נציע חלופה באותה רמה לאישורכם.', 'Lodges are subject to availability; if one is unavailable we propose an equivalent for your approval.')}</p>
<h2>${t('יום אחר יום', 'Day by day')}</h2><ol>${days}</ol>
<div class="cols"><div><h2>${t('כלול', 'Included')}</h2><ul>${J.included[Q.lang].map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
<div><h2>${t('לא כלול', 'Not included')}</h2><ul>${J.excluded[Q.lang].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
${Q.flights ? `<p style="font-size:9pt">${t('טיסות', 'Flights')}: ${esc(Q.flights)}</p>` : ''}</div></div>
${priceBlock}
<div class="fine">${t('ההצעה כפופה לזמינות בעת האישור ולתנאי הביטול של הספקים, שיצורפו בכתב להצעה הסופית. ביטוח נסיעות רפואי וביטול הוא חובה. דרישות כניסה ובריאות: לפי האתרים הרשמיים בזמן הנסיעה. מסמך זה אינו חשבונית ואינו אישור הזמנה.',
  'Subject to availability at confirmation and to supplier cancellation terms, which are attached in writing to the final quote. Medical and cancellation insurance is mandatory. Entry and health rules: per official sources at time of travel. This document is not an invoice or a booking confirmation.')}</div>
</body></html>`;
(async () => {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out.replace(/\.pdf$/, '.html'), html);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(html, { waitUntil: 'networkidle' }).catch(() => p.setContent(html));
  await p.pdf({ path: out, format: 'A4', printBackground: true });
  await b.close(); console.log((priced ? 'PRICED ' : 'NO PRICE (not verified/approved) ') + out);
})();
