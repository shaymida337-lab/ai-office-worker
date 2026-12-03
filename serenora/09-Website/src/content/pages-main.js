// Main pages: home, flagship journey, migration, tiers, Zanzibar, audience pages.
'use strict';
const S = require('./shared');
const B = require('./blocks');
const { href } = require('../templates');

const LODGES = [
  { name: 'Arusha Coffee Lodge', scene: 'lodge', tier: 'Luxury · Ultra', area: { he: 'ארושה', en: 'Arusha' }, blurb: { he: 'בקתות פלנטציה בין שיחי קפה, דקות משדה התעופה של ארושה.', en: 'Plantation cottages among coffee bushes, minutes from Arusha airstrip.' } },
  { name: 'Tarangire Treetops', scene: 'tarangire', tier: 'Luxury', area: { he: 'טרנגירי', en: 'Tarangire' }, blurb: { he: 'בתי עץ שבנויים סביב עצי באובב ומרולה, בשטח שמור בגבול הפארק.', en: 'Tree houses built around baobab and marula trees, on a conservancy bordering the park.' } },
  { name: 'Chem Chem Lodge', scene: 'tarangire', tier: 'Ultra', area: { he: 'טרנגירי', en: 'Tarangire' }, blurb: { he: 'לודג׳ אוהלים אינטימי במסדרון חיות בר פרטי. המקום סגור באפריל.', en: 'An intimate tented lodge in a private wildlife corridor. Closed in April.' } },
  { name: 'The Manor at Ngorongoro', scene: 'crater', tier: 'Luxury', area: { he: 'נגורונגורו', en: 'Ngorongoro' }, blurb: { he: 'אחוזה בסגנון קייפ־דאץ׳ בחוות קפה, למרגלות שולי המכתש.', en: 'A Cape Dutch manor on a coffee farm below the crater rim.' } },
  { name: '&Beyond Ngorongoro Crater Lodge', scene: 'crater', tier: 'Ultra', area: { he: 'נגורונגורו', en: 'Ngorongoro' }, blurb: { he: 'סוויטות על שפת המכתש, עם נוף ישיר אל הקלדרה.', en: 'Suites on the crater rim, looking straight down into the caldera.' } },
  { name: 'Serengeti Pioneer Camp', scene: 'savanna', tier: 'Luxury', area: { he: 'מרכז ודרום הסרנגטי', en: 'Central & southern Serengeti' }, blurb: { he: 'מחנה אוהלים בסגנון קלאסי בין גבעות הסלע של מורו.', en: 'A classic tented camp among the Moru kopjes.' } },
  { name: 'Serengeti Migration Camp', scene: 'migration', tier: 'Luxury', area: { he: 'צפון הסרנגטי', en: 'Northern Serengeti' }, blurb: { he: 'אוהלים על גבעה מעל נהר הגרומטי, באזור הנדידה בעונה היבשה.', en: 'Tents on a hillside above the Grumeti River, on the dry-season migration route.' } },
  { name: 'Four Seasons Safari Lodge', scene: 'balloon', tier: 'Ultra', area: { he: 'מרכז הסרנגטי', en: 'Central Serengeti' }, blurb: { he: 'לודג׳ עם בריכה מול בור מים שאליו מגיעים פילים.', en: 'A lodge whose pool looks onto a waterhole visited by elephants.' } },
  { name: '&Beyond Klein’s Camp', scene: 'migration', tier: 'Ultra', area: { he: 'צפון הסרנגטי', en: 'Northern Serengeti' }, blurb: { he: 'שטח זיכיון פרטי על גבול הפארק, שמאפשר ספארי רגלי וספארי לילה.', en: 'A private concession on the park border, allowing walking safaris and night drives.' } },
  { name: 'Zuri Zanzibar', scene: 'zanzibar', tier: 'Luxury', area: { he: 'זנזיבר', en: 'Zanzibar' }, blurb: { he: 'ריזורט בוטיק בקנגווה, עם שקיעות מעל הים. סגור במאי.', en: 'A boutique resort in Kendwa with sunsets over the sea. Closed in May.' } },
  { name: '&Beyond Mnemba Island', scene: 'zanzibar', tier: 'Ultra', area: { he: 'זנזיבר', en: 'Zanzibar' }, blurb: { he: 'אי פרטי עם עשר בנדות בלבד, מוקף שונית אלמוגים.', en: 'A private island with only ten bandas, ringed by coral reef.' } },
];

const pages = {};

