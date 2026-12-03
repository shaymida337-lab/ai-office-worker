#!/usr/bin/env node
// NYIKARA product catalog: 15 itineraries (phase 3).
// Output: itineraries.json (consumed by the website, the quote generator and pricing v3).
// No prices live here. A price is shown only after supplier costs and availability are verified.
'use strict';
const fs = require('fs');
const path = require('path');
const rates = require('../../05-Pricing/engine/rates-2027.json');

// Map points (approximate public coordinates of each area; illustrative map, not navigation).
const PLACES = {
  tlv: { he: 'תל אביב', en: 'Tel Aviv', lat: 32.01, lng: 34.89 },
  jro: { he: 'קילימנג׳רו (JRO)', en: 'Kilimanjaro (JRO)', lat: -3.43, lng: 37.07 },
  arusha: { he: 'ארושה', en: 'Arusha', lat: -3.37, lng: 36.68 },
  tarangire: { he: 'טרנגירה', en: 'Tarangire', lat: -3.83, lng: 36.0 },
  ngorongoro: { he: 'נגורונגורו', en: 'Ngorongoro', lat: -3.2, lng: 35.5 },
  serengeti_south: { he: 'סרנגטי דרום · נדוטו', en: 'Southern Serengeti · Ndutu', lat: -2.99, lng: 34.98 },
  serengeti_central: { he: 'סרנגטי מרכז · סרונרה', en: 'Central Serengeti · Seronera', lat: -2.45, lng: 34.83 },
  serengeti_west_central: { he: 'סרנגטי מרכז־מערב', en: 'West-central Serengeti', lat: -2.3, lng: 34.4 },
  serengeti_north: { he: 'סרנגטי צפון · קוגטנדה', en: 'Northern Serengeti · Kogatende', lat: -1.6, lng: 34.9 },
  zanzibar: { he: 'זנזיבר', en: 'Zanzibar', lat: -6.1, lng: 39.3 },
};

// Day text per area. {n} = night index within the stay.
const DAY = {
  arrive: { he: 'נחיתה בקילימנג׳רו, קבלת פנים אישית והעברה פרטית לאחוזה בארושה. ערב רגוע ותדריך עם המדריך.', en: 'Land at Kilimanjaro, personal meet-and-greet and private transfer to an estate in Arusha. Quiet evening and briefing with your guide.' },
  tarangire: [
    { he: 'נסיעה לטרנגירה: עצי באובב ענקיים ועדרי פילים לאורך הנהר. ספארי אחר הצהריים.', en: 'Drive to Tarangire: giant baobabs and elephant herds along the river. Afternoon game drive.' },
    { he: 'יום מלא בטרנגירה, כולל אפשרות להליכה מודרכת או ספארי לילה (בכפוף ללודג׳).', en: 'Full day in Tarangire, with an optional guided walk or night drive (lodge-dependent).' },
  ],
  ngorongoro: [
    { he: 'עלייה לרמות נגורונגורו. ערב מול שפת המכתש.', en: 'Up to the Ngorongoro highlands. Evening on the crater rim.' },
    { he: 'ירידה מוקדמת למכתש: קרנפים שחורים, אריות ופלמינגו. פיקניק על שפת אגם.', en: 'Early descent into the crater: black rhino, lions and flamingos. Picnic by the lake.' },
  ],
  serengeti: [
    { he: 'מעבר לסרנגטי לפי מיקום העדרים בעונה. ספארי בדרך.', en: 'Into the Serengeti, positioned for where the herds are this season. Game drive en route.' },
    { he: 'יום מלא בסרנגטי. אפשרות לטיסת כדור פורח בזריחה.', en: 'Full Serengeti day. Optional sunrise balloon flight.' },
    { he: 'יום נוסף בסרנגטי בקצב שלכם: ספארי בוקר, מנוחה בצהריים, ספארי שקיעה.', en: 'Another Serengeti day at your own pace: morning drive, midday rest, sunset drive.' },
  ],
  serengeti_north: [
    { he: 'טיסה פנימית לצפון הסרנגטי. בעונה זו העדרים חוצים את נהר המארה.', en: 'Fly to the northern Serengeti. In this season the herds cross the Mara River.' },
    { he: 'יום מלא לאורך נהר המארה, בהמתנה לחציות (טבע – ללא התחייבות לתצפית).', en: 'Full day along the Mara River waiting for crossings (wildlife is never guaranteed).' },
  ],
  serengeti_south: [
    { he: 'מעבר לנדוטו ולמישורי הדשא של הדרום – עונת ההמלטות.', en: 'To Ndutu and the southern short-grass plains – calving season.' },
    { he: 'יום מלא בין העדרים והטורפים של עונת ההמלטות.', en: 'Full day among the calving herds and their predators.' },
  ],
  zanzibar: [
    { he: 'טיסה קלה לזנזיבר והעברה לריזורט על החוף.', en: 'Light-aircraft flight to Zanzibar and transfer to a beach resort.' },
    { he: 'יום חופשי בזנזיבר: חוף, ספא או שייט דאו בשקיעה.', en: 'Free day in Zanzibar: beach, spa or a sunset dhow.' },
    { he: 'אפשרות לסיור בסטון טאון או שנורקלינג באטול מנמבה.', en: 'Optional Stone Town walk or snorkelling at Mnemba Atoll.' },
  ],
  depart_zanzibar: { he: 'העברה לשדה התעופה בזנזיבר וטיסה הביתה.', en: 'Transfer to Zanzibar airport and fly home.' },
  depart_safari: { he: 'טיסה פנימית מהסרנגטי לארושה/קילימנג׳רו וטיסה הביתה.', en: 'Light-aircraft flight from the Serengeti to Arusha/Kilimanjaro and fly home.' },
  depart_drive: { he: 'נסיעה חזרה לארושה/קילימנג׳רו (בדרך: שוק או בית קפה מקומי) וטיסה הביתה.', en: 'Drive back to Arusha/Kilimanjaro (a local market or coffee farm en route) and fly home.' },
};

