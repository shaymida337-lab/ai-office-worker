// Phase 3 pages: journey catalog (15 itineraries), one page per journey with an interactive route map,
// level comparison, lodge pages, market-range budget planner and a printable catalog (source of the PDF).
// NO NYIKARA PRICES: every journey shows "price after verified supplier quote".
'use strict';
const S = require('./shared');
const B = require('./blocks');
const { href, esc } = require('../templates');
const CAT = require('../../../04-Packages/catalog/itineraries.json');
const rates = require('../../../05-Pricing/engine/rates-2027.json');

const pages = {};
const TIERS = ['smart', 'signature', 'luxury', 'ultra'];
const TIER_NAME = { smart: 'Smart Luxury', signature: 'Signature', luxury: 'Classic Luxury', ultra: 'Ultra' };
const AREA = { arusha: ['ארושה', 'Arusha'], tarangire: ['טרנגירה', 'Tarangire'], ngorongoro: ['נגורונגורו', 'Ngorongoro'], serengeti: ['סרנגטי', 'Serengeti'], zanzibar: ['זנזיבר', 'Zanzibar'] };
const ZONE = { south: ['דרום · נדוטו', 'South · Ndutu'], central: ['מרכז · סרונרה', 'Central · Seronera'], west_central: ['מרכז־מערב', 'West-central'], north: ['צפון · נהר המארה', 'North · Mara River'], 'by-month': ['לפי מיקום העדרים בחודש', 'Where the herds are that month'] };
const AUD = { couples: ['זוגות', 'Couples'], 'first-safari': ['ספארי ראשון', 'First safari'], private: ['פרטי', 'Private'], honeymoon: ['ירח דבש', 'Honeymoon'], families: ['משפחות', 'Families'], 'bar-mitzvah': ['בר/בת מצווה', 'Bar/bat mitzvah'], migration: ['הנדידה', 'Migration'], photography: ['צילום', 'Photography'], 'safari-only': ['ספארי בלבד', 'Safari only'], ultra: ['Ultra', 'Ultra'], luxury: ['יוקרה', 'Luxury'], slow: ['קצב איטי', 'Slow pace'] };
const TYPE_SCENE = { safari: 'savanna', safari_beach: 'zanzibar', migration: 'migration' };
const lodgeSlug = (key) => 'lodge-' + key.replace(/_/g, '-');
const L = (lang) => (pair) => pair[lang === 'he' ? 0 : 1];
const monthsOf = (lang, ms) => ms.slice().sort((a, b) => a - b).map((m) => S.seasonText[lang].months[m - 1]).join(', ');
const priceNote = (lang) => B.x(lang)('המחיר יוצג רק אחרי אימות עלויות ספקים וזמינות לתאריכים שלכם. אנחנו לא מפרסמים מחירים שלא אומתו.', 'A price is shown only after supplier costs and availability are verified for your dates. We do not publish unverified prices.');
const lodgeKeysUsed = new Set();
for (const it of CAT) for (const t of it.tiers) for (const s of it.lodge_options[t]) {
  if (s.lodge_key !== 'by-month') lodgeKeysUsed.add(s.lodge_key);
  else { const v = rates.tiers[t].stays[s.area]; Object.values(v).forEach((k) => lodgeKeysUsed.add(k)); }
}

// ---------- Route map: real coordinates projected into a schematic panel ----------
function routeMap(lang, it) {
  const t = B.x(lang);
  // Square box around the route's points (with padding), so short safaris are not lost in empty space.
  const ptsAll = it.map.concat([{ lat: -3.07, lng: 37.35 }]);
  const lats = ptsAll.map((p) => p.lat), lngs = ptsAll.map((p) => p.lng);
  const span = Math.max(Math.max(...lngs) - Math.min(...lngs), Math.max(...lats) - Math.min(...lats)) * 1.3 + 0.6;
  const cx = (Math.max(...lngs) + Math.min(...lngs)) / 2, cy = (Math.max(...lats) + Math.min(...lats)) / 2;
  const box = { lng0: cx - span / 2, lng1: cx + span / 2, lat0: cy + span / 2, lat1: cy - span / 2 };
  const P = (p) => [Math.round(((p.lng - box.lng0) / (box.lng1 - box.lng0)) * 1000), Math.round(((p.lat - box.lat0) / (box.lat1 - box.lat0)) * 1000)];
  const poly = (arr) => arr.map(([la, ln], i) => { const [x, y] = P({ lat: la, lng: ln }); return (i ? 'L' : 'M') + x + ',' + y; }).join(' ');
  // Approximate public outlines: Indian Ocean coast (Kenya–Tanzania) and Lake Victoria's south-east shore.
  const ocean = poly([[2, 41.9], [-1, 41.5], [-2, 40.9], [-3, 40.15], [-4, 39.7], [-4.7, 39.2], [-5.5, 38.95], [-6.5, 39.0], [-7.5, 39.4], [-9, 39.6], [-9, 45], [2, 45]]) + ' Z';
  const lake = poly([[1, 30], [1, 34.1], [-0.4, 34.1], [-0.9, 34.15], [-1.4, 33.95], [-2.1, 33.85], [-2.5, 33.2], [-2.6, 32.7], [-3, 31], [1, 30]]) + ' Z';
  const zan = poly([[-5.72, 39.3], [-5.95, 39.22], [-6.2, 39.2], [-6.45, 39.47], [-6.3, 39.58], [-5.95, 39.4]]) + ' Z';
  const pts = it.map;
  const flightTo = (a, b) => b.id === 'zanzibar' || (a.id.startsWith('serengeti') && b.id === 'jro') || (b.id === 'serengeti_north' && a.id !== 'serengeti_north');
  let legs = '';
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = P(pts[i - 1]); const [x2, y2] = P(pts[i]);
    const fl = flightTo(pts[i - 1], pts[i]);
    legs += fl ? `<path d="M${x1},${y1} Q${(x1 + x2) / 2 + 60},${(y1 + y2) / 2 - 80} ${x2},${y2}" fill="none" stroke="#b8914f" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>` : `<path d="M${x1},${y1} L${x2},${y2}" fill="none" stroke="#173726" stroke-width="3" stroke-linecap="round"/>`;
  }
  // unique pins in visiting order
  const seen = new Map(); pts.forEach((p) => { if (!seen.has(p.id)) seen.set(p.id, p); });
  const pins = [...seen.values()];
  const [kx, ky] = P({ lat: -3.07, lng: 37.35 });
  const [ox, oy] = P({ lat: -4.6, lng: 40.2 });
  const [lx, ly] = P({ lat: -1.6, lng: 33.2 });
  return `<div class="map-wrap" data-map>
  <div class="map" role="img" aria-label="${t('מפת מסלול סכמטית לפי קואורדינטות אמיתיות, לא לניווט', 'Schematic route map from real coordinates, not for navigation')}">
   <svg viewBox="0 0 1000 1000" aria-hidden="true" direction="ltr">
    <rect width="1000" height="1000" fill="#ece3cf"/>
    <path d="${ocean}" fill="#bcd7cf"/><path d="${lake}" fill="#bcd7cf"/><path d="${zan}" fill="#d9cfa9" stroke="#a99a73"/>
    ${lx > 20 && ly > 20 && ly < 980 ? `<text x="${Math.min(lx, 900)}" y="${ly}" font-size="20" fill="#4d7d75" font-family="Georgia" font-style="italic" text-anchor="middle">${t('אגם ויקטוריה', 'Lake Victoria')}</text>` : ''}
    <circle cx="${kx}" cy="${ky}" r="24" fill="none" stroke="#a99a73" stroke-dasharray="3 5"/><text x="${kx + 30}" y="${ky - 18}" font-size="19" fill="#6f6448" font-family="Georgia">${t('קילימנג׳רו', 'Kilimanjaro')}</text>
    ${ox < 980 && oy < 980 ? `<text x="${Math.max(ox, 120)}" y="${oy}" font-size="20" fill="#4d7d75" font-family="Georgia" font-style="italic" text-anchor="middle">${t('האוקיינוס ההודי', 'Indian Ocean')}</text>` : ''}
    ${legs}
    ${pins.map((p, i) => { const [x, y] = P(p); return `<g class="pin" data-stop="${i}" transform="translate(${x} ${y})"><title>${esc(p[lang])}</title><circle r="17" fill="#173726"/><circle r="17" fill="none" stroke="#f6efe1" stroke-width="2"/><text y="6" text-anchor="middle" font-size="17" fill="#f6efe1" font-family="Georgia">${i + 1}</text></g>`; }).join('')}
    <rect x="20" y="925" width="660" height="50" fill="#ece3cf" opacity=".85"/><g transform="translate(40 950)"><path d="M0 0h40" stroke="#173726" stroke-width="3"/><text x="50" y="6" font-size="18" fill="#4f5a51">${t('בדרכים, עם המדריך', 'By road, with your guide')}</text><path d="M330 0h40" stroke="#b8914f" stroke-width="3" stroke-dasharray="2 8"/><text x="380" y="6" font-size="18" fill="#4f5a51">${t('טיסה פנימית', 'Light aircraft')}</text></g>
   </svg>
  </div>
  <ol class="stops">${pins.map((p, i) => { const segs = it.segments.filter((s) => p.id === s.area || (s.area === 'serengeti' && p.id === 'serengeti_' + (s.zone && s.zone !== 'central' ? s.zone : 'central'))); const n = segs.reduce((a, s) => a + s.nights, 0); return `<li data-stop="${i}" tabindex="0"><div><b>${esc(p[lang])}</b><span>${n ? n + ' ' + (n === 1 ? t('לילה', 'night') : t('לילות', 'nights')) : t('נחיתה / המראה', 'Arrival / departure')}</span></div></li>`; }).join('')}</ol>
 </div>`;
}

