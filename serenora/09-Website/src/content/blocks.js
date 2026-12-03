// Reusable page sections. Each one takes the language and returns HTML.
'use strict';
const S = require('./shared');
const { href } = require('../templates');

const x = (lang) => (he, en) => (lang === 'he' ? he : en);
const plate = (scene, caption = '', cls = '') => `<figure class="plate ${cls}"><img src="../assets/scenes/${scene}.svg" alt="" loading="lazy" width="1600" height="900">${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
const ticks = (items, cls = 'ticks') => `<ul class="list-clean ${cls}">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

function itinerary(lang, limit) {
  const days = S.itinerary[lang].slice(0, limit || 12);
  return `<ol class="days list-clean">${days.map(([d, h, p, stay]) => `<li class="day"><div class="when">${d.replace(/\D+/, '')}</div><div><h3>${h}</h3><p>${p}</p>${stay ? `<div class="stay">${stay}</div>` : ''}</div></li>`).join('')}</ol>`;
}

function routeMap(lang) {
  const t = x(lang);
  const pts = S.stops;
  const path = 'M735,395 L650,420 L615,560 L470,455 L330,330';
  return `<div class="map-wrap" data-map>
  <div class="map" role="img" aria-label="${t('מפה סכמטית של המסלול, לא בקנה מידה', 'Schematic route map, not to scale')}">
   <svg viewBox="0 0 1000 1000" aria-hidden="true">
    <defs><pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v14" stroke="#cdbf9f" stroke-width="1"/></pattern></defs>
    <rect width="1000" height="1000" fill="#ece3cf"/>
    <path d="M120 120 C 260 60, 420 170, 400 300 C 380 420, 240 460, 160 420 C 80 380, 40 200, 120 120Z" fill="#d9cfa9" opacity=".7"/>
    <path d="M410 400 C 450 370, 520 380, 530 440 C 540 500, 470 520, 430 500 C 400 480, 390 420, 410 400Z" fill="url(#hatch)" stroke="#a99a73" stroke-width="1.5"/>
    <path d="M560 520 C 600 480, 680 500, 690 570 C 700 640, 620 660, 580 630 C 550 600, 540 550, 560 520Z" fill="#d9cfa9" opacity=".7"/>
    <path d="M1000 600 C 930 640, 900 700, 870 760 C 840 830, 860 920, 880 1000 L1000 1000Z" fill="#bcd7cf"/>
    <path d="M884 820 c 20 -16 48 -8 50 22 c 2 34 -28 58 -46 46 c -14 -10 -20 -50 -4 -68Z" fill="#d9cfa9" stroke="#a99a73"/>
    <circle cx="760" cy="350" r="26" fill="none" stroke="#a99a73" stroke-dasharray="3 5"/><text x="790" y="330" font-size="20" fill="#6f6448" font-family="Georgia">${t('קילימנג׳רו', 'Kilimanjaro')}</text>
    <text x="150" y="250" font-size="22" fill="#6f6448" font-family="Georgia" font-style="italic">Serengeti</text>
    <text x="930" y="660" font-size="20" fill="#4d7d75" font-family="Georgia" font-style="italic" text-anchor="end">${t('האוקיינוס ההודי', 'Indian Ocean')}</text>
    <path d="${path}" fill="none" stroke="#173726" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M330,330 C 600 420, 820 620, 905 860" fill="none" stroke="#b8914f" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
    <path d="M900 980 C 600 900, 200 900, 60 1000" fill="none" stroke="#173726" stroke-width="0"/>
    ${pts.map((p, i) => `<g class="pin" data-stop="${i}" transform="translate(${p.x} ${p.y})"><circle r="17" fill="#173726"/><circle r="17" fill="none" stroke="#f6efe1" stroke-width="2"/><text y="6" text-anchor="middle" font-size="17" fill="#f6efe1" font-family="Georgia">${i + 1}</text></g>`).join('')}
    <g transform="translate(60 930)"><path d="M0 0h40" stroke="#173726" stroke-width="3"/><text x="50" y="6" font-size="18" fill="#4f5a51">${t('בדרכים, עם המדריך שלכם', 'By road, with your guide')}</text><path d="M330 0h40" stroke="#b8914f" stroke-width="3" stroke-dasharray="2 8"/><text x="380" y="6" font-size="18" fill="#4f5a51">${t('טיסה פנימית', 'Light aircraft')}</text></g>
   </svg>
  </div>
  <ol class="stops">${pts.map((p, i) => `<li data-stop="${i}" tabindex="0"><div><b>${p[lang][0]}</b><span>${p[lang][1]}</span></div></li>`).join('')}</ol>
 </div>`;
}