// Lodge options per tier and area (keys of rates-2027.json). The Serengeti follows the month's migration zone unless the itinerary fixes one.
const T = (k) => rates.tiers[k].stays;
const TIERS = ['smart', 'signature', 'luxury', 'ultra'];
const TIER_LABEL = { smart: { he: 'Smart Luxury', en: 'Smart Luxury' }, signature: { he: 'Signature', en: 'Signature' }, luxury: { he: 'Classic Luxury', en: 'Classic Luxury' }, ultra: { he: 'Ultra', en: 'Ultra' } };

const BASE_INCL = {
  he: ['רכב לנד קרוזר פרטי ומדריך בכיר לכל אורך הספארי', 'לינה בלודג׳ים שנבחרו, לפי בסיס הארוחות של כל לודג׳', 'דמי כניסה לשמורות ואגרות שימור', 'טיסות פנימיות והעברות לפי המסלול', 'ויזה לטנזניה (אלקטרונית) וביטוח החובה של טנזניה', 'כיסוי פינוי אווירי', 'תמיכה בעברית 24/7 במהלך הטיול', 'ערכת נסיעה אישית'],
  en: ['Private Land Cruiser and senior guide throughout the safari', 'Selected lodges, on each lodge\'s meal basis', 'Park entry and conservation fees', 'Domestic flights and transfers as per itinerary', 'Tanzania e-Visa and Tanzania mandatory inbound insurance', 'Air evacuation cover', 'Hebrew 24/7 on-trip support', 'Personal travel kit'],
};
const BASE_EXCL = {
  he: ['טיסות בינלאומיות מישראל – מוצעות בנפרד (מחיר משתנה לפי תאריך ומחלקה)', 'ביטוח נסיעות רפואי וביטול (חובה)', 'טיפים למדריכים ולצוותי הלודג׳ים', 'משקאות פרימיום, ספא והוצאות אישיות', 'פעילויות אופציונליות שלא צוינו (כדור פורח – לפי בחירה)', 'חיסונים ובדיקות רפואיות'],
  en: ['International flights from Israel – offered separately (price varies by date and cabin)', 'Medical and cancellation travel insurance (required)', 'Tips for guides and lodge teams', 'Premium drinks, spa and personal expenses', 'Optional activities not listed (balloon – optional)', 'Vaccinations and medical checks'],
};

