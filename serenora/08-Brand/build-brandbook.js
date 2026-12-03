// Brand book: one self-contained HTML page (all SVG inline). Run: node build-brandbook.js
const fs = require('fs');
const { seal } = require('../09-Website/src/templates');
const { scenes } = require('../09-Website/src/art');
const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const sav = uri(scenes.savanna()), znz = uri(scenes.zanzibar()), cra = uri(scenes.crater()), bal = uri(scenes.balloon());
const icons = {
  Route: '<path d="M4 18c4 0 4-6 8-6s4 6 8 6"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/>',
  Lodge: '<path d="M3 19h18M5 19V11l7-5 7 5v8M10 19v-5h4v5"/>',
  Flight: '<path d="M3 14l18-6-5 11-3-5-5-1z"/>',
  Balloon: '<path d="M12 3a6 6 0 0 1 6 6c0 4-4 7-6 8-2-1-6-4-6-8a6 6 0 0 1 6-6zM10 17l1 3h2l1-3"/>',
  Guide: '<circle cx="12" cy="7" r="3"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>',
  Shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  Calendar: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  Wave: '<path d="M3 15c3-3 6 3 9 0s6 3 9 0M3 19c3-3 6 3 9 0s6 3 9 0"/>',
};
const icon = (p) => `<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const sw = [['Acacia Green', '#173726', '#fff'], ['Night', '#0D1F16', '#fff'], ['Savanna Gold', '#B8914F', '#111'], ['Gold Ink', '#8A6A30', '#fff'], ['Sand', '#E8DCC4', '#111'], ['Ivory Paper', '#F7F2E8', '#111'], ['Ink', '#18211B', '#fff'], ['Lagoon', '#5FB3AD', '#111']];
const html = `<title>NYIKARA Brand Book</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Frank+Ruhl+Libre:wght@400;500&family=Heebo:wght@400;500&display=swap" rel="stylesheet">
<style>
/* VOICE occasion: hushed luxury brand reference
   IDEA a printed brand folio for a safari house: plates, swatches, specimen sheets
   PICTURE the illustrated savanna scene as the cover plate, with the seal over it
   COLOUR acacia green ground, ivory paper, savanna gold accent
   TYPE Cormorant Garamond / Frank Ruhl Libre + Heebo
   LAYOUT full-bleed cover; below, numbered editorial sections with specimens in grids */