function seasonGuide(lang) {
  const t = x(lang); const st = S.seasonText[lang];
  return `<div class="season" data-season>
  <div class="months" role="group" aria-label="${t('בחירת חודש', 'Choose a month')}">${st.months.map((m, i) => `<button type="button" data-m="${i + 1}" aria-pressed="${i === 7 ? 'true' : 'false'}">${m.slice(0, lang === 'he' ? 5 : 3)}<span class="bar" style="opacity:${S.seasons[i].herd / 6}"></span></button>`).join('')}</div>
  <p class="small muted">${t('הפס הזהוב מתחת לכל חודש מראה את עוצמת הצפייה בעדרים.', 'The gold bar under each month shows the strength of herd viewing.')}</p>
  <div class="season-card">
   <div><p class="kicker" data-s-zone></p><h3 data-s-month></h3><p data-s-note></p></div>
   <div>${st.labels.map((l, i) => `<div class="meter"><span>${l}</span><div class="track"><div class="fill" data-s-meter="${i}"></div></div></div>`).join('')}
   <p class="small muted">${t('מדדים איכותניים (1 עד 5), לפי ניסיון שטח מתועד ולוחות העונות של הלודג׳ים. רמת המחיר נגזרת ממחירון 2027 שלנו.', 'Qualitative scores (1 to 5) drawn from documented field patterns and lodge season calendars. The price level comes from our 2027 price book.')}</p></div>
  </div>
  <script type="application/json" data-season-data>${JSON.stringify({ seasons: S.seasons, text: st })}</script>
 </div>`;
}

function faqList(lang, items) {
  return `<div class="faq">${items.map(([q, a]) => `<details><summary>${q}</summary><div class="a"><p>${a}</p></div></details>`).join('')}</div>`;
}

function inclExcl(lang) {
  const t = x(lang);
  return `<div class="cols">
  <div><h3>${t('כלול במסע', 'Included')}</h3>${ticks(S.inclusions[lang])}</div>
  <div><h3>${t('לא כלול', 'Not included')}</h3>${ticks(S.exclusions[lang], 'ticks excl')}
   <p class="callout small">${t('ביטוח נסיעות נמכר רק דרך גורם בעל רישיון. אנחנו לא סוכני ביטוח.', 'Travel insurance is sold only through a licensed party. We are not insurance agents.')}</p></div>
 </div>`;
}

function cta(lang, title, text) {
  const t = x(lang);
  return `<section class="band green"><div class="wrap split" style="align-items:end">
  <div><p class="kicker">${t('השלב הבא', 'Next')}</p><h2>${title}</h2></div>
  <div><p>${text}</p><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px"><a class="btn" href="${href('plan')}">${t('בונים את המסע שלכם', 'Shape your journey')}</a><a class="btn ghost" href="${href('contact')}">${t('קביעת שיחת ייעוץ', 'Book a consultation')}</a></div></div>
 </div></section>`;
}

function tiers(lang, from) {
  const t = x(lang);
  const fmt = (n) => '₪' + Math.round(n / 1000) + t(' אלף', 'k');
  return `<div class="tiers">
  <article class="tier"><p class="kicker">Luxury</p><h3>${t('יוקרה שקטה, בלי ויתורים', 'Quiet luxury, nothing missing')}</h3>
   <p class="from num">${t('מ־', 'from ')}${fmt(from.luxury)} <span class="small muted">${t('לזוג', 'per couple')}</span></p>
   ${ticks(t(['לודג׳ים ומחנות אוהלים מהשורה הראשונה', 'אחוזת קפה בארושה ואחוזה ברמות נגורונגורו', 'מחנה בסרנגטי שנבחר לפי מיקום העדרים באותו חודש', 'ריזורט בוטיק על החוף בזנזיבר', 'טיסה בינלאומית במחלקת תיירים'],
     ['First-rate lodges and tented camps', 'A coffee estate in Arusha and a manor in the Ngorongoro highlands', 'A Serengeti camp chosen for where the herds are that month', 'A boutique beach resort in Zanzibar', 'International flights in economy']))}
   <a class="btn ghost" href="${href('luxury-safari')}">${t('לפרטי Luxury', 'Explore Luxury')}</a></article>
  <article class="tier ultra"><p class="kicker">Ultra Luxury</p><h3>${t('פרטיות מוחלטת, שטחים פרטיים', 'Absolute privacy, private land')}</h3>
   <p class="from num">${t('מ־', 'from ')}${fmt(from.ultra)} <span class="small muted">${t('לזוג', 'per couple')}</span></p>
   ${ticks(t(['לודג׳ים אייקוניים על שפת המכתש ובשטחי זיכיון פרטיים', 'ספארי רגלי וספארי לילה', 'אי פרטי באוקיינוס ההודי', 'ארוחת ערב פרטית בבוש', 'טיסה בינלאומית במחלקת עסקים'],
     ['Iconic lodges on the crater rim and in private concessions', 'Walking safaris and night drives', 'A private island in the Indian Ocean', 'A private bush dinner', 'International flights in business class']))}
   <a class="btn" href="${href('ultra-luxury-safari')}">${t('לפרטי Ultra Luxury', 'Explore Ultra Luxury')}</a></article>
 </div>
 <p class="small muted" style="margin-top:18px">${t('מחירים אינדיקטיביים לזוג, כולל טיסות מישראל, בחודש הזול בשנת 2027. החישוב מבוסס על מחירונים פומביים ועל הערכות, ואינו הצעת מחיר. מחיר סופי נקבע רק אחרי אישור זמינות ומחיר בכתב.', 'Indicative prices per couple, including flights from Israel, in the lowest-priced month of 2027. They are based on published rack rates and estimates and are not a quote. Final prices follow written availability and rates.')}</p>`;
}