// segments: { area, nights, zone? } – area ∈ arusha | tarangire | ngorongoro | serengeti | zanzibar
const IT = [
  { id: 'NY01', slug: 'safari-essence-7', days: 7, type: 'safari', audience: ['couples', 'first-safari'], he: 'מהות הספארי – 7 ימים', en: 'Safari Essence – 7 days', seg: [['arusha', 1], ['tarangire', 1], ['ngorongoro', 2], ['serengeti', 2]], best: [1, 2, 6, 7, 8, 9, 10, 12], pitch: { he: 'הקלאסיקה של הצפון בשבוע אחד, בלי לוותר על המכתש והסרנגטי.', en: 'The northern classics in one week, without skipping the crater or the Serengeti.' } },
  { id: 'NY02', slug: 'safari-deep-8', days: 8, type: 'safari', audience: ['couples', 'private'], he: 'ספארי לעומק – 8 ימים', en: 'Deep Safari – 8 days', seg: [['arusha', 1], ['tarangire', 1], ['serengeti', 3], ['ngorongoro', 2]], best: [1, 2, 6, 7, 8, 9, 10, 12], pitch: { he: 'שלושה לילות בסרנגטי – הזמן שבו הספארי באמת נפתח.', en: 'Three Serengeti nights – the point where a safari really opens up.' } },
  { id: 'NY03', slug: 'safari-zanzibar-10-couples', days: 10, type: 'safari_beach', audience: ['couples'], he: 'ספארי וזנזיבר לזוגות – 10 ימים', en: 'Safari & Zanzibar for Couples – 10 days', seg: [['arusha', 1], ['tarangire', 1], ['ngorongoro', 1], ['serengeti', 3], ['zanzibar', 3]], best: [1, 2, 6, 7, 8, 9, 10, 12], pitch: { he: 'שישה לילות ספארי ושלושה של חוף – האיזון שרוב הזוגות מחפשים.', en: 'Six safari nights and three on the beach – the balance most couples want.' } },
  { id: 'NY04', slug: 'honeymoon-10', days: 10, type: 'safari_beach', audience: ['honeymoon'], he: 'ירח דבש: ספארי וים – 10 ימים', en: 'Honeymoon: Safari & Sea – 10 days', seg: [['arusha', 1], ['ngorongoro', 1], ['serengeti', 3], ['zanzibar', 4]], best: [1, 2, 6, 7, 8, 9, 10, 12], extras: ['bush_dinner'], pitch: { he: 'פחות נסיעות, יותר רגעים: ארוחת בוש פרטית וארבעה לילות על החוף.', en: 'Fewer transfers, more moments: a private bush dinner and four nights by the sea.' } },
  { id: 'NY05', slug: 'signature-12', days: 12, type: 'safari_beach', audience: ['couples', 'private'], he: 'Signature – טנזניה וזנזיבר, 12 ימים', en: 'Signature – Tanzania & Zanzibar, 12 days', seg: [['arusha', 1], ['tarangire', 2], ['ngorongoro', 2], ['serengeti', 3], ['zanzibar', 3]], best: [1, 2, 6, 7, 8, 9, 10, 12], flagship: true, pitch: { he: 'מסלול הדגל: שני לילות בכל אזור מרכזי, וזנזיבר כסיום.', en: 'The flagship: two nights in each key area, with Zanzibar to finish.' } },
  { id: 'NY06', slug: 'family-12', days: 12, type: 'safari_beach', audience: ['families'], he: 'משפחה בספארי – 12 ימים', en: 'Family Safari – 12 days', seg: [['arusha', 1], ['tarangire', 2], ['ngorongoro', 2], ['serengeti', 3], ['zanzibar', 3]], best: [6, 7, 8, 12, 1], pitch: { he: 'קצב מותאם לילדים, ימי נסיעה קצרים ולודג׳ים עם מדיניות משפחות.', en: 'Child-friendly pace, short drive days and lodges with family policies.' }, notes: { he: 'גיל מינימום משתנה לפי לודג׳ (חלקם 6+ או 12+). כדור פורח מגיל 7.', en: 'Minimum ages vary by lodge (some 6+ or 12+). Balloon from age 7.' } },
  { id: 'NY07', slug: 'bar-bat-mitzvah-10', days: 10, type: 'safari_beach', audience: ['bar-mitzvah', 'families'], he: 'בר/בת מצווה בספארי – 10 ימים', en: 'Bar/Bat Mitzvah Safari – 10 days', seg: [['arusha', 1], ['tarangire', 1], ['ngorongoro', 2], ['serengeti', 2], ['zanzibar', 3]], best: [6, 7, 8, 10, 12, 4], pitch: { he: 'מסע התבגרות משפחתי: מפגש עם קהילה מסאית, ספארי וטקס אישי בטבע (לבקשה).', en: 'A family coming-of-age journey: a Maasai community visit, safari and a personal ceremony in nature (on request).' }, notes: { he: 'טקס/הנחת תפילין בשטח, אוכל כשר ונוכחות רב – לבקשה ובכפוף לבדיקת זמינות, לא כלול כברירת מחדל.', en: 'Ceremony/tefillin in the bush, kosher food and a rabbi – on request, subject to availability; not included by default.' } },
  { id: 'NY08', slug: 'migration-river-crossing-9', days: 9, type: 'migration', audience: ['migration', 'photography'], he: 'הנדידה הגדולה: חציית נהר המארה – 9 ימים', en: 'Great Migration: Mara River Crossings – 9 days', seg: [['arusha', 1], ['tarangire', 1], ['ngorongoro', 2], ['serengeti', 4, 'north']], best: [7, 8, 9, 10], pitch: { he: 'ארבעה לילות בצפון הסרנגטי בשיא עונת החציות.', en: 'Four nights in the northern Serengeti at the peak of crossing season.' }, notes: { he: 'חציות הן תופעת טבע – אין התחייבות לתצפית.', en: 'Crossings are a natural event – sightings are never guaranteed.' } },
  { id: 'NY09', slug: 'calving-season-8', days: 8, type: 'migration', audience: ['migration', 'photography'], he: 'עונת ההמלטות בנדוטו – 8 ימים', en: 'Calving Season at Ndutu – 8 days', seg: [['arusha', 1], ['tarangire', 1], ['ngorongoro', 1], ['serengeti', 4, 'south']], best: [1, 2, 3], pitch: { he: 'עשרות אלפי גורים ביום, והטורפים בעקבותיהם.', en: 'Tens of thousands of calves a day, with the predators close behind.' } },
  { id: 'NY10', slug: 'photo-safari-10', days: 10, type: 'safari', audience: ['photography'], he: 'ספארי צילום – 10 ימים', en: 'Photo Safari – 10 days', seg: [['arusha', 1], ['tarangire', 2], ['serengeti', 4], ['ngorongoro', 2]], best: [1, 2, 6, 7, 8, 9, 10], vehicleMax: 2, pitch: { he: 'רכב לכל שני צלמים, יציאות לפני הזריחה וזמן בלי לחץ בתצפיות.', en: 'One vehicle per two photographers, pre-dawn starts and unhurried sightings.' } },
  { id: 'NY11', slug: 'private-safari-12', days: 12, type: 'safari', audience: ['private', 'safari-only'], he: 'ספארי פרטי מלא – 12 ימים', en: 'Complete Private Safari – 12 days', seg: [['arusha', 1], ['tarangire', 2], ['ngorongoro', 2], ['serengeti', 3, 'central'], ['serengeti', 3]], best: [1, 2, 6, 7, 8, 9, 10, 12], pitch: { he: 'שתי תחנות בסרנגטי – מרכז ואזור העדרים – בלי חוף.', en: 'Two Serengeti bases – central and wherever the herds are – no beach.' } },
  { id: 'NY12', slug: 'ultra-11', days: 11, type: 'safari_beach', audience: ['ultra', 'honeymoon'], he: 'Ultra – אחוזות ואיים, 11 ימים', en: 'Ultra – Estates & Islands, 11 days', seg: [['arusha', 1], ['tarangire', 2], ['ngorongoro', 2], ['serengeti', 3], ['zanzibar', 2]], best: [1, 2, 6, 7, 8, 9, 10, 12], tiersOnly: ['ultra'], extras: ['bush_dinner'], pitch: { he: 'הלודג׳ים האייקוניים של טנזניה וסיום באי פרטי.', en: 'Tanzania\'s iconic lodges, ending on a private island.' } },
  { id: 'NY13', slug: 'grand-tanzania-14', days: 14, type: 'safari_beach', audience: ['luxury', 'couples'], he: 'טנזניה הגדולה – 14 ימים', en: 'Grand Tanzania – 14 days', seg: [['arusha', 1], ['tarangire', 2], ['ngorongoro', 2], ['serengeti', 2, 'central'], ['serengeti', 2], ['zanzibar', 4]], best: [1, 2, 6, 7, 8, 9, 10, 12], pitch: { he: 'המסלול המלא: שני אזורי סרנגטי וארבעה לילות חוף.', en: 'The full journey: two Serengeti regions and four beach nights.' } },
  { id: 'NY14', slug: 'slow-safari-sea-12', days: 12, type: 'safari_beach', audience: ['couples', 'slow'], he: 'ספארי איטי וים – 12 ימים', en: 'Slow Safari & Sea – 12 days', seg: [['arusha', 1], ['tarangire', 2], ['serengeti', 4], ['zanzibar', 4]], best: [1, 2, 6, 7, 8, 9, 10, 12], pitch: { he: 'מעט מעברים, הרבה זמן במקום – למי שרוצה לנשום.', en: 'Few moves, long stays – for travellers who want to slow down.' } },
  { id: 'NY15', slug: 'family-grand-14', days: 14, type: 'safari_beach', audience: ['families', 'luxury'], he: 'משפחה – הגרסה הגדולה, 14 ימים', en: 'Family Grand Journey – 14 days', seg: [['arusha', 1], ['tarangire', 2], ['ngorongoro', 2], ['serengeti', 3], ['zanzibar', 5]], best: [6, 7, 8, 12, 1], pitch: { he: 'ספארי מלא ושבוע כמעט שלם של חוף, בקצב של ילדים.', en: 'A full safari and almost a week of beach, at a child\'s pace.' }, notes: { he: 'גיל מינימום משתנה לפי לודג׳.', en: 'Minimum ages vary by lodge.' } },
];