pages.index = (lang, ctx) => {
  const t = B.x(lang);
  return {
    title: t('ספארי פרטי יוקרתי בטנזניה וזנזיבר', 'Private luxury safari in Tanzania & Zanzibar'),
    description: t('מסעות ספארי פרטיים ויוקרתיים בטנזניה עם סיום בזנזיבר, בתכנון אישי ובליווי בעברית. סרנגטי, נגורונגורו, טרנגירי, הנדידה הגדולה וכדור פורח.', 'Private luxury safaris in Tanzania ending in Zanzibar, planned from scratch with Hebrew and English support. Serengeti, Ngorongoro, Tarangire, the Great Migration and a balloon at dawn.'),
    scene: 'savanna',
    hero: {
      kicker: t('טנזניה · זנזיבר', 'Tanzania · Zanzibar'),
      title: t('הספארי הפרטי שלכם, בקצב של הסוואנה', 'Your private safari, at the pace of the savanna'),
      lede: t('שנים־עשר ימים, ג׳יפ אחד ומדריך אחד רק לכם, מהמכתש של נגורונגורו ועד נהר המארה, ואז שלושה לילות מול האוקיינוס ההודי.', 'Twelve days with one vehicle and one guide of your own, from the Ngorongoro Crater to the Mara River, then three nights on the Indian Ocean.'),
      actions: `<a class="btn" href="${href('plan')}">${t('בונים את המסע', 'Shape your journey')}</a><a class="btn ghost" href="${href('journeys')}">${t('מסע הדגל, יום אחר יום', 'The flagship, day by day')}</a>`,
      meta: t('<span>12 יום · 11 לילות</span><span>טיסה ישירה מתל אביב</span><span>פרטי בלבד</span><span>שירות בעברית</span>', '<span>12 days · 11 nights</span><span>Direct flight from Tel Aviv</span><span>Private only</span><span>Hebrew-speaking support</span>'),
    },
    faqLd: S.faq[lang].slice(0, 5),
    body: `
<section class="band"><div class="wrap split">
 <div><p class="kicker">${t('הגישה שלנו', 'Our approach')}</p><p class="statement">${t('אנחנו מתכננים מעט מסעות בשנה. כל אחד מהם בנוי מאפס סביב האנשים שיוצאים אליו.', 'We plan few journeys a year, and build each one from scratch around the people taking it.')}</p></div>
 <div><p class="lede">${t('בלי קבוצות, בלי לוחות זמנים של אחרים, ובלי מסלול מהקטלוג. אתם בוחרים חודש ורמת אירוח, ואנחנו בונים מסלול לפי מיקום העדרים באותו חודש, לפי הגילאים במשפחה ולפי מה שחשוב לכם.', 'No groups, no one else’s schedule, no catalogue route. You choose a month and a level of comfort; we build the route around where the herds are that month, the ages in your family and what matters to you.')}</p>
  <p>${t('אנחנו מחויבים לשקיפות: כל הצעה מפרטת מה כלול, מה לא, מאילו ספקים, ומה מצב האישור של כל רכיב.', 'We are committed to transparency: every proposal lists what is included, what is not, which suppliers, and the confirmation status of each part.')}</p></div>
</div></section>

<section class="band paper2"><div class="wrap">
 <div class="head-row"><h2>${t('המסלול, על המפה', 'The route, on the map')}</h2><p>${t('שש תחנות, שתי טיסות פנימיות קצרות, ומדריך אחד שמלווה אתכם מהנחיתה ועד הסרנגטי. לחצו על תחנה.', 'Six stops, two short light-aircraft hops and one guide with you from arrival to the Serengeti. Select a stop.')}</p></div>
 ${B.routeMap(lang)}
</div></section>

<section class="band"><div class="wrap">
 <div class="head-row"><h2>${t('הימים הראשונים', 'The first days')}</h2><a class="btn ghost" href="${href('journeys')}">${t('לכל 12 הימים', 'All 12 days')}</a></div>
 ${B.itinerary(lang, 5)}
</div></section>

<section class="band paper2"><div class="wrap">
 <div class="head-row"><h2>${t('שתי רמות, אותו מסלול', 'Two levels, one route')}</h2><p>${t('ההבדל הוא בלודג׳ים, בפרטיות ובמחלקה בטיסה. המדריך, הרכב והקצב פרטיים בשתי הרמות.', 'The difference lies in the lodges, the privacy and the cabin you fly in. Guide, vehicle and pace are private at both levels.')}</p></div>
 ${B.tiers(lang, ctx.from)}
</div></section>

<section class="band"><div class="wrap">
 <div class="head-row"><h2>${t('לכל הרכב, מסע משלו', 'A journey for every party')}</h2></div>
 ${B.travellerCards(lang)}
</div></section>

<section class="band green"><div class="wrap">
 <div class="head-row"><h2>${t('מתי לטוס?', 'When to go?')}</h2><p>${t('העדרים נעים במעגל לאורך כל השנה. בחרו חודש כדי לראות איפה הם נמצאים ומה מצפה לכם.', 'The herds move in a year-long circle. Pick a month to see where they are and what to expect.')}</p></div>
 ${B.seasonGuide(lang)}
</div></section>

<section class="band"><div class="wrap split">
 ${B.plate('balloon', t('איור: כדור פורח מעל הסרנגטי', 'Illustration: a balloon over the Serengeti'))}
 <div><p class="kicker">${t('רגעים', 'Moments')}</p><h2>${t('הזריחה מגובה של שלוש מאות מטר', 'Sunrise from a thousand feet')}</h2>
  <p>${t('ממריאים לפני אור ראשון ומרחפים בשקט מעל העדרים ומעל צמרות השיטים. נוחתים לארוחת בוקר עם שמפניה בשטח. הכדור הפורח כלול בשתי הרמות (מגיל 7, לפי מדיניות המפעיל).', 'Lift off before first light and drift silently over the herds and the acacia crowns. Land to a champagne breakfast in the bush. The balloon is included at both levels (from age 7, under the operator’s policy).')}</p>
  <p class="muted">${t('ועוד: יום שלם בקרקעית המכתש, ארוחת ערב פרטית לאור פנסים, וספארי רגלי עם סייר חמוש ברמת Ultra.', 'Also: a full day on the crater floor, a private lantern-lit dinner, and walking safaris with an armed ranger at Ultra level.')}</p></div>
</div></section>

<section class="band paper2"><div class="wrap">${B.lodgeGallery(lang, LODGES)}</div></section>

<section class="band"><div class="wrap split rev">
 ${B.plate('zanzibar', t('איור: דאו בשקיעה, זנזיבר', 'Illustration: a dhow at sunset, Zanzibar'))}
 <div><p class="kicker">${t('הסיום', 'The finale')}</p><h2>${t('מהבוש אל האוקיינוס, בטיסה אחת', 'From the bush to the ocean in one flight')}</h2>
  <p>${t('טיסה ישירה וקצרה מהסרנגטי מנחיתה אתכם בזנזיבר לפני השקיעה. שלושה לילות של שונית, שקיעה על סירת דאו וסטון טאון, ומשם טיסה ישירה הביתה.', 'A short direct flight from the Serengeti lands you in Zanzibar before sunset. Three nights of reef, a sunset dhow and Stone Town, then a direct flight home.')}</p>
  <a class="btn ghost" href="${href('safari-zanzibar')}">${t('ספארי וזנזיבר', 'Safari & Zanzibar')}</a></div>
</div></section>

<section class="band night"><div class="wrap">
 <div class="head-row"><h2>${t('איך זה עובד', 'How it works')}</h2><p>${t('חמישה שלבים, בלי הפתעות. לא נבקש מכם תשלום לפני שתאשרו הצעה מפורטת.', 'Five steps, no surprises. We never ask for payment before you approve a detailed proposal.')}</p></div>
 <div class="cols">${t([['שאלון קצר', 'מספרים לנו מתי, מי ומה חשוב לכם.'], ['שיחת ייעוץ', '30 עד 45 דקות בטלפון או בווידאו, בעברית או באנגלית.'], ['בדיקה מול ספקים', 'מבקשים זמינות ומחיר בכתב מכל לודג׳ ומפעיל.'], ['הצעה מפורטת', 'מסלול, לודג׳ים, מה כלול, מחיר ותנאי ביטול. כל רכיב עם הסטטוס שלו.'], ['ליווי עד הבית', 'תיק נסיעה דיגיטלי, תדריך לפני הטיסה, וקו חירום פעיל 24/7 בזמן המסע.']],
   [['A short questionnaire', 'Tell us when, who and what matters to you.'], ['A consultation', '30 to 45 minutes by phone or video, in Hebrew or English.'], ['Supplier checks', 'We request written availability and rates from every lodge and operator.'], ['A detailed proposal', 'Route, lodges, inclusions, price and cancellation terms, with the status of every component.'], ['Care until you are home', 'A digital travel folder, a pre-departure briefing, and a 24/7 emergency line on the trip.']]).map(([h, p], i) => `<div class="note"><p class="kicker">0${i + 1}</p><h3>${h}</h3><p>${p}</p></div>`).join('')}</div>
</div></section>

<section class="band"><div class="wrap">
 <div class="head-row"><h2>${t('מה אנחנו מתחייבים לו', 'What we commit to')}</h2></div>
 <div class="proof">${t([['פרטי בלבד', 'רכב ומדריך צמודים לכל אורך הספארי'], ['שקיפות מלאה', 'כל רכיב בהצעה מופיע עם המקור והסטטוס שלו'], ['עברית ואנגלית', 'מהשיחה הראשונה ועד הנחיתה בבית'], ['24/7', 'קו חירום פעיל בזמן המסע']], [['Private only', 'A dedicated vehicle and guide for the whole safari'], ['Full transparency', 'Every component in a proposal shows its source and status'], ['Hebrew & English', 'From the first call until you land at home'], ['24/7', 'An emergency line throughout the journey']]).map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>
</div></section>

<section class="band paper2"><div class="wrap split">
 <div><p class="kicker">${t('מחשבון תקציב', 'Budget estimator')}</p><h2>${t('כמה זה עולה לכם?', 'What would it cost you?')}</h2>
  <p>${t('בוחרים חודש, הרכב משפחה ורמת אירוח, ומקבלים טווח אינדיקטיבי לפי מחירוני 2027 שפורסמו. המחשבון מציג גם איזה חלק מהמחיר מבוסס על מחירון מפורסם ואיזה על הערכה.', 'Choose a month, your party and a level, and get an indicative range based on published 2027 rates. The estimator also shows how much of the price rests on published rates and how much on estimates.')}</p>
  <a class="btn" href="${href('plan')}">${t('לפתיחת המחשבון', 'Open the estimator')}</a></div>
 <div class="panel"><table class="stack"><thead><tr><th>${t('חודש', 'Month')}</th><th>Luxury</th><th>Ultra</th></tr></thead><tbody>${[2, 4, 8, 11].map((m) => { const r = ctx.monthly[m - 1]; return `<tr><td data-l="${t('חודש', 'Month')}">${S.seasonText[lang].months[m - 1]}</td><td data-l="Luxury" class="num">₪${Math.round(r.luxury / 1000)}${t(' אלף', 'k')}</td><td data-l="Ultra" class="num">₪${Math.round(r.ultra / 1000)}${t(' אלף', 'k')}</td></tr>`; }).join('')}</tbody></table>
 <p class="small muted" style="margin-top:12px">${t('לזוג, כולל טיסות מישראל. אינדיקטיבי לפי מחירון פומבי, לא הצעת מחיר.', 'Per couple, including flights from Israel. Indicative from published rack rates, not a quote.')}</p></div>
</div></section>

<section class="band"><div class="wrap split" style="align-items:start">
 <div><h2>${t('שאלות שחוזרות', 'Questions we hear')}</h2><p class="muted">${t('לכל השאלות', 'All questions')}: <a href="${href('faq')}">${t('שאלות ותשובות', 'FAQ')}</a></p></div>
 ${B.faqList(lang, S.faq[lang].slice(0, 5))}
</div></section>
${B.cta(lang, t('נתחיל בשיחה', 'Let’s start with a conversation'), t('ספרו לנו מתי אתם חושבים לטוס ומי מצטרף. נחזור אליכם עם רעיונות ראשונים, בלי התחייבות ובלי תשלום.', 'Tell us when you are thinking of travelling and who is coming. We will come back with first ideas, with no commitment and no payment.'))}`,
  };
};