function travellerCards(lang) {
  const t = x(lang);
  const c = [
    ['honeymoon-safari', 'zanzibar', t('ירח דבש', 'Honeymoon'), t('כדור פורח בזריחה, ארוחות פרטיות בבוש, ושלושה לילות של אוקיינוס בסוף.', 'Sunrise balloon, private bush dinners, then three nights by the ocean.')],
    ['family-safari', 'savanna', t('משפחות ובר/בת מצווה', 'Families & bar/bat mitzvah'), t('מסלול בקצב של ילדים, חדרים משפחתיים, ומסע שמתאים לחגוג בו גיל מצוות.', 'A pace built for children, family suites, and a journey fit for a coming-of-age celebration.')],
    ['private-safari', 'crater', t('קבוצות פרטיות קטנות', 'Small private groups'), t('חברים או משפחה מורחבת: רכבים ומדריכים צמודים, ומחנה שלם רק לכם לפי הצורך.', 'Friends or extended family, with dedicated vehicles and guides, and a whole camp to yourselves where it fits.')],
    ['safari-zanzibar', 'lodge', t('ספארי וזנזיבר', 'Safari & Zanzibar'), t('המסע המלא: מהסוואנה לחול הלבן, בטיסה ישירה אחת מהסרנגטי.', 'The full journey, from savanna to white sand in one direct flight from the Serengeti.')],
  ];
  return `<div class="cards four">${c.map(([s, sc, h, p]) => `<a class="card" href="${href(s)}">${plate(sc)}<div class="body"><h3>${h}</h3><p>${p}</p><span class="more">${S.ui[lang].more} ←</span></div></a>`.replace(' ←', lang === 'he' ? ' ←' : ' →')).join('')}</div>`;
}

function lodgeGallery(lang, lodges) {
  const t = x(lang);
  return `<div class="head-row"><h2>${t('איפה תישנו', 'Where you will stay')}</h2>
  <div class="gal-ctrl"><button type="button" data-gal="-1" aria-label="${t('הקודם', 'Previous')}">${lang === 'he' ? '→' : '←'}</button><button type="button" data-gal="1" aria-label="${t('הבא', 'Next')}">${lang === 'he' ? '←' : '→'}</button></div></div>
 <div class="gallery" data-gallery tabindex="0" aria-label="${t('גלריית לודג׳ים', 'Lodge gallery')}">${lodges.map((l) => `<article>${plate(l.scene, t('איור. לא תמונה של המקום', 'Illustration, not the property'))}<div style="padding-top:14px"><span class="tag">${l.area[lang]} · ${l.tier}</span><h3 style="margin-top:10px"><bdi>${l.name}</bdi></h3><p class="muted small">${l.blurb[lang]}</p></div></article>`).join('')}</div>
 <p class="small muted">${t('הלודג׳ים הם נכסים עצמאיים שאנחנו בוחנים. אזכורם אינו מעיד על שותפות, ושיבוץ סופי תלוי בזמינות.', 'These are independent properties we are evaluating. Naming them implies no partnership, and final placement depends on availability.')}</p>`;
}

module.exports = { x, plate, ticks, itinerary, routeMap, seasonGuide, faqList, inclExcl, cta, tiers, travellerCards, lodgeGallery };