function plan(it) {
  const days = [];
  const push = (d) => days.push({ day: days.length + 1, he: d.he, en: d.en });
  push(DAY.arrive);
  for (const [area, nights, zone] of it.seg) {
    if (area === 'arusha') continue;
    const key = area === 'serengeti' && zone === 'north' ? 'serengeti_north' : area === 'serengeti' && zone === 'south' ? 'serengeti_south' : area;
    const tpl = DAY[key];
    for (let i = 0; i < nights; i++) push(tpl[Math.min(i, tpl.length - 1)]);
  }
  const hasBeach = it.seg.some((s) => s[0] === 'zanzibar');
  const lastSafari = [...it.seg].reverse().find((s) => s[0] !== 'zanzibar' && s[0] !== 'arusha');
  push(hasBeach ? DAY.depart_zanzibar : lastSafari && lastSafari[0] === 'serengeti' ? DAY.depart_safari : DAY.depart_drive);
  return days;
}

function lodgeOptions(it) {
  const tiers = it.tiersOnly || TIERS;
  const out = {};
  for (const t of tiers) {
    out[t] = it.seg.map(([area, nights, zone]) => {
      const v = T(t)[area];
      const key = typeof v === 'string' ? v : zone ? v[zone === 'central' ? 'central' : zone] : null;
      const names = typeof v === 'string' ? [rates.lodges[v].name] : zone ? [rates.lodges[key].name] : [...new Set(Object.values(v).map((k) => rates.lodges[k].name))];
      return { area, nights, zone: zone || (area === 'serengeti' ? 'by-month' : null), lodge_key: key || (typeof v === 'string' ? v : 'by-month'), lodges: names };
    });
  }
  return out;
}