pages.journeys = (lang) => {
  const t = B.x(lang);
  return {
    title: t('מסע הדגל: 12 ימים בטנזניה וזנזיבר', 'The flagship: 12 days in Tanzania & Zanzibar'), crumb: t('מסע הדגל', 'The flagship journey'),
    description: t('מסע ספארי פרטי של 12 יום ו־11 לילות: ארושה, טרנגירי, נגורונגורו, סרנגטי וזנזיבר. מסלול יום אחר יום, מה כלול, ואיך המסלול משתנה לפי העונה.', 'A private 12-day, 11-night safari: Arusha, Tarangire, Ngorongoro, Serengeti and Zanzibar. Day-by-day route, inclusions, and how the route shifts with the season.'),
    scene: 'migration', hero: { short: true, kicker: t('12 יום · 11 לילות', '12 days · 11 nights'), title: t('מסע הדגל', 'The flagship journey'), lede: t('לילה בארושה, שניים בטרנגירי, שניים בנגורונגורו, שלושה בסרנגטי ושלושה בזנזיבר. המסלול כולו פרטי.', 'One night in Arusha, two in Tarangire, two in Ngorongoro, three in the Serengeti and three in Zanzibar. Private throughout.') },
    tripLd: { name: t('מסע הדגל: טנזניה וזנזיבר', 'Flagship journey: Tanzania & Zanzibar'), description: t('ספארי פרטי של 12 יום', 'A 12-day private safari'), touristType: ['Luxury', 'Couples', 'Families'], itinerary: { '@type': 'ItemList', itemListElement: S.stops.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Place', name: s.en[0] } })) } },
    body: `
<section class="band paper2"><div class="wrap">${B.routeMap(lang)}</div></section>
<section class="band"><div class="wrap"><div class="head-row"><h2>${t('יום אחר יום', 'Day by day')}</h2><p>${t('הקצב גמיש: המדריך שלכם מתאים את היום למה שקורה בשטח.', 'The pace is flexible: your guide shapes each day around what is happening in the field.')}</p></div>${B.itinerary(lang)}</div></section>
<section class="band green"><div class="wrap split" style="align-items:start">
 <div><p class="kicker">${t('התאמה לעונה', 'Seasonal routing')}</p><h2>${t('הסרנגטי זז, וגם המסלול', 'The Serengeti moves, and so does the route')}</h2></div>
 <div><table><tbody>${t([['דצמבר עד מרץ', 'דרום הסרנגטי ונדוטו, עונת ההמלטה. נסיעה מנגורונגורו.'], ['אפריל עד מאי', 'מרכז הסרנגטי בעונת הגשמים. חלק מהלודג׳ים סגורים, ובוחרים חלופות.'], ['יוני', 'המרכז והמסדרון המערבי, חציית נהר הגרומטי.'], ['יולי עד אוקטובר', 'צפון הסרנגטי ונהר המארה. טיסה פנימית ממניארה לקוגטנדה חוסכת יום נסיעה.'], ['נובמבר', 'מרכז הסרנגטי, העדרים בדרכם דרומה.']],
   [['December to March', 'Southern Serengeti & Ndutu, the calving season. Drive in from Ngorongoro.'], ['April to May', 'Central Serengeti in the rains. Some lodges close, so we choose alternatives.'], ['June', 'Central & Western Corridor, the Grumeti crossings.'], ['July to October', 'Northern Serengeti & the Mara River. A flight from Manyara to Kogatende saves a day on the road.'], ['November', 'Central Serengeti, the herds heading south.']]).map(([a, b]) => `<tr><th scope="row" style="color:#d2b077;white-space:nowrap">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table></div>
</div></section>
<section class="band"><div class="wrap">${B.inclExcl(lang)}</div></section>
${B.cta(lang, t('המסלול הזה, בתאריכים שלכם', 'This route, on your dates'), t('נבדוק זמינות בלודג׳ים לחודש שבחרתם ונחזור עם הצעה מפורטת.', 'We will check lodge availability for your month and return with a detailed proposal.'))}`,
  };
};

pages['great-migration'] = (lang) => {
  const t = B.x(lang);
  return {
    title: t('הנדידה הגדולה בסרנגטי: מדריך לפי חודשים', 'The Great Migration in the Serengeti: a month-by-month guide'), crumb: t('הנדידה הגדולה', 'The Great Migration'),
    description: t('איפה נמצאים עדרי הגנו בכל חודש, מתי חוצים את נהר המארה, ומתי עונת ההמלטה. מדריך מעשי לתכנון ספארי בזמן הנדידה הגדולה.', 'Where the wildebeest herds are each month, when they cross the Mara River and when they calve. A practical guide to planning a Great Migration safari.'),
    scene: 'migration', hero: { short: true, kicker: t('סרנגטי', 'Serengeti'), title: t('הנדידה הגדולה', 'The Great Migration'), lede: t('כמיליון וחצי גנו, ולצידם זברות וצבאים, נעים במעגל של כ־800 קילומטר לאורך השנה, בעקבות הגשם והדשא.', 'Around one and a half million wildebeest, with zebra and gazelle, travel a circuit of some 800 km each year, following rain and grass.') },
    body: `
<section class="band"><div class="wrap split"><div><h2>${t('מה זו הנדידה, בקצרה', 'The migration in brief')}</h2>
 <p>${t('זו לא נדידה אחת אלא תנועה רציפה. בתחילת השנה העדרים ממליטים בדרום. באביב, עם הגשמים, הם נעים צפונה ומערבה. בקיץ הם חוצים את נהר הגרומטי ואחר כך את נהר המארה, ועם הגשמים הקצרים בנובמבר הם חוזרים דרומה.', 'It is not one event but a continuous movement. Early in the year the herds calve in the south. With the spring rains they move north and west. In summer they cross the Grumeti and then the Mara River, and with the short rains of November they head south again.')}</p>
 <p class="callout">${t('העיתוי משתנה משנה לשנה לפי הגשמים. אנחנו בונים את המסלול לפי דיווחים עדכניים מהשטח, ולא מבטיחים אירוע מסוים כמו חצייה.', 'Timing shifts from year to year with the rains. We route on current field reports and never promise a specific event such as a crossing.')}</p></div>
 ${B.plate('migration', t('איור: עדרי גנו בעונה היבשה', 'Illustration: wildebeest in the dry season'))}</div></section>
<section class="band green"><div class="wrap"><h2>${t('לפי חודש', 'Month by month')}</h2>${B.seasonGuide(lang)}</div></section>
<section class="band"><div class="wrap"><div class="cols three">${t([['המלטה (ינואר עד מרץ)', 'מאות אלפי עגלים נולדים בתוך כמה שבועות במישורי הדרום. מאוד מתאים למשפחות ולצלמים.'], ['חציות (יולי עד אוקטובר)', 'העדרים חוצים את המארה ואת הגרומטי. זו העונה המבוקשת והיקרה בשנה, ולכן מזמינים 9 עד 12 חודשים מראש.'], ['עונות המעבר', 'נובמבר, מרץ ויוני: פחות רכבים, מחירים נוחים יותר ונוף ירוק.']],
  [['Calving (January to March)', 'Hundreds of thousands of calves are born within weeks on the southern plains. Superb for families and photographers.'], ['Crossings (July to October)', 'The herds cross the Mara and the Grumeti. This is the most requested and most expensive season, so book 9 to 12 months ahead.'], ['Shoulder months', 'November, March and June: fewer vehicles, gentler prices and green landscapes.']]).map(([h, p]) => `<div class="note"><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
${B.cta(lang, t('לתפוס את העדרים בזמן', 'Catch the herds in time'), t('ספרו לנו באיזה חודש אתם חושבים לטוס, ונמליץ איפה להיות.', 'Tell us the month you have in mind and we will suggest where to be.'))}`,
  };
};

function tierPage(lang, ctx, tier) {
  const t = B.x(lang);
  const u = tier === 'ultra';
  const list = LODGES.filter((l) => l.tier.includes(u ? 'Ultra' : 'Luxury'));
  return {
    title: u ? t('ספארי Ultra Luxury בטנזניה', 'Ultra Luxury safari in Tanzania') : t('ספארי Luxury בטנזניה', 'Luxury safari in Tanzania'), crumb: u ? 'Ultra Luxury' : 'Luxury',
    description: u ? t('רמת Ultra Luxury: לודג׳ים אייקוניים על שפת מכתש נגורונגורו ובשטחי זיכיון פרטיים בסרנגטי, אי פרטי בזנזיבר וטיסה במחלקת עסקים.', 'Ultra Luxury: iconic lodges on the Ngorongoro rim and in private Serengeti concessions, a private island in Zanzibar and business-class flights.') : t('רמת Luxury: לודג׳ים ומחנות אוהלים מהשורה הראשונה, מדריך ורכב פרטיים, כדור פורח וזנזיבר. כל מה שחשוב בספארי, בלי ויתורים.', 'Luxury: first-rate lodges and tented camps, a private guide and vehicle, a balloon and Zanzibar. Everything that matters on safari, nothing missing.'),
    scene: u ? 'lodge' : 'tarangire', hero: { short: true, kicker: t('רמת אירוח', 'Level'), title: u ? 'Ultra Luxury' : 'Luxury', lede: u ? t('שטחים פרטיים, ספארי רגלי וספארי לילה, סוויטות על שפת המכתש ואי פרטי באוקיינוס.', 'Private land, walking safaris and night drives, suites on the crater rim and a private island in the ocean.') : t('יוקרה שקטה ומדויקת: לודג׳ים עם אופי, מדריך בכיר, ושום דבר שחסר.', 'Quiet, precise luxury: lodges with character, a senior guide, and nothing missing.') },
    body: `
<section class="band"><div class="wrap">${B.tiers(lang, ctx.from)}</div></section>
<section class="band paper2"><div class="wrap">${B.lodgeGallery(lang, list)}</div></section>
<section class="band"><div class="wrap"><div class="head-row"><h2>${t('מחיר אינדיקטיבי לפי חודש', 'Indicative price by month')}</h2><p>${t('לזוג, כולל טיסות מישראל, לפי מחירונים פומביים של 2027. אינו הצעת מחיר.', 'Per couple including flights from Israel, from published 2027 rates. Not a quote.')}</p></div>
 <div class="scroll"><table class="stack"><thead><tr><th>${t('חודש', 'Month')}</th><th>${t('טווח לזוג', 'Range per couple')}</th><th>${t('אזור בסרנגטי', 'Serengeti area')}</th></tr></thead><tbody>${ctx.monthly.map((r, i) => `<tr><td data-l="${t('חודש', 'Month')}">${S.seasonText[lang].months[i]}</td><td data-l="${t('טווח', 'Range')}" class="num"><bdi dir="ltr">₪${Math.round(r[tier + 'Net'] / 1000)}–${Math.round(r[tier] / 1000)}</bdi>${t(' אלף', 'k')}</td><td data-l="${t('אזור', 'Area')}">${S.seasonText[lang].zones[r.zone]}</td></tr>`).join('')}</tbody></table></div>
 <p class="small muted">${t('הטווח נע בין מחיר מבוסס חוזה ספק משוער (הנחה) לבין מחיר מחירון פומבי. ', 'The range runs from an assumed supplier-contract rate (a hypothesis) to the published rack rate. ')}${u ? t('ברמת Ultra חלק גדול מהרכיבים עדיין מבוסס על הערכות.', 'At Ultra level a large share of components is still estimated.') : ''}</p></div></section>
${B.cta(lang, t('נבנה את זה סביבכם', 'Let us build it around you'), t('הלודג׳ים שלמעלה הם נקודת פתיחה. כל מסע מותאם לחודש, לזמינות ולהעדפות שלכם.', 'The lodges above are a starting point. Every journey is matched to your month, availability and preferences.'))}`,
  };
}
pages['luxury-safari'] = (lang, ctx) => tierPage(lang, ctx, 'luxury');
pages['ultra-luxury-safari'] = (lang, ctx) => tierPage(lang, ctx, 'ultra');

pages['safari-zanzibar'] = (lang) => {
  const t = B.x(lang);
  return {
    title: t('ספארי וזנזיבר: המסע המלא', 'Safari & Zanzibar: the complete journey'), crumb: t('ספארי וזנזיבר', 'Safari & Zanzibar'),
    description: t('איך משלבים ספארי בטנזניה עם חופשה בזנזיבר: טיסה ישירה מהסרנגטי, כמה לילות לתכנן, איפה לישון, ומה לעשות באי.', 'How to pair a Tanzania safari with Zanzibar: a direct flight from the Serengeti, how many nights to plan, where to stay and what to do on the island.'),
    scene: 'zanzibar', hero: { short: true, kicker: t('האוקיינוס ההודי', 'Indian Ocean'), title: t('ספארי וזנזיבר', 'Safari & Zanzibar'), lede: t('אחרי שמונה ימים של אבק, אריות וזריחות, שלושה לילות של מים טורקיז ושקט.', 'After eight days of dust, lions and sunrises: three nights of turquoise water and stillness.') },
    body: `
<section class="band"><div class="wrap split"><div><h2>${t('למה דווקא בסוף', 'Why the ocean comes last')}</h2><p>${t('הספארי מתחיל מוקדם ונגמר מאוחר. זנזיבר בסוף נותנת זמן לנוח, לעבור על התמונות, ולחזור הביתה רגועים. בנוסף יש טיסה ישירה מזנזיבר לתל אביב, כך שאין צורך לחזור דרך קילימנג׳רו.', 'Safari days start early and end late. Zanzibar at the end gives you time to rest, go through your photos and fly home relaxed. There is also a direct flight from Zanzibar to Tel Aviv, so there is no need to return via Kilimanjaro.')}</p>
 ${B.ticks(t(['טיסה ישירה וקצרה מהסרנגטי לזנזיבר', 'שנירקול בשונית אלמוגים', 'סיור פרטי בסטון טאון, אתר מורשת עולמית של אונסק״ו', 'שקיעה על סירת דאו מסורתית', 'יום ספא, או יום בלי שום תוכנית'], ['A short direct flight from the Serengeti to Zanzibar', 'Snorkelling on coral reef', 'A private walk through Stone Town, a UNESCO World Heritage Site', 'A sunset on a traditional dhow', 'A spa day, or a day with no plan at all']))}</div>
 ${B.plate('zanzibar')}</div></section>
<section class="band paper2"><div class="wrap">${B.lodgeGallery(lang, LODGES.filter((l) => l.area.en === 'Zanzibar'))}</div></section>
${B.cta(lang, t('המסע המלא, מהסוואנה לחוף', 'The whole journey, from savanna to shore'), t('נבנה לכם את השילוב הנכון, לפי החודש והקצב שמתאים לכם.', 'We will build the right combination for your month and pace.'))}`,
  };
};

function audiencePage(lang, key) {
  const t = B.x(lang);
  const d = {
    'family-safari': {
      title: t('ספארי משפחתי בטנזניה, כולל בר ובת מצווה', 'Family safari in Tanzania, including bar and bat mitzvah'), crumb: t('ספארי משפחתי', 'Family safari'), scene: 'savanna',
      description: t('ספארי פרטי למשפחות בטנזניה: קצב מותאם לילדים, חדרים משפחתיים, גילאים מתאימים, ומסע לחגיגת בר או בת מצווה.', 'A private family safari in Tanzania: a child-friendly pace, family suites, age guidance, and a journey to celebrate a bar or bat mitzvah.'),
      lede: t('ילדים זוכרים ספארי לכל החיים. אנחנו בונים את הימים כך שגם הם, וגם אתם, ייהנו מכל רגע.', 'Children remember a safari for life. We shape the days so that they, and you, enjoy every moment.'),
      points: t([['קצב של ילדים', 'יציאות קצרות יותר, הפסקות בלודג׳ בשעות החמות, ומדריך שיודע לספר סיפור.'], ['חדרים משפחתיים', 'סוויטות משפחתיות או חדרים צמודים. רוב הלודג׳ים נותנים הנחה לילדים עד גיל 12.'], ['בר ובת מצווה', 'טקס אישי מול הנוף, ארוחת חגיגה פרטית בבוש, ותיעוד מקצועי בתיאום מראש.'], ['גילאים ובטיחות', 'בכדור פורח גיל המינימום הוא לרוב 7, ובחלק מהלודג׳ים יש מגבלות גיל. נבנה את המסלול סביב זה.']],
        [['A child’s pace', 'Shorter drives, lodge breaks in the hot hours, and a guide who tells a good story.'], ['Family suites', 'Family suites or connecting rooms. Most lodges reduce rates for children under 12.'], ['Bar & bat mitzvah', 'A personal ceremony with a view, a private celebration dinner in the bush, and professional photography arranged in advance.'], ['Ages and safety', 'The balloon minimum age is often 7 and some lodges have age limits. We build the route around that.']]),
    },
    'honeymoon-safari': {
      title: t('ירח דבש בטנזניה ובזנזיבר', 'Honeymoon in Tanzania & Zanzibar'), crumb: t('ירח דבש', 'Honeymoon'), scene: 'zanzibar',
      description: t('ירח דבש של ספארי פרטי וזנזיבר: כדור פורח בזריחה, ארוחות פרטיות בבוש, לודג׳ים אינטימיים וחוף לבן בסוף.', 'A honeymoon of private safari and Zanzibar: a sunrise balloon, private bush dinners, intimate lodges and a white beach to finish.'),
      lede: t('רק שניכם, מדריך אחד וכל הסרנגטי. ואחר כך האוקיינוס.', 'Just the two of you, one guide and the whole Serengeti. Then the ocean.'),
      points: t([['אינטימיות', 'לודג׳ים קטנים עם מעט חדרים, ושטחים פרטיים ברמת Ultra.'], ['רגעים פרטיים', 'ארוחת ערב לאור פנסים בבוש, ארוחת בוקר בשטח, ושקיעה על דאו.'], ['כדור פורח', 'ריחוף בזריחה מעל העדרים, עם שמפניה בנחיתה.'], ['זמן לנוח', 'שלושה לילות בזנזיבר, ועוד לילה אם רוצים.']],
        [['Intimacy', 'Small lodges with few rooms, and private land at Ultra level.'], ['Private moments', 'A lantern-lit bush dinner, breakfast in the field and a sunset dhow.'], ['Balloon', 'A sunrise float over the herds with champagne on landing.'], ['Time to rest', 'Three nights in Zanzibar, or more if you like.']]),
    },
    'private-safari': {
      title: t('ספארי פרטי בטנזניה: רכב, מדריך וקצב משלכם', 'Private safari in Tanzania: your own vehicle, guide and pace'), crumb: t('ספארי פרטי', 'Private safari'), scene: 'crater',
      description: t('מה ההבדל בין ספארי פרטי לטיול מאורגן, למי זה מתאים, ואיך בונים ספארי פרטי לקבוצה קטנה של חברים או משפחה מורחבת.', 'How a private safari differs from a group tour, who it suits, and how we build one for a small group of friends or extended family.'),
      lede: t('לא תחלקו רכב עם זרים, ולא תעזבו נמר באמצע כי הקבוצה ממהרת.', 'You will not share a vehicle with strangers or leave a leopard because the group is in a hurry.'),
      points: t([['רכב לכל 4', 'לנד קרוזר עם גג נפתח, וכל אחד יושב ליד חלון.'], ['מדריך בכיר', 'מדריך מוסמך שמלווה אתכם לכל אורך הספארי.'], ['קבוצות קטנות', 'עד 8 עד 12 מטיילים, עם כמה רכבים ומדריכים, ולפעמים מחנה שלם רק לכם.'], ['קצב שלכם', 'יוצאים מתי שרוצים ונשארים כמה שרוצים.']],
        [['One vehicle per four', 'A pop-up-roof Land Cruiser where everyone has a window seat.'], ['A senior guide', 'A qualified guide with you for the whole safari.'], ['Small groups', 'Parties of 8 to 12 with several vehicles and guides, sometimes with a whole camp to yourselves.'], ['Your pace', 'Leave when you like and stay as long as you like.']]),
    },
  }[key];
  return {
    title: d.title, crumb: d.crumb, description: d.description, scene: d.scene,
    hero: { short: true, title: d.crumb, lede: d.lede },
    body: `
<section class="band"><div class="wrap"><div class="cols">${d.points.map(([h, p]) => `<div class="note"><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
<section class="band paper2"><div class="wrap"><div class="head-row"><h2>${t('המסלול הבסיסי', 'The core route')}</h2><a class="btn ghost" href="${href('journeys')}">${t('המסלול המלא', 'Full route')}</a></div>${B.itinerary(lang, 6)}</div></section>
<section class="band"><div class="wrap">${B.inclExcl(lang)}</div></section>
${B.cta(lang, t('ספרו לנו מי מצטרף', 'Tell us who is coming'), t('נתאים את המסלול לגילאים, לחודש ולמה שאתם רוצים לחגוג.', 'We will tailor the route to the ages, the month and what you want to celebrate.'))}`,
  };
}
['family-safari', 'honeymoon-safari', 'private-safari'].forEach((k) => (pages[k] = (lang) => audiencePage(lang, k)));

module.exports = { pages, LODGES };