function lodgeTable(lang, it) {
  const t = B.x(lang); const l = L(lang);
  return `<div class="scroll"><table class="stack lodge-choice"><thead><tr><th>${t('אזור', 'Area')}</th>${it.tiers.map((k) => `<th>${TIER_NAME[k]}</th>`).join('')}</tr></thead><tbody>${it.segments.map((s, i) => `<tr><td data-l="${t('אזור', 'Area')}"><b>${l(AREA[s.area])}</b><br><span class="small muted">${s.nights} ${s.nights === 1 ? t('לילה', 'night') : t('לילות', 'nights')}${s.area === 'serengeti' ? ' · ' + l(ZONE[s.zone || 'by-month']) : ''}</span></td>${it.tiers.map((k) => { const o = it.lodge_options[k][i]; const keys = o.lodge_key === 'by-month' ? [...new Set(Object.values(rates.tiers[k].stays[s.area]))] : [o.lodge_key]; return `<td data-l="${TIER_NAME[k]}">${keys.map((key) => `<a href="${href(lodgeSlug(key))}"><bdi>${esc(rates.lodges[key].name.split(' – ')[0])}</bdi></a>`).join('<br>')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// ---------- Journey pages ----------
for (const it of CAT) {
  pages[it.slug] = (lang) => {
    const t = B.x(lang); const l = L(lang); const lk = lang === 'he' ? 'he' : 'en';
    return {
      title: it.title[lk], crumb: it.title[lk],
      description: `${it.pitch[lk]} ${t(`${it.days} ימים, ${it.nights} לילות. מסלול יום אחר יום, בחירת רמת לינה, מפה ועונות מומלצות.`, `${it.days} days, ${it.nights} nights. Day by day, lodge levels, map and best months.`)}`,
      scene: TYPE_SCENE[it.type] || 'savanna',
      hero: { short: true, kicker: `${it.days} ${t('ימים', 'days')} · ${it.nights} ${t('לילות', 'nights')} · ${it.audience.map((a) => l(AUD[a] || [a, a])).join(' · ')}`, title: it.title[lk], lede: it.pitch[lk],
        actions: `<a class="btn" href="${href('plan')}?j=${it.id}">${t('בקשת הצעה למסלול הזה', 'Request a proposal for this journey')}</a><a class="btn ghost" href="${href('contact')}">${t('שיחת ייעוץ', 'Book a consultation')}</a>` },
      tripLd: { name: it.title[lk], description: it.pitch[lk], touristType: it.audience, itinerary: { '@type': 'ItemList', itemListElement: it.map.filter((p, i, a) => a.findIndex((q) => q.id === p.id) === i).map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Place', name: p.en, geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng } } })) } },
      body: `<section class="band"><div class="wrap">
 <div class="facts"><div><b>${it.days}/${it.nights}</b><span>${t('ימים/לילות', 'days/nights')}</span></div><div><b>${monthsOf(lang, it.best_months)}</b><span>${t('חודשים מומלצים', 'Best months')}</span></div><div><b>${t('רכב פרטי', 'Private vehicle')}</b><span>${t(`עד ${it.vehicle_max_guests} מטיילים לרכב`, `up to ${it.vehicle_max_guests} guests per vehicle`)}</span></div><div><b>${t('מחיר', 'Price')}</b><span>${t('אחרי אימות ספקים', 'after supplier verification')}</span></div></div>
 ${it.notes ? `<p class="callout small">${it.notes[lk]}</p>` : ''}
</div></section>
<section class="band paper2"><div class="wrap"><h2>${t('המסלול על המפה', 'The route on the map')}</h2>${routeMap(lang, it)}</div></section>
<section class="band"><div class="wrap"><h2>${t('יום אחר יום', 'Day by day')}</h2><ol class="days list-clean">${it.day_by_day.map((d) => `<li class="day"><div class="when">${d.day}</div><div><p>${d[lk]}</p></div></li>`).join('')}</ol>
<p class="small muted">${t('המסלול הוא בסיס. אפשר לשנות סדר, להוסיף לילות או להחליף לודג׳.', 'The route is a starting point. Order, nights and lodges can all change.')}</p></div></section>
<section class="band paper2"><div class="wrap"><div class="head-row"><h2>${t('בוחרים רמת לינה', 'Choose your lodge level')}</h2><p><a href="${href('compare')}">${t('השוואת הרמות', 'Compare the levels')}</a></p></div>${lodgeTable(lang, it)}
<p class="small muted">${t('הלודג׳ים הם נכסים עצמאיים. אזכורם אינו מעיד על שותפות, והשיבוץ הסופי תלוי בזמינות ובסגירות עונתיות.', 'Lodges are independent properties. Naming them implies no partnership; final placement depends on availability and seasonal closures.')}</p></div></section>
<section class="band"><div class="wrap cols">
 <div><h3>${t('כלול', 'Included')}</h3>${B.ticks(it.included[lk])}</div>
 <div><h3>${t('לא כלול', 'Not included')}</h3>${B.ticks(it.excluded[lk], 'ticks excl')}</div>
</div></section>
<section class="band paper2"><div class="wrap split"><div><h2>${t('מחיר', 'Price')}</h2><p>${priceNote(lang)}</p></div><div><p>${t('כדי לקבל הצעה מאומתת: תאריכים, מספר מטיילים וגילאים, ורמת הלינה. אנחנו בודקים זמינות ומחיר בכתב מול הלודג׳ים והמפעילים, ורק אז שולחים הצעה.', 'For a verified proposal we need dates, travellers and ages, and the lodge level. We check written availability and rates with lodges and operators, and only then send a proposal.')}</p><a class="btn" href="${href('plan')}?j=${it.id}">${t('בקשת הצעה', 'Request a proposal')}</a></div></div></section>
${B.cta(lang, t('רוצים לשנות משהו?', 'Want to change something?'), t('כל מסלול נבנה מחדש סביבכם: אורך, קצב, רמה ותאריכים.', 'Every route is rebuilt around you: length, pace, level and dates.'))}`,
    };
  };
}

// ---------- Catalog ----------
pages.catalog = (lang) => {
  const t = B.x(lang); const l = L(lang); const lk = lang === 'he' ? 'he' : 'en';
  const filters = [['all', t('הכול', 'All')], ['couples', l(AUD.couples)], ['honeymoon', l(AUD.honeymoon)], ['families', l(AUD.families)], ['bar-mitzvah', l(AUD['bar-mitzvah'])], ['migration', l(AUD.migration)], ['photography', l(AUD.photography)], ['ultra', 'Ultra']];
  return {
    title: t('קטלוג המסעות: 15 מסלולי ספארי בטנזניה וזנזיבר', 'Journey catalog: 15 Tanzania & Zanzibar safaris'), crumb: t('קטלוג המסעות', 'Journey catalog'),
    description: t('15 מסלולי ספארי פרטיים בטנזניה ובזנזיבר, מ־7 עד 14 ימים: זוגות, ירח דבש, משפחות, בר/בת מצווה, הנדידה, צילום ו־Ultra.', '15 private Tanzania and Zanzibar safaris, 7 to 14 days: couples, honeymoon, families, bar/bat mitzvah, the migration, photography and Ultra.'),
    scene: 'savanna', hero: { short: true, title: t('קטלוג המסעות', 'Journey catalog'), lede: t('15 מסלולים לבסיס. כל אחד נבנה מחדש סביבכם.', '15 routes to start from. Each one is rebuilt around you.'),
      actions: `<a class="btn ghost" href="../assets/catalog/nyikara-catalog-${lang}.pdf">${t('הורדת הקטלוג (PDF)', 'Download the catalog (PDF)')}</a>` },
    scripts: ['catalog.js'],
    body: `<section class="band"><div class="wrap">
<div class="chips" role="group" aria-label="${t('סינון לפי סוג מסע', 'Filter by journey type')}" data-filter>${filters.map(([v, lab], i) => `<button type="button" class="chip-btn" data-f="${v}" aria-pressed="${i === 0}">${lab}</button>`).join('')}</div>
<div class="cards three" style="margin-top:24px" data-cards>${CAT.map((it) => `<a class="card" href="${href(it.slug)}" data-aud="${it.audience.join(' ')}${it.tiers.length === 1 ? ' ultra' : ''}">${B.plate(TYPE_SCENE[it.type] || 'savanna', t('איור', 'Illustration'))}<div class="body"><span class="tag">${it.days} ${t('ימים', 'days')}${it.flagship ? ' · ' + t('מסע הדגל', 'Flagship') : ''}</span><h3>${esc(it.title[lk])}</h3><p>${esc(it.pitch[lk])}</p><p class="small muted">${t('מומלץ', 'Best')}: ${monthsOf(lang, it.best_months)}</p><span class="more">${S.ui[lang].more}</span></div></a>`).join('')}</div>
<p class="small muted" style="margin-top:18px">${priceNote(lang)}</p>
</div></section>
${B.cta(lang, t('לא בטוחים מה מתאים?', 'Not sure which fits?'), t('ארבע שאלות קצרות, ונציע מסלול ורמת לינה.', 'Four short questions and we will suggest a route and level.'))}`,
  };
};

// ---------- Compare levels + private vs group ----------
pages.compare = (lang) => {
  const t = B.x(lang); const l = L(lang);
  const areas = ['arusha', 'tarangire', 'ngorongoro', 'serengeti', 'zanzibar'];
  const name = (k) => rates.lodges[k].name.split(' – ')[0];
  const rows = areas.map((a) => `<tr><td data-l="${t('אזור', 'Area')}"><b>${l(AREA[a])}</b></td>${TIERS.map((k) => { const v = rates.tiers[k].stays[a]; const keys = typeof v === 'string' ? [v] : [...new Set(Object.values(v))]; return `<td data-l="${TIER_NAME[k]}">${keys.map((key) => `<a href="${href(lodgeSlug(key))}"><bdi>${esc(name(key))}</bdi></a>`).join('<br>')}</td>`; }).join('')}</tr>`).join('');
  const feat = [
    [t('רכב ומדריך', 'Vehicle & guide'), t('לנד קרוזר פרטי ומדריך בכיר', 'Private Land Cruiser, senior guide'), t('כנ״ל', 'Same'), t('כנ״ל', 'Same'), t('כנ״ל, וספארי רגלי/לילה בשטחים פרטיים', 'Same, plus walking/night drives on private land')],
    [t('סגנון', 'Style'), t('מחנות ולודג׳ים איכותיים, ערך גבוה', 'Quality camps and lodges, strong value'), t('משפחת מחנות אחת לאורך כל הספארי', 'One camp family throughout'), t('לודג׳ים קלאסיים עם אופי', 'Classic lodges with character'), t('הלודג׳ים האייקוניים ואי פרטי', 'The iconic lodges and a private island')],
    [t('טיסה מישראל', 'Flight from Israel'), t('תיירים', 'Economy'), t('תיירים', 'Economy'), t('תיירים', 'Economy'), t('עסקים (כשקיים)', 'Business (where available)')],
    [t('מחיר', 'Price'), t('אחרי אימות', 'After verification'), t('אחרי אימות', 'After verification'), t('אחרי אימות', 'After verification'), t('אחרי אימות', 'After verification')],
  ];
  const pg = [
    [t('תאריכים', 'Dates'), t('כל תאריך שתבחרו', 'Any date you choose'), t('מועדים קבועים מראש', 'Fixed departures')],
    [t('רכב', 'Vehicle'), t('רק לכם', 'Yours alone'), t('משותף, 6–7 מטיילים לרכב', 'Shared, often 6–7 per vehicle')],
    [t('קצב', 'Pace'), t('אתם קובעים', 'You set it'), t('לפי תוכנית הקבוצה', 'The group plan')],
    [t('לודג׳ים', 'Lodges'), t('בחירה שלכם, לודג׳ אחר לודג׳', 'Your choice, lodge by lodge'), t('נקבעו מראש', 'Pre-set')],
    [t('מדריך ישראלי מלווה', 'Israeli tour leader'), t('לא בברירת מחדל; תמיכה בעברית 24/7', 'Not by default; Hebrew support 24/7'), t('בדרך כלל כן', 'Usually yes')],
    [t('מתאים ל־', 'Best for'), t('זוגות, משפחות, צלמים, אירועים', 'Couples, families, photographers, celebrations'), t('מי שמעדיף מסגרת וחברה', 'Those who like a set frame and company')],
  ];
  return {
    title: t('השוואת רמות לינה וספארי פרטי מול קבוצה', 'Compare lodge levels, and private vs group'), crumb: t('השוואה', 'Compare'),
    description: t('השוואה בין ארבע רמות הלינה של NYIKARA לפי אזור, ובין ספארי פרטי לטיול מאורגן. בלי מחירים לא מאומתים.', 'Compare NYIKARA’s four lodge levels by area, and private safari vs a group tour. No unverified prices.'),
    scene: 'lodge', hero: { short: true, title: t('השוואה', 'Compare'), lede: t('אותו מסלול, ארבע דרכים לישון בו.', 'The same route, four ways to sleep along it.') },
    body: `<section class="band"><div class="wrap"><h2>${t('רמות הלינה לפי אזור', 'Levels by area')}</h2><div class="scroll"><table class="stack"><thead><tr><th>${t('אזור', 'Area')}</th>${TIERS.map((k) => `<th>${TIER_NAME[k]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
<div class="scroll" style="margin-top:28px"><table class="stack"><thead><tr><th></th>${TIERS.map((k) => `<th>${TIER_NAME[k]}</th>`).join('')}</tr></thead><tbody>${feat.map((r) => `<tr>${r.map((c, i) => `<td data-l="${i ? TIER_NAME[TIERS[i - 1]] : ''}">${i ? c : `<b>${c}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<p class="small muted">${t('בסרנגטי הלודג׳ נבחר לפי מיקום העדרים בחודש הנסיעה. חלק מהמחנות סגורים בעונת הגשמים, ואז מוצעת חלופה ברמה דומה.', 'In the Serengeti the camp follows the herds in your month. Some camps close in the rains; a comparable alternative is then proposed.')}</p></div></section>
<section class="band paper2"><div class="wrap"><h2>${t('ספארי פרטי מול טיול מאורגן', 'Private safari vs group tour')}</h2><div class="scroll"><table class="stack"><thead><tr><th></th><th>${t('ספארי פרטי', 'Private safari')}</th><th>${t('טיול מאורגן', 'Group tour')}</th></tr></thead><tbody>${pg.map((r) => `<tr><td><b>${r[0]}</b></td><td data-l="${t('פרטי', 'Private')}">${r[1]}</td><td data-l="${t('מאורגן', 'Group')}">${r[2]}</td></tr>`).join('')}</tbody></table></div>
<p class="small muted">${t('טיול מאורגן הוא בחירה טובה לחלק מהמטיילים, ובדרך כלל זול יותר. ההשוואה מתארת מאפיינים כלליים בשוק ולא חברה מסוימת.', 'A group tour suits some travellers well and is usually cheaper. This describes general market features, not any specific company.')}</p></div></section>
${B.cta(lang, t('איזו רמה מתאימה לכם?', 'Which level suits you?'), t('נמליץ לפי חודש, הרכב וסגנון, ונציג מחיר רק אחרי אימות.', 'We will recommend by month, party and style, and show a price only after verification.'))}`,
  };
};

// ---------- Lodge pages ----------
for (const key of [...lodgeKeysUsed].sort()) {
  const lo = rates.lodges[key];
  pages[lodgeSlug(key)] = (lang) => {
    const t = B.x(lang);
    const inTiers = TIERS.filter((k) => Object.values(rates.tiers[k].stays).some((v) => (typeof v === 'string' ? v === key : Object.values(v).includes(key))));
    const inJourneys = CAT.filter((it) => inTiers.some((k) => it.tiers.includes(k)) && it.segments.some((s) => { const v = rates.tiers[inTiers[0]].stays[s.area]; return typeof v === 'string' ? v === key : Object.values(v).includes(key); }));
    const nm = lo.name.split(' – ');
    const host = (() => { try { return new URL(lo.url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })();
    const closed = (lo.closed_months || []).map((m) => S.seasonText[lang].months[m - 1]).join(', ');
    const pub = lo.status === 'rack_published' && lo.pps;
    const vals = pub ? Object.values(lo.pps).filter((v) => typeof v === 'number') : [];
    return {
      title: nm[0], crumb: nm[0],
      description: t(`${nm[0]}: מיקום, בסיס ארוחות, עונות ובאילו מסעות של NYIKARA הוא מופיע. נכס עצמאי, ללא שותפות.`, `${nm[0]}: location, meal basis, seasons and which NYIKARA journeys use it. An independent property; no partnership.`),
      scene: /zanzibar|mnemba|baraza|melia|zuri|kilindi/.test(key) ? 'zanzibar' : /crater|ngorongoro|manor/.test(key) ? 'crater' : /tarangire|chem|mpingo|osonjoi/.test(key) ? 'tarangire' : 'lodge',
      hero: { short: true, kicker: t('לודג׳', 'Lodge'), title: `<bdi>${esc(nm[0])}</bdi>`, lede: esc(nm[1] || lo.area || '') },
      body: `<section class="band"><div class="wrap split" style="align-items:start"><div>
<dl class="spec"><dt>${t('אזור', 'Area')}</dt><dd>${esc(lo.area || nm[1] || '')}</dd><dt>${t('מפעיל', 'Operator')}</dt><dd>${esc(lo.operator || '—')}</dd><dt>${t('בסיס ארוחות (לפי המחירון)', 'Meal basis (per rate sheet)')}</dt><dd>${esc(lo.basis)}</dd>${closed ? `<dt>${t('סגור בחודשים', 'Closed in')}</dt><dd>${closed}</dd>` : ''}${lo.tripadvisor ? `<dt>TripAdvisor</dt><dd>${esc(lo.tripadvisor)} <span class="small muted">${t('(כפי שנקרא בדצמבר 2026)', '(as read, December 2026)')}</span></dd>` : ''}<dt>${t('ברמות', 'In levels')}</dt><dd>${inTiers.map((k) => TIER_NAME[k]).join(', ') || '—'}</dd></dl>
${pub ? `<p class="callout small">${t(`מחיר מדף שהלודג׳ עצמו פרסם: כ־$${Math.min(...vals)}–${Math.max(...vals)} לאדם ללילה בחדר זוגי (${esc(lo.rate_year || '')}), לפי העונה, בלי אגרות שמורה. זה מחיר של הלודג׳, לא מחיר של NYIKARA, ויכול להשתנות.`, `The lodge’s own published rack rate: about $${Math.min(...vals)}–${Math.max(...vals)} per person per night sharing (${esc(lo.rate_year || '')}), by season, excluding park fees. This is the lodge’s price, not a NYIKARA price, and may change.`)} ${host ? `${t('מקור', 'Source')}: ${esc(host)}` : ''}</p>` : `<p class="small muted">${t('הלודג׳ לא פרסם מחירון מלא; המחיר יתקבל בבקשה ישירה.', 'The lodge does not publish a full rate sheet; rates come on request.')}</p>`}
</div><div>${B.plate(/zanzibar|mnemba|baraza|melia|zuri|kilindi/.test(key) ? 'zanzibar' : 'lodge', t('איור. לא תמונה של המקום', 'Illustration, not the property'))}</div></div></section>
<section class="band paper2"><div class="wrap"><h2>${t('מסעות שבהם הוא מופיע', 'Journeys that use it')}</h2>${inJourneys.length ? `<ul class="list-clean ticks">${inJourneys.map((it) => `<li><a href="${href(it.slug)}">${esc(it.title[lang === 'he' ? 'he' : 'en'])}</a></li>`).join('')}</ul>` : `<p class="muted">${t('לפי בקשה.', 'On request.')}</p>`}
<p class="small muted">${t('נכס עצמאי. אזכורו אינו מעיד על שותפות או הסכם. תמונות יתווספו רק עם אישור שימוש.', 'An independent property. Naming it implies no partnership or agreement. Photos will be added only with usage rights.')}</p></div></section>`,
    };
  };
}

// ---------- Budget planner: market ranges with sources (anonymised), never a NYIKARA price ----------
const MARKET = [
  { id: 'il_group', he: 'טיולים מאורגנים ופרטיים בשוק הישראלי, כולל טיסה', en: 'Israeli market group & private tours, flights included', lo: 2050, hi: 7490, days: [6, 13], n: 9, basis: 'pp' },
  { id: 'intl_luxury', he: 'מומחי יוקרה בינלאומיים, ללא טיסה מישראל', en: 'International luxury specialists, excluding flights from Israel', lo: 7250, hi: 21600, days: [7, 13], n: 5, basis: 'pp' },
];
pages['budget-planner'] = (lang) => {
  const t = B.x(lang);
  return {
    title: t('מחשבון תקציב לספארי בטנזניה: איפה התקציב שלכם עומד בשוק', 'Tanzania safari budget planner: where your budget sits in the market'), crumb: t('מחשבון תקציב', 'Budget planner'),
    description: t('הזינו תקציב, מספר מטיילים וימים, וראו איפה זה עומד מול טווחי מחירים שפורסמו בשוק. בלי מחירי NYIKARA לא מאומתים.', 'Enter a budget, travellers and days, and see where it sits against published market price ranges. No unverified NYIKARA prices.'),
    scene: 'crater', hero: { short: true, title: t('מחשבון תקציב', 'Budget planner'), lede: t('לא מחיר שלנו: השוואה לטווחים שפורסמו בשוק, כדי לדעת אם הציפיות והתקציב מתאימים.', 'Not our price: a comparison with published market ranges, so expectations and budget line up.') },
    scripts: ['budget.js'],
    body: `<section class="band"><div class="wrap planner" data-budget data-lang="${lang}">
<form class="panel" novalidate onsubmit="return false">
 <div class="row2"><div class="field"><label for="b-total">${t('תקציב כולל (₪)', 'Total budget (₪)')}</label><input id="b-total" type="number" min="0" step="1000" value="80000" inputmode="numeric"></div>
 <div class="field"><label for="b-pax">${t('מטיילים', 'Travellers')}</label><input id="b-pax" type="number" min="1" max="12" value="2" inputmode="numeric"></div></div>
 <div class="row2"><div class="field"><label for="b-days">${t('ימים', 'Days')}</label><input id="b-days" type="number" min="5" max="21" value="10" inputmode="numeric"></div>
 <div class="field"><label for="b-flights">${t('התקציב כולל טיסות מישראל?', 'Budget includes flights from Israel?')}</label><select id="b-flights"><option value="1">${t('כן', 'Yes')}</option><option value="0">${t('לא', 'No')}</option></select></div></div>
 <p class="small muted">${t('שער: 1$ = ₪', 'Rate: $1 = ₪')}${rates._meta.fx.USD_ILS} (${t('בנק ישראל, 3.12.2026', 'Bank of Israel, 3 Dec 2026')}).</p>
</form>
<aside class="estimate" aria-live="polite"><p class="kicker" style="color:#d2b077;margin:0">${t('התקציב שלכם', 'Your budget')}</p><div class="big num" data-b-pp>—</div><div class="range" data-b-ppd></div><div data-b-out></div>
<p class="disclaimer">${t('השוואה לטווחי שוק שפורסמו בלבד. זו אינה הצעת מחיר של NYIKARA. מחיר שלנו יינתן רק אחרי אימות עלויות וזמינות.', 'A comparison with published market ranges only. This is not a NYIKARA quote. Our price is given only after costs and availability are verified.')}</p></aside>
</div></section>
<section class="band paper2"><div class="wrap"><h2>${t('טווחי השוק שעליהם מבוסס המחשבון', 'The market ranges behind the planner')}</h2><div class="scroll"><table class="stack"><thead><tr><th>${t('קבוצה', 'Segment')}</th><th>${t('טווח לאדם', 'Range per person')}</th><th>${t('אורך', 'Length')}</th><th>${t('מדגם', 'Sample')}</th></tr></thead><tbody>${MARKET.map((m) => `<tr><td>${m[lang === 'he' ? 'he' : 'en']}</td><td class="num" data-l="${t('טווח', 'Range')}"><bdi dir="ltr">$${m.lo.toLocaleString('en')}–${m.hi.toLocaleString('en')}</bdi></td><td data-l="${t('אורך', 'Length')}">${m.days[0]}–${m.days[1]} ${t('ימים', 'days')}</td><td data-l="${t('מדגם', 'Sample')}">${m.n} ${t('מפעילים', 'operators')}</td></tr>`).join('')}</tbody></table></div>
<p class="small muted">${t('מקור: מחירים "החל מ־" שפורסמו באתרי מפעילים ובפלטפורמת SafariBookings, נקראו ב־3.12.2026. רשימת המקורות המלאה שמורה אצלנו ותישלח לפי בקשה. מחירי "החל מ־" לרוב לא כוללים עונת שיא, חדר יחיד ותוספות.', 'Source: “from” prices published on operator websites and SafariBookings, read on 3 Dec 2026. The full source list is on file and available on request. “From” prices usually exclude peak season, single rooms and extras.')}</p>
<h3 style="margin-top:28px">${t('אגרות רשמיות שכל ספארי משלם', 'Official fees every safari pays')}</h3>
<div class="scroll"><table class="stack"><tbody>
<tr><td>${t('כניסה לסרנגטי, למבוגר ליום', 'Serengeti entry, adult per day')}</td><td class="num"><bdi dir="ltr">$${rates.park_fees.serengeti_entry.adult.low}–${rates.park_fees.serengeti_entry.adult.high}</bdi></td></tr>
<tr><td>${t('דמי זיכיון בסרנגטי, למבוגר ללילה', 'Serengeti concession, adult per night')}</td><td class="num"><bdi dir="ltr">$${rates.park_fees.serengeti_concession.adult.low}–${rates.park_fees.serengeti_concession.adult.high}</bdi></td></tr>
<tr><td>${t('כניסה לאזור השימור נגורונגורו, למבוגר ליום', 'Ngorongoro CA entry, adult per day')}</td><td class="num"><bdi dir="ltr">$${rates.park_fees.ncaa_entry.adult}</bdi></td></tr>
<tr><td>${t('ירידה למכתש, לרכב', 'Crater descent, per vehicle')}</td><td class="num"><bdi dir="ltr">$${rates.park_fees.crater_service_fee_per_vehicle.amount}</bdi></td></tr>
<tr><td>${t('ויזה לטנזניה', 'Tanzania visa')}</td><td class="num"><bdi dir="ltr">$${rates.entry_and_protection.tz_visa_pp.amount}</bdi></td></tr>
<tr><td>${t('ביטוח כניסה ממשלתי (מ־1.10.2026)', 'Government inbound insurance (from 1 Oct 2026)')}</td><td class="num"><bdi dir="ltr">$${rates.entry_and_protection.tz_mandatory_insurance_pp.amount}</bdi></td></tr>
</tbody></table></div>
<p class="small muted">${t('כולל מע״מ, כפי שפורסם לשנת 2027 (TANAPA, NCAA, אתר ההגירה של טנזניה, והודעת הממשלה GN 256/2026 כפי שדווחה). אגרות עשויות להשתנות בלי הודעה.', 'VAT included, as published for 2027 (TANAPA, NCAA, Tanzania Immigration, and GN 256/2026 as reported). Fees may change without notice.')}</p></div></section>
<script type="application/json" id="budget-data">${JSON.stringify({ fx: rates._meta.fx.USD_ILS, market: MARKET })}</script>
${B.cta(lang, t('רוצים מחיר אמיתי?', 'Want a real price?'), t('נבדוק זמינות ומחיר בכתב מול הספקים, ורק אז נשלח הצעה.', 'We check written availability and rates with suppliers, and only then send a proposal.'))}`,
  };
};

// ---------- Printable catalog (source of the PDF; noindex) ----------
pages['catalog-print'] = (lang) => {
  const t = B.x(lang); const l = L(lang); const lk = lang === 'he' ? 'he' : 'en';
  return {
    title: t('קטלוג המסעות NYIKARA 2027', 'NYIKARA journey catalog 2027'), crumb: t('קטלוג להדפסה', 'Printable catalog'), noindex: true, hero: false,
    description: t('קטלוג מסעות להדפסה', 'Printable journey catalog'),
    body: `<section class="band print-cat"><div class="wrap">
<h1>NYIKARA · ${t('קטלוג המסעות 2027', 'Journey catalog 2027')}</h1><p class="lede">${S.brand.tagline[lang]}</p>
<p class="callout small">${priceNote(lang)} ${t('הלודג׳ים הם נכסים עצמאיים; אזכורם אינו מעיד על שותפות. האיורים מקוריים. נכון ל־3.12.2026.', 'Lodges are independent properties; naming them implies no partnership. Illustrations are original. As of 3 Dec 2026.')}</p>
${CAT.map((it) => `<article class="cat-item"><h2>${esc(it.title[lk])}</h2><p><b>${it.days} ${t('ימים', 'days')} · ${it.nights} ${t('לילות', 'nights')}</b> · ${t('מומלץ', 'Best')}: ${monthsOf(lang, it.best_months)} · ${it.audience.map((a) => l(AUD[a] || [a, a])).join(', ')}</p><p>${esc(it.pitch[lk])}</p>
<p class="small">${it.segments.map((s) => `${l(AREA[s.area])} ${s.nights}${t(' ל׳', 'N')}`).join(' → ')}</p>
<ol class="small">${it.day_by_day.map((d) => `<li>${esc(d[lk])}</li>`).join('')}</ol>
<p class="small"><b>${t('רמות', 'Levels')}:</b> ${it.tiers.map((k) => TIER_NAME[k]).join(' · ')}</p></article>`).join('')}
</div></section>`,
  };
};

// ---------- AEO guide pages: direct answers, official sources, dated ----------
function guide(lang, o) {
  const t = B.x(lang);
  return {
    title: o.title, crumb: o.crumb, description: o.description, scene: o.scene || 'savanna',
    hero: { short: true, kicker: t('מדריך', 'Guide'), title: o.crumb, lede: o.lede },
    faqLd: o.qa,
    body: `<section class="band"><div class="wrap split" style="align-items:start"><div class="prose">
<p class="callout small">${t('עודכן: 3 בדצמבר 2026. כללים ומחירים רשמיים משתנים, ולכן תמיד יש לבדוק במקור הרשמי לפני הנסיעה.', 'Updated: 3 December 2026. Official rules and fees change, so always check the official source before travelling.')}</p>
${o.qa.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join('')}
</div><aside class="panel"><h3>${t('מקורות רשמיים', 'Official sources')}</h3><ul class="list-clean">${o.sources.map(([label, url]) => `<li><a href="${url}" rel="noopener">${label}</a></li>`).join('')}</ul>
<p class="small muted">${t('אנחנו לא נותנים ייעוץ משפטי, רפואי או ביטחוני. המידע כאן כללי.', 'We do not give legal, medical or security advice. This is general information.')}</p></aside></div></section>
${B.cta(lang, t('מתכננים נסיעה?', 'Planning a trip?'), t('נעזור עם כל הסידורים, ונציג מחיר רק אחרי אימות.', 'We help with every arrangement, and show a price only after verification.'))}`,
  };
}
const ep = rates.entry_and_protection;
pages['guide-visa-entry'] = (lang) => { const t = B.x(lang); return guide(lang, {
  title: t('ויזה לטנזניה לישראלים וביטוח הכניסה החובה (2026)', 'Tanzania visa for Israelis and the mandatory entry insurance (2026)'), crumb: t('ויזה וכניסה לטנזניה', 'Tanzania visa & entry'), scene: 'savanna',
  description: t('האם ישראלים צריכים ויזה לטנזניה, כמה היא עולה, איפה מגישים, ומה זה ביטוח הכניסה הממשלתי שנדרש מאוקטובר 2026.', 'Do Israelis need a Tanzania visa, what it costs, where to apply, and the government entry insurance required since October 2026.'),
  lede: t('תשובות קצרות, עם קישור למקור הרשמי.', 'Short answers, linked to the official source.'),
  qa: t([
    ['האם בעלי דרכון ישראלי צריכים ויזה לטנזניה?', `כן. מגישים ויזה אלקטרונית באתר ההגירה הרשמי של טנזניה. דמי ויזה רגילה (כניסה אחת) הם ${ep.tz_visa_pp.amount} דולר לפי האתר הרשמי.`],
    ['מה זה ביטוח הכניסה החובה?', `לפי הודעת הממשלה GN 256/2026, כפי שדווחה, מ־1 באוקטובר 2026 כל מבקר זר נדרש לרכוש ביטוח כניסה ממשלתי, בעלות של כ־${ep.tz_mandatory_insurance_pp.amount} דולר. הוא לא מחליף ביטוח נסיעות מלא.`],
    ['כמה זמן לפני כדאי להגיש?', 'מומלץ להגיש לפחות כמה שבועות לפני הטיסה, ולוודא שהדרכון בתוקף לפחות 6 חודשים מיום הכניסה. יש לבדוק את הדרישות העדכניות באתר הרשמי.'],
    ['זנזיבר דורשת ויזה נפרדת?', 'זנזיבר היא חלק מטנזניה, והוויזה הטנזנית תקפה בה. אבל מ־1 באוקטובר 2024 כל מבקר זר בזנזיבר חייב לרכוש מראש ביטוח כניסה של חברת הביטוח הלאומית של זנזיבר (ZIC). הוא נרכש רק באתר הרשמי inbound.visitzanzibar.go.tz, ונדרש גם למי שיש לו ביטוח נסיעות אחר. ביטוח הכניסה של טנזניה וביטוח הכניסה של זנזיבר הם שתי דרישות נפרדות, ולכן יש לבדוק את שתיהן לפני הנסיעה.'],
  ], [
    ['Do Israeli passport holders need a visa for Tanzania?', `Yes. Apply for an e-Visa on Tanzania’s official immigration website. The ordinary single-entry visa fee is US$${ep.tz_visa_pp.amount} per the official site.`],
    ['What is the mandatory entry insurance?', `Under government notice GN 256/2026, as reported, from 1 October 2026 every foreign visitor must buy a government inbound insurance of about US$${ep.tz_mandatory_insurance_pp.amount}. It does not replace full travel insurance.`],
    ['How far ahead should I apply?', 'Apply at least a few weeks before departure and make sure your passport is valid for at least 6 months from entry. Check the current requirements on the official site.'],
    ['Does Zanzibar need a separate visa?', 'Zanzibar is part of Tanzania and the Tanzanian visa is valid there. But since 1 October 2024 every foreign visitor to Zanzibar must buy inbound insurance from the Zanzibar Insurance Corporation (ZIC) before arrival. It is sold only on the official site inbound.visitzanzibar.go.tz, and it is required even if you already have other travel insurance. The Tanzania and Zanzibar entry insurances are two separate requirements, so check both before you travel.'],
  ]),
  sources: [[t('מערכת הוויזה האלקטרונית של טנזניה', 'Tanzania e-Visa (Immigration)'), 'https://visa.immigration.go.tz/'], [t('משרד החוץ: מידע לנוסעים', 'Israel MFA travel information'), 'https://www.gov.il/he/departments/topics/travel_abroad'], [t('ביטוח הכניסה של זנזיבר (האתר הרשמי)', 'Zanzibar inbound insurance (official)'), 'https://inbound.visitzanzibar.go.tz/'], [t('שגרירות ארה"ב בטנזניה: הודעה על ביטוח החובה בזנזיבר', 'US Embassy Tanzania: Zanzibar mandatory insurance alert'), 'https://tz.usembassy.gov/alert-mandatory-insurance-required-for-travel-to-zanzibar-september-25-2024/']],
}); };
pages['guide-health-vaccines'] = (lang) => { const t = B.x(lang); return guide(lang, {
  title: t('חיסונים לטנזניה וזנזיבר: מה צריך לבדוק לפני הנסיעה', 'Vaccines for Tanzania and Zanzibar: what to check before you go'), crumb: t('בריאות וחיסונים', 'Health & vaccines'), scene: 'tarangire',
  description: t('חיסונים, קדחת צהובה ומלריה לפני ספארי בטנזניה: למי פונים, מתי, ואיפה נמצא המידע הרשמי.', 'Vaccines, yellow fever and malaria before a Tanzania safari: who to ask, when, and where the official information is.'),
  lede: t('אנחנו לא נותנים ייעוץ רפואי. זה מה שכדאי לבדוק, ואיפה.', 'We do not give medical advice. Here is what to check, and where.'),
  qa: t([
    ['צריך חיסונים לטנזניה?', 'ההמלצות תלויות בגיל, במצב הבריאותי ובמסלול. יש לפנות למרפאת מטיילים (בקופות החולים) לפחות 6 שבועות לפני הטיסה, ולבדוק את ההנחיות העדכניות של משרד הבריאות ושל ה־CDC.'],
    ['האם חובה חיסון לקדחת צהובה?', 'אישור חיסון לקדחת צהובה נדרש בדרך כלל רק למי שמגיע ממדינה עם סיכון להעברת המחלה, כולל מעבר ארוך בשדה תעופה במדינה כזו. בטיסה ישירה מישראל הדרישה בדרך כלל לא חלה, אבל יש לבדוק מול המקור הרשמי ולפי המסלול שלכם.'],
    ['מה לגבי מלריה?', 'בחלקים מטנזניה ובזנזיבר יש סיכון למלריה. רופא במרפאת מטיילים ימליץ על מניעה מתאימה. הגנה מעקיצות (בגדים ארוכים בערב ודוחה יתושים) מומלצת בכל מקרה.'],
  ], [
    ['Do I need vaccines for Tanzania?', 'Recommendations depend on age, health and route. See a travel clinic at least 6 weeks before departure and check the current guidance of your health ministry and the CDC.'],
    ['Is yellow fever vaccination mandatory?', 'A yellow fever certificate is usually required only when arriving from a country with transmission risk, including long airport transits there. On a direct flight from Israel it usually does not apply, but check the official source for your route.'],
    ['What about malaria?', 'Parts of Tanzania and Zanzibar carry a malaria risk. A travel-clinic doctor will recommend suitable prevention. Bite protection (long clothes in the evening and repellent) is wise either way.'],
  ]),
  sources: [[t('משרד הבריאות: רפואת נוסעים', 'Israel Ministry of Health: travel medicine'), 'https://www.gov.il/he/departments/topics/travel-medicine'], ['CDC Travelers’ Health: Tanzania', 'https://wwwnc.cdc.gov/travel/destinations/traveler/none/tanzania'], ['WHO: yellow fever country list', 'https://www.who.int/publications/m/item/countries-with-risk-of-yellow-fever-transmission-and-countries-requiring-yellow-fever-vaccination-(november-2022)']],
}); };
pages['guide-flights-from-israel'] = (lang) => { const t = B.x(lang); return guide(lang, {
  title: t('טיסות לטנזניה וזנזיבר מישראל: ישירות או בקונקשן', 'Flights from Israel to Tanzania and Zanzibar: direct or connecting'), crumb: t('טיסות מישראל', 'Flights from Israel'), scene: 'balloon',
  description: t('איך טסים מישראל לקילימנג׳רו ולזנזיבר, כמה זמן הטיסה, ומתי כדאי כרטיס הלוך לקילימנג׳רו וחזור מזנזיבר.', 'How to fly from Israel to Kilimanjaro and Zanzibar, flight times, and when an open-jaw ticket (in to Kilimanjaro, out of Zanzibar) makes sense.'),
  lede: t('לוחות הזמנים משתנים לפי עונה; בודקים מחדש לכל מסע.', 'Schedules change by season; we re-check them for every journey.'),
  qa: t([
    ['יש טיסה ישירה מישראל לטנזניה?', 'בדצמבר 2026 פורסמו טיסות ישירות מתל אביב לקילימנג׳רו (JRO) ולזנזיבר (ZNZ) של חברות ישראליות, בעיקר בעונות מסוימות. משך הטיסה כ־5.5 עד 6 שעות. יש לבדוק זמינות לתאריכים הספציפיים.'],
    ['מה זה כרטיס open-jaw ולמה הוא נוח?', 'נוחתים בקילימנג׳רו בתחילת הספארי וחוזרים מזנזיבר בסוף, בלי לחזור לאותה נקודה. בין הסרנגטי לזנזיבר טסים בטיסה פנימית קלה.'],
    ['ומה בלי טיסה ישירה?', 'יש חיבורים דרך אדיס אבבה, איסטנבול, דוחה ודובאי. מחלקת עסקים זמינה בעיקר בקונקשן.'],
  ], [
    ['Is there a direct flight from Israel to Tanzania?', 'In December 2026 Israeli carriers published direct flights from Tel Aviv to Kilimanjaro (JRO) and Zanzibar (ZNZ), mainly in certain seasons. Flight time is about 5.5 to 6 hours. Check availability for your dates.'],
    ['What is an open-jaw ticket and why use it?', 'You land at Kilimanjaro to start the safari and fly home from Zanzibar, without backtracking. A light aircraft links the Serengeti and Zanzibar.'],
    ['And without a direct flight?', 'Connections run via Addis Ababa, Istanbul, Doha and Dubai. Business class is mostly available on connecting routes.'],
  ]),
  sources: [[t('רשות שדות התעופה: לוח טיסות', 'Israel Airports Authority: flight board'), 'https://www.iaa.gov.il/'], [t('נמל התעופה קילימנג׳רו', 'Kilimanjaro International Airport'), 'https://www.kilimanjaroairport.go.tz/']],
}); };
pages['guide-safety'] = (lang) => { const t = B.x(lang); return guide(lang, {
  title: t('בטיחות בספארי בטנזניה ובזנזיבר לישראלים', 'Safety on a Tanzania and Zanzibar safari for Israelis'), crumb: t('בטיחות', 'Safety'), scene: 'crater',
  description: t('איפה בודקים אזהרות מסע, מה עושים בשטח, ואיך נראה ליווי 24/7 בספארי פרטי.', 'Where to check travel warnings, what to do on the ground, and what 24/7 support looks like on a private safari.'),
  lede: t('המקור הקובע הוא האזהרות הרשמיות, ולא אנחנו.', 'Official advisories are the authority, not us.'),
  qa: t([
    ['איפה בודקים אם בטוח לטוס?', 'לפני הזמנה ולפני הטיסה יש לבדוק את אזהרות המסע של המטה לביטחון לאומי ואת הודעות משרד החוץ. אנחנו מעדכנים לקוחות כשמתפרסם שינוי, אבל לא מחליפים את המקור הרשמי.'],
    ['איך נראית הבטיחות בספארי עצמו?', 'בספארי פרטי יש מדריך מקצועי ורכב צמוד. נשארים ברכב ליד חיות בר, ממלאים את הוראות המדריך והלודג׳, ולא יוצאים לבד בלילה במחנות לא מגודרים.'],
    ['מה קורה במקרה חירום רפואי?', 'אנחנו כוללים כיסוי פינוי אווירי בכל מסע, ויש קו חירום 24/7. ביטוח נסיעות רפואי מלא הוא חובה, ונמכר רק על ידי גורם בעל רישיון.'],
  ], [
    ['Where do I check whether it is safe to travel?', 'Before booking and before flying, check Israel’s National Security Council travel warnings and Foreign Ministry notices. We update clients when something changes, but we do not replace the official source.'],
    ['What does safety look like on safari?', 'A private safari has a professional guide and a dedicated vehicle. Stay in the vehicle near wildlife, follow guide and lodge instructions, and do not walk alone at night in unfenced camps.'],
    ['What happens in a medical emergency?', 'Every journey includes air evacuation cover and a 24/7 emergency line. Full medical travel insurance is required and is sold only by a licensed party.'],
  ]),
  sources: [[t('המטה לביטחון לאומי: אזהרות מסע', 'National Security Council: travel warnings'), 'https://www.gov.il/he/departments/dynamiccollectors/travel-warnings-nsc'], [t('משרד החוץ', 'Israel Ministry of Foreign Affairs'), 'https://www.gov.il/he/departments/ministry_of_foreign_affairs']],
}); };

module.exports = { pages, CAT };