const catalog = IT.map((it) => {
  const nights = it.seg.reduce((s, x) => s + x[1], 0);
  if (nights !== it.days - 1) throw new Error(`${it.id}: ${nights} nights vs ${it.days} days`);
  const stops = ['jro', ...it.seg.map(([a, , z]) => (a === 'serengeti' ? `serengeti_${z && z !== 'central' ? z : 'central'}` : a)), it.seg.some((s) => s[0] === 'zanzibar') ? null : 'jro'].filter(Boolean);
  return {
    id: it.id, slug: it.slug, days: it.days, nights, type: it.type, audience: it.audience, flagship: !!it.flagship,
    title: { he: it.he, en: it.en }, pitch: it.pitch, notes: it.notes || null,
    segments: it.seg.map(([area, n, zone]) => ({ area, nights: n, zone: zone || null })),
    best_months: it.best, tiers: it.tiersOnly || TIERS, tier_labels: TIER_LABEL, extras: it.extras || [], vehicle_max_guests: it.vehicleMax || rates.ground.max_guests_per_vehicle,
    day_by_day: plan(it),
    lodge_options: lodgeOptions(it),
    map: stops.map((s) => ({ id: s, ...PLACES[s] })),
    included: BASE_INCL, excluded: BASE_EXCL,
    price_status: 'on_request_until_verified',
    price_note: { he: 'המחיר יוצג לאחר אימות עלויות ספקים וזמינות לתאריכים שלכם.', en: 'Price is shown after supplier costs and availability are verified for your dates.' },
  };
});
fs.writeFileSync(path.join(__dirname, 'itineraries.json'), JSON.stringify(catalog, null, 1));
console.log(`${catalog.length} itineraries → itineraries.json`);
for (const c of catalog) console.log(c.id, c.days + 'D', c.nights + 'N', c.title.en, '| tiers:', c.tiers.join('/'));