:root{--g:#173726;--n:#0d1f16;--gold:#b8914f;--gi:#8a6a30;--sand:#e8dcc4;--paper:#f7f2e8;--ink:#18211b;--mut:#55605a;--rule:#d6c9ad;--bg:var(--paper);--tx:var(--ink);--card:#fffdf8}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#0f1d16;--tx:#efe8da;--mut:#b9b5a6;--rule:#2d4536;--card:#14271d;--gi:#d2b077}}
:root[data-theme=dark]{--bg:#0f1d16;--tx:#efe8da;--mut:#b9b5a6;--rule:#2d4536;--card:#14271d;--gi:#d2b077}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--tx);font:400 16px/1.6 Heebo,system-ui,sans-serif}
.w{max-width:1240px;margin:auto;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}
h1,h2,h3{font-family:"Cormorant Garamond","Frank Ruhl Libre",Georgia,serif;font-weight:500;line-height:1.08;margin:0 0 .4em}
h2{font-size:clamp(32px,4vw,48px)}h3{font-size:24px}
.cover{position:relative;min-height:min(92svh,860px);display:grid;align-items:end;color:#f6efe1;background:#173726 url("${sav}") center bottom/cover no-repeat}
.cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,18,12,.55),rgba(8,18,12,0) 45%,rgba(8,18,12,.6))}
.cover .w{position:relative;z-index:1;padding-block:120px 64px;width:100%}
.mark{display:flex;align-items:center;gap:18px;font-family:"Cormorant Garamond",serif;font-size:clamp(40px,7vw,88px);letter-spacing:.32em}
.mark svg{width:clamp(56px,8vw,96px);height:auto}
.cover p{font-family:"Cormorant Garamond",serif;font-style:italic;font-size:clamp(20px,2.2vw,28px);color:#e9dcc0;margin:.4em 0 0}
section{padding-block:72px;border-top:1px solid var(--rule)}
.num{font-family:"Cormorant Garamond",serif;color:var(--gi);font-size:20px;font-style:italic}
.grid{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}
.card{background:var(--card);border:1px solid var(--rule);padding:22px}
.sw{height:120px;display:flex;align-items:end;padding:12px;font-size:14px}
.logo-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:20px}
.logo-row>div{display:grid;place-items:center;min-height:180px;padding:24px}
.wm{display:flex;align-items:center;gap:14px;font-family:"Cormorant Garamond",serif;font-size:34px;letter-spacing:.32em}.wm svg{width:44px;height:44px}.logo-row .wm{font-size:clamp(18px,2vw,26px);letter-spacing:.26em}
.spec{font-family:"Cormorant Garamond",serif;font-size:clamp(40px,6vw,72px);line-height:1}
.hespec{font-family:"Frank Ruhl Libre",serif;font-size:clamp(36px,5vw,60px);line-height:1.1}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px}@media(max-width:800px){.two{grid-template-columns:minmax(0,1fr)}}
table{width:100%;border-collapse:collapse;font-size:15px}td,th{padding:10px;border-bottom:1px solid var(--rule);text-align:start;vertical-align:top}
.bc{aspect-ratio:85/55;width:100%;max-width:400px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 18px 40px -26px rgba(0,0,0,.6)}
.sig{font-size:14px;border-inline-start:2px solid var(--gold);padding-inline-start:14px;line-height:1.5}
.quote{background:#fffdf8;color:#18211b;border:1px solid #d6c9ad;max-width:820px;padding:36px}
.quote table td,.quote table th{border-color:#e4dac4}
.social{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:20px}
.post{aspect-ratio:4/5;position:relative;overflow:hidden;color:#f6efe1;display:flex;flex-direction:column;justify-content:flex-end;padding:22px;background-size:cover;background-position:center bottom}
.post::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,18,12,0) 40%,rgba(8,18,12,.75))}.post>*{position:relative}
.post h4{font:500 26px/1.1 "Cormorant Garamond",serif;margin:0}
.tag{display:inline-block;border:1px solid var(--rule);border-radius:20px;padding:2px 10px;font-size:13px;color:var(--mut)}
.do li::marker{color:#2f7a4a}.dont li::marker{color:#a5432c}
.icons{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:14px}.icons div{display:grid;justify-items:center;gap:6px;padding:18px;border:1px solid var(--rule);font-size:13px;color:var(--gi)}
</style>
<header class="cover"><div class="w"><div class="mark">${seal('#d2b077')}<span>NYIKARA</span></div><p>The quiet art of the private safari · <span lang="he" style="font-family:'Frank Ruhl Libre';font-style:normal">האמנות השקטה של הספארי הפרטי</span></p><p style="font:14px Heebo;font-style:normal;margin-top:24px;color:#d8cdb4">Brand book · draft v1 · 3 December 2026 · name subject to trademark clearance</p></div></header>
<main class="w">
<section><span class="num">01</span><h2>Name &amp; idea</h2><div class="two"><div><p><b>NYIKARA</b> comes from the Swahili <i>nyika</i>, “open plain” or “the bush”. It sounds the same in Hebrew (ניקארה) and English, carries no unwanted meaning, and is not tied to one country. nyikara.com was available on 3 December 2026 (not yet purchased).</p><p>The idea is the <b>private expedition folio</b>: illustrated plates, field notes and a cartographer’s route. Quiet, exact and warm.</p></div><div class="card"><h3>Why not SERENORA</h3><p style="color:var(--mut)">An active UK company, Serenora Travel Ltd, operates in travel, and serenora.com has been registered since 2009. The risk of confusion is high. 58 names were screened (see NAME-DECISION.md).</p></div></div></section>
<section><span class="num">02</span><h2>Logo &amp; symbol</h2><p style="color:var(--mut)">The <b>horizon seal</b>: a double ring, a low horizon, a rising sun and an acacia crown. Keep clear space equal to the ring’s width on every side. The smallest use is 16px for the symbol and 120px wide for the wordmark lockup.</p>
<div class="logo-row"><div style="background:#173726;color:#efe8da"><div class="wm">${seal('#d2b077')}<span>NYIKARA</span></div></div><div style="background:#f7f2e8;color:#173726;border:1px solid #d6c9ad"><div class="wm">${seal('#173726')}<span>NYIKARA</span></div></div><div style="background:#0d1f16;color:#d2b077"><div style="width:120px">${seal('#d2b077')}</div></div><div style="background:#b8914f;color:#16110a"><div class="wm" style="font-size:26px">${seal('#16110a')}<span>NYIKARA</span></div></div></div>
<ul class="dont" style="margin-top:20px"><li>Do not stretch it, add shadows, recolour it outside the palette, or place it on busy imagery without the gradient overlay.</li></ul></section>
<section><span class="num">03</span><h2>Colour</h2><div class="grid">${sw.map(([n, h, t]) => `<div class="card" style="padding:0"><div class="sw" style="background:${h};color:${t}">${h}</div><div style="padding:12px 14px"><b>${n}</b></div></div>`).join('')}</div>
<p style="color:var(--mut);margin-top:18px">Proportion: 60% paper or sand, 30% green or night, under 10% gold. Use Gold Ink (#8A6A30) for gold text on light grounds to keep WCAG AA contrast. Use Savanna Gold for fills and buttons only.</p></section>
<section><span class="num">04</span><h2>Typography</h2><div class="two"><div class="card"><div class="spec">Cormorant Garamond</div><p style="color:var(--mut)">Display, English. 500 for headlines, italic for kickers.</p><div class="hespec" lang="he" dir="rtl">פרנק ריהל ליברה</div><p style="color:var(--mut)">Display, Hebrew: Frank Ruhl Libre.</p></div><div class="card"><div style="font:500 32px Heebo">Heebo</div><p>Text face for Hebrew and English: 16–17px, line-height 1.65. Labels use sentence case. Never set body text below 13px.</p><p lang="he" dir="rtl" style="font-family:Heebo">טקסט רץ בעברית ב־Heebo, משקל 400, גודל 17.</p></div></div></section>
<section><span class="num">05</span><h2>Imagery</h2><div class="two"><div><p>Cinematic, golden-hour and quiet. Show <b>details, not clichés</b>: the dust on a Land Cruiser, a lantern on a table, a herd at the horizon. Until lodges grant image rights, the site uses only our <b>original illustrated plates</b> (below), never stock or lodge photos.</p><ul class="do"><li>Real photography only with a written licence.</li><li>Every illustration of a lodge is captioned “illustration, not the property”.</li></ul></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><img alt="Illustration: Zanzibar dhow" src="${znz}" style="width:100%;aspect-ratio:1;object-fit:cover"><img alt="Illustration: Ngorongoro crater" src="${cra}" style="width:100%;aspect-ratio:1;object-fit:cover"><img alt="Illustration: balloon over the Serengeti" src="${bal}" style="width:100%;aspect-ratio:2/1;object-fit:cover;grid-column:span 2"></div></div></section>
<section><span class="num">06</span><h2>Voice</h2><div class="two"><table><tr><th>We say</th><th>We never say</th></tr><tr><td>“A private vehicle, used only by you.”</td><td>“An unforgettable, once-in-a-lifetime experience!”</td></tr><tr><td>“From ₪95,000 per couple, indicative.”</td><td>“Best prices guaranteed.”</td></tr><tr><td>“Lodges we are evaluating.”</td><td>“Our exclusive partners.” (before a contract exists)</td></tr><tr><td>“We plan few journeys a year.”</td><td>“Over 20 years of experience.” (untrue)</td></tr></table><div class="card"><h3>Slogan</h3><p style="font:italic 28px/1.2 'Cormorant Garamond',serif">The quiet art of the private safari.</p><p lang="he" dir="rtl" style="font:26px/1.3 'Frank Ruhl Libre',serif">האמנות השקטה של הספארי הפרטי.</p><p style="color:var(--mut)">Alternatives: “Your Tanzania, privately.” · “Where the plains open.”</p></div></div></section>
<section><span class="num">07</span><h2>Icons</h2><p style="color:var(--mut)">1.4px line, rounded joins, on a 24px grid.</p><div class="icons">${Object.entries(icons).map(([n, p]) => `<div>${icon(p)}<span>${n}</span></div>`).join('')}</div></section>
<section><span class="num">08</span><h2>Business card &amp; email signature</h2><div class="two"><div style="display:grid;gap:18px"><div class="bc" style="background:#173726;color:#efe8da"><div style="width:44px">${seal('#d2b077')}</div><div><div style="font:500 22px 'Cormorant Garamond';letter-spacing:.28em">NYIKARA</div><div style="font-size:12px;color:#c7c3b2">The quiet art of the private safari</div></div></div><div class="bc" style="background:#f7f2e8;color:#18211b;border:1px solid #d6c9ad"><div><div style="font:500 20px 'Cormorant Garamond'">[Founder name]</div><div style="font-size:12px;color:#55605a">Founder · Safari planner</div></div><div style="font-size:12px;line-height:1.6">[phone]<br>[name]@nyikara.com<br>nyikara.com</div></div></div>
<div class="card"><p class="tag">Email signature</p><div class="sig" style="margin-top:14px"><b style="font-family:'Cormorant Garamond';font-size:19px">[Founder name]</b><br>Founder · NYIKARA<br><span style="color:var(--mut)">Private luxury safari · Tanzania &amp; Zanzibar</span><br>[phone] · nyikara.com</div><p style="font-size:13px;color:var(--mut);margin-top:18px">Plain text and one 1px gold rule, with no images, so it renders in every client.</p></div></div></section>
<section id="quote"><span class="num">09</span><h2>Quote template</h2><div class="quote"><div style="display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap"><div class="wm" style="font-size:22px;color:#173726">${seal('#173726').replace('<svg', '<svg style="width:34px;height:34px"')}<span>NYIKARA</span></div><div style="font-size:13px;color:#55605a;text-align:end">Proposal Q-2027-0001 · v1<br>Issued 3 Dec 2026 · valid 14 days</div></div>
<h3 style="margin-top:24px;color:#173726">The flagship · Luxury · August 2027</h3><p style="color:#55605a">Prepared for [names] · 2 adults · 12 days / 11 nights · SAMPLE</p>
<table><tr><th>Component</th><th>Supplier</th><th>Basis</th><th>Status</th></tr><tr><td>Arusha · 1N</td><td>Arusha Coffee Lodge</td><td>B&amp;B</td><td>Awaiting written confirmation</td></tr><tr><td>Tarangire · 2N</td><td>Tarangire Treetops</td><td>Game package</td><td>Awaiting</td></tr><tr><td>Ngorongoro · 2N</td><td>The Manor</td><td>Game package</td><td>Awaiting</td></tr><tr><td>Serengeti north · 3N</td><td>Serengeti Migration Camp</td><td>Full board</td><td>Awaiting</td></tr><tr><td>Zanzibar · 3N</td><td>Zuri Zanzibar</td><td>Half board</td><td>Awaiting</td></tr><tr><td>Flights, guide &amp; vehicle, fees, balloon</td><td>Various</td><td>As itinerary</td><td>Awaiting</td></tr></table>
<p style="font:500 30px 'Cormorant Garamond';color:#173726;margin:20px 0 4px">Total ₪[amount] for 2 travellers</p><p style="font-size:13px;color:#55605a">Deposit [x]% on confirmation · balance 60 days before travel · cancellation terms follow each supplier’s terms (attached) · subject to availability · not included: travel insurance, gratuities, premium drinks.</p></div></section>
<section><span class="num">10</span><h2>Catalog &amp; social templates</h2><div class="social"><div class="post" style="background-image:url('${sav}')"><span class="tag" style="color:#efe8da;border-color:#efe8da88">Catalog cover</span><h4>The Flagship Journey 2027</h4><small>NYIKARA · Tanzania &amp; Zanzibar</small></div><div class="post" style="background-image:url('${bal}')"><span class="tag" style="color:#efe8da;border-color:#efe8da88">Post · Moment</span><h4>Sunrise from a thousand feet</h4><small>Balloon flights are included at both levels</small></div><div class="post" style="background:#173726"><span class="tag" style="color:#d2b077;border-color:#d2b07788">Post · Fact</span><h4 style="font-size:46px;color:#d2b077">US$44</h4><small>Tanzania’s mandatory inbound insurance, from 1 Oct 2026. We arrange it.</small></div><div class="post" style="background-image:url('${znz}')"><span class="tag" style="color:#efe8da;border-color:#efe8da88">Story · 9:16 crop</span><h4>From the bush to the ocean</h4><small>nyikara.com</small></div></div></section>
</main>
<footer class="w" style="padding-block:40px;color:var(--mut);font-size:13px;border-top:1px solid var(--rule)">NYIKARA brand book, draft. All artwork is original. Fonts: Google Fonts (OFL). Trademark clearance pending.</footer>`;
fs.writeFileSync('brand-book.html', html); console.log('brand-book.html', Math.round(html.length / 1024) + 'KB');
