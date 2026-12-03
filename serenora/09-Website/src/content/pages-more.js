// Supporting pages: about, lodges, seasons, pricing, guide, planner, contact, FAQ and legal.
'use strict';
const S = require('./shared');
const B = require('./blocks');
const { href } = require('../templates');
const { LODGES } = require('./pages-main');

const pages = {};

pages.about = (lang) => {
  const t = B.x(lang);
  return {
    title: t('אודות', 'About'), description: t('מי אנחנו, מה אנחנו עושים ומה לא, ואיך אנחנו עובדים: סטודיו קטן לספארי פרטי יוקרתי בטנזניה, בעברית ובאנגלית.', 'Who we are, what we do and do not do, and how we work: a small studio for private luxury safaris in Tanzania, in Hebrew and English.'),
    scene: 'lodge', hero: { short: true, kicker: S.brand.tagline[lang], title: t('אודות', 'About'), lede: t('סטודיו קטן שמתמחה ביעד אחד: ספארי פרטי ויוקרתי בטנזניה, עם סיום בזנזיבר.', 'A small studio devoted to one destination: private luxury safari in Tanzania, ending in Zanzibar.') },
    body: `
<section class="band"><div class="wrap split" style="align-items:start"><div><h2>${t('למה רק טנזניה', 'Why only Tanzania')}</h2>
 <p>${t('התמקדות ביעד אחד מאפשרת להכיר כל לודג׳, כל טיסה פנימית וכל עונה לעומק. אנחנו לא מוכרים חמישים יעדים. אנחנו מתכננים מסע אחד, ומתכננים אותו טוב.', 'Focusing on one destination lets us know every lodge, every light-aircraft route and every season in depth. We do not sell fifty destinations. We plan one journey and plan it well.')}</p>
 <p>${t('השם NYIKARA נשען על המילה הסווהילית nyika, ״ערבה פתוחה״ או ״בוש״, ונבחר כדי להישמע טוב בעברית ובאנגלית.', 'The name NYIKARA draws on the Swahili word nyika, “open plain” or “bush”, and was chosen to sound right in both Hebrew and English.')}</p></div>
 <div><h2>${t('מה לא תמצאו אצלנו', 'What you will not find here')}</h2>${B.ticks(t(['ביקורות או המלצות שלא נכתבו על ידי לקוחות אמיתיים', 'תמונות שאין לנו זכויות עליהן. כל האיורים באתר מקוריים', '״שותפים״ שלא חתמנו איתם על הסכם', 'מחיר שמוצג כסופי לפני שקיבלנו אישור בכתב מהספקים', 'גבייה לפני שתשתית הגבייה וההגנה על כספי לקוחות מוסדרת'], ['Reviews or testimonials not written by real clients', 'Photographs we do not have rights to. Every illustration here is original', '“Partners” we have not signed an agreement with', 'A price shown as final before suppliers confirm it in writing', 'Payments taken before our payment and client-money protection set-up is in place']), 'ticks excl')}</div></div></section>
<section class="band green"><div class="wrap"><div class="head-row"><h2>${t('איך אנחנו עובדים', 'How we work')}</h2></div><div class="cols">${t([['ישירות מול הלודג׳ים', 'אנחנו מבקשים מחירים וזמינות ישירות מהלודג׳ים ומהמפעילים המקומיים, ומשווים לחבילה של חברת קרקע (DMC).'], ['שקיפות ברכיבים', 'כל רכיב בהצעה מסומן: מחיר מפורסם, הערכה, או מחיר שאושר בכתב.'], ['אחריות ברורה', 'כרטיסי הטיסה מונפקים דרך סוכן כרטיסים מורשה, וביטוח נמכר רק דרך גורם מורשה.']], [['Direct with the lodges', 'We request rates and availability directly from lodges and local operators, and compare them with a ground handler (DMC) package.'], ['Component transparency', 'Every component of a proposal is marked: published rate, estimate, or confirmed in writing.'], ['Clear responsibility', 'Flight tickets are issued through a licensed ticketing agent, and insurance is sold only through a licensed party.']]).map(([h, p]) => `<div class="note"><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
${B.cta(lang, t('נשמח להכיר', 'We would love to meet you'), t('שיחת ייעוץ ראשונה היא ללא עלות וללא התחייבות.', 'A first consultation is free and without commitment.'))}`,
  };
};

pages.lodges = (lang) => {
  const t = B.x(lang);
  const areas = [...new Set(LODGES.map((l) => l.area[lang]))];
  return {
    title: t('לודג׳ים ומחנות בטנזניה ובזנזיבר', 'Lodges and camps in Tanzania & Zanzibar'), crumb: t('לודג׳ים', 'Lodges'),
    description: t('הלודג׳ים והמחנות שאנחנו בוחנים למסע הדגל, לפי אזור ורמה: ארושה, טרנגירי, נגורונגורו, סרנגטי וזנזיבר.', 'The lodges and camps we are evaluating for the flagship journey, by area and level: Arusha, Tarangire, Ngorongoro, Serengeti and Zanzibar.'),
    scene: 'lodge', hero: { short: true, title: t('לודג׳ים ומחנות', 'Lodges & camps'), lede: t('בחירה מצומצמת של מקומות עם אופי, שירות ומיקום נכון. השיבוץ הסופי תלוי בחודש ובזמינות.', 'A tight selection of places with character, service and the right location. Final placement depends on the month and availability.') },
    body: `<section class="band"><div class="wrap">${B.lodgeGallery(lang, LODGES)}</div></section>
<section class="band paper2"><div class="wrap"><h2>${t('לפי אזור', 'By area')}</h2><div class="scroll"><table class="stack"><thead><tr><th>${t('אזור', 'Area')}</th><th>${t('מקום', 'Property')}</th><th>${t('רמה', 'Level')}</th></tr></thead><tbody>${areas.map((a) => LODGES.filter((l) => l.area[lang] === a).map((l) => `<tr><td data-l="${t('אזור', 'Area')}">${a}</td><td data-l="${t('מקום', 'Property')}"><bdi>${l.name}</bdi></td><td data-l="${t('רמה', 'Level')}">${l.tier}</td></tr>`).join('')).join('')}</tbody></table></div>
<p class="small muted">${t('האיורים אינם תמונות של המקומות. תמונות מורשות של הלודג׳ים יתווספו רק לאחר קבלת אישור שימוש מהם.', 'The illustrations are not photographs of the properties. Licensed lodge photography will be added only once the properties grant permission.')}</p></div></section>
${B.cta(lang, t('איזה לודג׳ מתאים לכם?', 'Which lodge suits you?'), t('נמליץ לפי החודש, ההרכב והסגנון שלכם.', 'We will recommend by month, party and style.'))}`,
  };
};

pages['best-time-to-visit'] = (lang) => {
  const t = B.x(lang);
  return {
    title: t('מתי הכי כדאי לטוס לספארי בטנזניה', 'The best time for a Tanzania safari'), crumb: t('מתי לטוס', 'When to go'),
    description: t('מדריך אינטראקטיבי לפי חודשים: מזג אוויר, מיקום העדרים, עומס ורמת מחיר בספארי בטנזניה ובזנזיבר.', 'An interactive month-by-month guide: weather, herd location, crowds and price level for safari in Tanzania and Zanzibar.'),
    scene: 'balloon', hero: { short: true, title: t('מתי לטוס', 'When to go'), lede: t('אין חודש גרוע בטנזניה. יש חודש שמתאים יותר למה שאתם מחפשים.', 'There is no bad month in Tanzania, only the month that suits what you are looking for.') },
    faqLd: [S.faq[lang][1]],
    body: `<section class="band"><div class="wrap">${B.seasonGuide(lang)}</div></section>
<section class="band paper2"><div class="wrap"><div class="cols three">${t([['עונה יבשה (יוני עד אוקטובר)', 'שמיים בהירים, צמחייה דלילה וחיות ליד מקורות מים. הזמן הכי קל לצפייה, וגם הכי עמוס ויקר.'], ['גשמים קצרים (נובמבר עד דצמבר)', 'ממטרים קצרים אחר הצהריים, נוף שמתחיל להוריק, ועדרים בדרך דרומה.'], ['גשמים ארוכים (אפריל עד מאי)', 'הכי ירוק, הכי שקט והכי זול. חלק מהמחנות סגורים. בזנזיבר זו עונה גשומה במיוחד.']], [['Dry season (June to October)', 'Clear skies, thin vegetation and animals near water. The easiest viewing, and also the busiest and most expensive.'], ['Short rains (November to December)', 'Brief afternoon showers, the landscape greening and the herds heading south.'], ['Long rains (April to May)', 'Greenest, quietest and best value. Some camps close. In Zanzibar this is the wettest season.']]).map(([h, p]) => `<div class="note"><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
${B.cta(lang, t('בחרתם חודש?', 'Chosen a month?'), t('נבדוק זמינות ונבנה את המסלול סביבו.', 'We will check availability and build the route around it.'))}`,
  };
};

pages['pricing-guide'] = (lang, ctx) => {
  const t = B.x(lang);
  const drivers = t([['טיסות', 'טיסה ישירה מישראל, ומחלקת עסקים ברמת Ultra.'], ['לינה', 'בדרך כלל החלק הגדול ביותר בעלות. משתנה מאוד לפי העונה.'], ['אגרות שמורות', 'אגרות כניסה ודמי זיכיון שנקבעים על ידי הרשויות בטנזניה, לכל אדם וליום.'], ['מדריך ורכב', 'רכב פרטי ומדריך לכל 4 מטיילים.'], ['טיסות פנימיות', 'מהסרנגטי לזנזיבר, ובעונת החציות גם טיסה לצפון.'], ['שירות וביטחון', 'כיסוי פינוי אווירי, ביטוח הכניסה החובה, ליווי 24/7 ומרווח לשינויי מטבע.']],
    [['Flights', 'A direct flight from Israel, and business class at Ultra level.'], ['Accommodation', 'Usually the largest share of the cost, and highly seasonal.'], ['Park fees', 'Entry and concession fees set by the Tanzanian authorities, per person per day.'], ['Guide & vehicle', 'One private vehicle and guide per four travellers.'], ['Light aircraft', 'Serengeti to Zanzibar, plus a flight north in crossing season.'], ['Service & safety', 'Air evacuation cover, the mandatory entry insurance, 24/7 support and an FX buffer.']]);
  return {
    title: t('כמה עולה ספארי יוקרתי בטנזניה ב־2027', 'What a luxury Tanzania safari costs in 2027'), crumb: t('מדריך מחירים', 'Pricing guide'),
    description: t('מחירים אינדיקטיביים לספארי פרטי יוקרתי בטנזניה וזנזיבר לפי חודש ורמה, מה משפיע על המחיר, ואיך לקרוא הצעת מחיר.', 'Indicative prices for a private luxury safari in Tanzania and Zanzibar by month and level, what drives the price, and how to read a quote.'),
    scene: 'crater', hero: { short: true, title: t('מדריך מחירים', 'Pricing guide'), lede: t('מספרים אמיתיים מהמחירונים שפורסמו, עם הסבר מה כלול ומה עדיין הערכה.', 'Real figures from published rate sheets, with a clear note of what is included and what is still estimated.') },
    faqLd: [S.faq[lang][0]],
    body: `<section class="band"><div class="wrap"><div class="head-row"><h2>${t('לפי חודש, לזוג', 'By month, per couple')}</h2><p>${t('כולל טיסות מישראל, 12 יום. הטווח נע בין מחיר חוזה משוער למחיר מחירון פומבי.', 'Including flights from Israel, 12 days. The range runs from an assumed contract rate to the published rack rate.')}</p></div>
<div class="scroll"><table class="stack"><thead><tr><th>${t('חודש', 'Month')}</th><th>Luxury</th><th>Ultra Luxury</th></tr></thead><tbody>${ctx.monthly.map((r, i) => `<tr><td data-l="${t('חודש', 'Month')}">${S.seasonText[lang].months[i]}</td><td data-l="Luxury" class="num"><bdi dir="ltr">₪${Math.round(r.luxuryNet / 1000)}–${Math.round(r.luxury / 1000)}</bdi>${t(' אלף', 'k')}</td><td data-l="Ultra" class="num"><bdi dir="ltr">₪${Math.round(r.ultraNet / 1000)}–${Math.round(r.ultra / 1000)}</bdi>${t(' אלף', 'k')}</td></tr>`).join('')}</tbody></table></div>
<p class="callout small">${t(`נכון ל־3 בדצמבר 2026, שער דולר ${ctx.fx} ש״ח (בנק ישראל). המחירים אינדיקטיביים ואינם הצעה. ברמת Luxury כ־${ctx.conf.luxury}% מהעלות מבוססת על מחירונים שפורסמו, וברמת Ultra כ־${ctx.conf.ultra}% בלבד. השאר הערכות שיאומתו מול הספקים.`, `As of 3 December 2026, at US$1 = ₪${ctx.fx} (Bank of Israel). Prices are indicative, not an offer. At Luxury level about ${ctx.conf.luxury}% of the cost rests on published rate sheets; at Ultra only about ${ctx.conf.ultra}%. The rest are estimates to be verified with suppliers.`)}</p></div></section>
<section class="band paper2"><div class="wrap"><h2>${t('ממה מורכב המחיר', 'What makes up the price')}</h2><div class="cols three">${drivers.map(([h, p]) => `<div class="note"><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
<section class="band"><div class="wrap split" style="align-items:start"><div><h2>${t('איך משווים הצעות', 'How to compare quotes')}</h2><p>${t('כשמשווים הצעות, בדקו שמדובר באותו דבר: רכב פרטי או משותף, כמה לילות בכל אזור, איזה לודג׳ ואיזה סוג חדר, האם האגרות כלולות, והאם הטיסות מישראל כלולות.', 'When comparing quotes, make sure they describe the same thing: private or shared vehicle, nights per area, which lodge and room type, whether park fees are included, and whether flights from Israel are included.')}</p></div>
<div>${B.ticks(t(['רכב פרטי לאורך כל הספארי?', 'שלושה לילות בסרנגטי, במיקום שמתאים לחודש?', 'אגרות שמורות ודמי זיכיון כלולים?', 'טיסות פנימיות ובינלאומיות כלולות?', 'כדור פורח כלול?', 'מה תנאי הביטול של כל לודג׳?'], ['A private vehicle for the whole safari?', 'Three Serengeti nights in the right area for the month?', 'Park and concession fees included?', 'Domestic and international flights included?', 'Balloon included?', 'What are each lodge’s cancellation terms?']))}</div></div></section>
${B.cta(lang, t('מחיר מדויק לתאריכים שלכם', 'An exact price for your dates'), t('המחשבון נותן טווח. הצעה מדויקת מגיעה אחרי בדיקת זמינות מול הספקים.', 'The estimator gives a range. An exact proposal follows supplier availability checks.'))}`,
  };
};

pages['travel-guide'] = (lang) => {
  const t = B.x(lang);
  const src = [['CDC – Travelers’ Health: Tanzania', 'https://wwwnc.cdc.gov/travel/destinations/traveler/none/tanzania'], ['WHO – International travel and health', 'https://www.who.int/health-topics/travel-and-health'], ['Tanzania Immigration – e-Visa', 'https://visa.immigration.go.tz/'], [t('משרד החוץ – אזהרות מסע', 'Israel Ministry of Foreign Affairs – travel advisories'), 'https://www.gov.il/he/departments/topics/travel-warnings'], [t('משרד הבריאות – חיסונים לנוסעים לחו״ל', 'Israel Ministry of Health – travel vaccinations'), 'https://www.gov.il/he/departments/guides/vaccines-for-travelers-abroad']];
  return {
    title: t('מדריך מעשי לטנזניה וזנזיבר', 'A practical guide to Tanzania & Zanzibar'), crumb: t('מדריך טנזניה', 'Tanzania guide'),
    description: t('ויזה, ביטוח כניסה חובה, בריאות, חיסונים, כסף, תקשורת וציוד לספארי בטנזניה, עם קישורים למקורות רשמיים.', 'Visa, mandatory entry insurance, health and vaccines, money, connectivity and packing for a Tanzania safari, with links to official sources.'),
    scene: 'tarangire', hero: { short: true, title: t('מדריך מעשי', 'Practical guide'), lede: t('כל מה שצריך לדעת לפני הטיסה. מידע רפואי ורשמי מבוסס על מקורות רשמיים, ולא מחליף ייעוץ אישי.', 'What to know before you fly. Medical and official information is drawn from official sources and does not replace personal advice.') },
    body: `<section class="band"><div class="wrap prose">
<h2>${t('ויזה וכניסה', 'Visa and entry')}</h2><p>${t('בעלי דרכון ישראלי צריכים ויזה לטנזניה. אפשר להגיש בקשה מקוונת (e-Visa) באתר הרשמי של רשות ההגירה. דמי ויזת תייר רגילה הם 50 דולר. הדרכון צריך להיות בתוקף לפחות 6 חודשים, עם עמודים ריקים.', 'Israeli passport holders need a visa for Tanzania. You can apply online (e-Visa) through the official immigration portal. The ordinary tourist visa fee is US$50. Your passport must be valid for at least 6 months, with blank pages.')}</p>
<h3>${t('ביטוח כניסה חובה (מ־1 באוקטובר 2026)', 'Mandatory inbound insurance (from 1 October 2026)')}</h3><p>${t('לפי הפרסומים, טנזניה מחייבת כל מבקר זר ברכישת ביטוח כניסה ממשלתי, כ־44 דולר לאדם. הוא לא מחליף ביטוח נסיעות מלא. אנחנו נדאג להסדרתו ונעדכן אם הכללים משתנים.', 'As published, Tanzania requires every foreign visitor to buy a government inbound insurance policy, about US$44 per person. It does not replace full travel insurance. We arrange it and will update you if the rules change.')}</p>
<h2>${t('בריאות', 'Health')}</h2><p>${t('חיסון לקדחת צהובה נדרש רק במקרים מסוימים, בעיקר כשמגיעים ממדינה שיש בה סיכון להדבקה. טנזניה היא אזור מלריה. מומלץ לפנות למרפאת מטיילים לפחות 6 שבועות לפני הנסיעה, לקבלת המלצה אישית על חיסונים ועל טיפול מונע.', 'Yellow fever vaccination is required only in some cases, mainly when arriving from a country with a transmission risk. Tanzania is a malaria area. See a travel clinic at least 6 weeks before departure for personal advice on vaccines and prophylaxis.')}</p>
<p class="callout">${t('אנחנו לא נותנים ייעוץ רפואי. המידע כאן כללי ומפנה למקורות רשמיים.', 'We do not give medical advice. This information is general and points to official sources.')}</p>
<h2>${t('כסף ותקשורת', 'Money and connectivity')}</h2><p>${t('בלודג׳ים משלמים בכרטיס אשראי או בדולרים. כדאי להביא שטרות דולר שהודפסו אחרי 2009 לטיפים. ברוב הלודג׳ים יש Wi-Fi, ובשטח הקליטה משתנה.', 'Lodges accept cards or US dollars. Bring dollar notes printed after 2009 for tips. Most lodges have Wi-Fi, and coverage in the field varies.')}</p>
<h2>${t('מה לארוז', 'What to pack')}</h2>${B.ticks(t(['תיק רך (בטיסות פנימיות יש מגבלה של כ־15 ק״ג, כולל תיק יד)', 'בגדים בצבעי אדמה, שכבות לבוקר קר', 'כובע, משקפי שמש וקרם הגנה', 'משקפת (אחת לכל אחד, אם אפשר)', 'דוחה יתושים', 'מתאם חשמל מסוג G'], ['A soft bag (light aircraft allow about 15 kg including hand luggage)', 'Earth-toned clothing, with layers for cold mornings', 'A hat, sunglasses and sunscreen', 'Binoculars (one each if possible)', 'Insect repellent', 'A type G power adapter']))}
<h2>${t('מקורות רשמיים', 'Official sources')}</h2><ul>${src.map(([n, u]) => `<li><a href="${u}" rel="noopener">${n}</a></li>`).join('')}</ul><p class="small muted">${t('המידע נבדק ב־3 בדצמבר 2026. כללי כניסה משתנים, ולכן בודקים אותם שוב לפני כל טיסה.', 'Checked on 3 December 2026. Entry rules change, so check again before every trip.')}</p>
</div></section>
${B.cta(lang, t('יש שאלה שלא מופיעה כאן?', 'A question not answered here?'), t('נשמח לענות בשיחת ייעוץ.', 'We will gladly answer in a consultation.'))}`,
  };
};

const formFields = (lang, opts = {}) => {
  const t = B.x(lang);
  return `<div class="row2"><div class="field"><label for="f-name">${t('שם מלא', 'Full name')}</label><input id="f-name" name="name" autocomplete="name" required maxlength="80"></div>
<div class="field"><label for="f-email">${t('אימייל', 'Email')}</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="120"></div></div>
<div class="row2"><div class="field"><label for="f-phone">${t('טלפון', 'Phone')}</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30"></div>
<div class="field"><label for="f-pref">${t('איך נחזור אליכם?', 'How should we reply?')}</label><select id="f-pref" name="contactPref"><option value="whatsapp">WhatsApp</option><option value="phone">${t('שיחת טלפון', 'Phone call')}</option><option value="email">${t('אימייל', 'Email')}</option><option value="video">${t('שיחת וידאו', 'Video call')}</option></select></div></div>
${opts.slots ? `<fieldset class="field" style="border:0;padding:0;margin:0 0 18px"><legend class="legend">${t('מתי נוח לכם לשיחת ייעוץ?', 'When suits you for a consultation?')}</legend><div class="chips">${t(['ראשון עד חמישי, בוקר', 'ראשון עד חמישי, צהריים', 'ראשון עד חמישי, ערב', 'שישי בבוקר'], ['Sun–Thu morning', 'Sun–Thu afternoon', 'Sun–Thu evening', 'Friday morning']).map((s, i) => `<label class="chip"><input type="checkbox" name="slots" value="s${i}"><span>${s}</span></label>`).join('')}</div></fieldset>` : ''}
<div class="field"><label for="f-msg">${t('ספרו לנו עוד (לא חובה)', 'Tell us more (optional)')}</label><textarea id="f-msg" name="message" maxlength="2000"></textarea></div>
<div class="hp" aria-hidden="true"><label for="f-web">Website</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
<label class="check"><input type="checkbox" name="consent" required><span>${t('אני מסכים/ה שתיצרו איתי קשר בנוגע לפנייה, לפי ', 'I agree to be contacted about this enquiry, under the ')}<a href="${href('privacy')}">${t('מדיניות הפרטיות', 'privacy policy')}</a>.</span></label>
<p class="small muted">${t('אל תשלחו כאן פרטי אשראי או מספרי דרכון. לא נבקש אותם בטופס.', 'Please do not send card details or passport numbers here. We never ask for them in a form.')}</p>`;
};

pages.plan = (lang) => {
  const t = B.x(lang);
  const months = S.seasonText[lang].months;
  return {
    title: t('תכנון מסע ומחשבון תקציב', 'Plan your journey and estimate a budget'), crumb: t('תכנון מסע', 'Plan a journey'),
    description: t('שאלון קצר ומחשבון תקציב אינדיקטיבי לספארי פרטי בטנזניה וזנזיבר. בחרו חודש, הרכב ורמה, קבלו טווח מחיר וחוברת מסע אישית.', 'A short questionnaire and indicative budget estimator for a private safari in Tanzania and Zanzibar. Choose a month, party and level; get a price range and a personal journey brochure.'),
    scene: 'balloon', hero: { short: true, title: t('בונים את המסע', 'Shape your journey'), lede: t('ארבע שאלות, טווח מחיר מיידי, וחוברת מסע אישית. בלי התחייבות ובלי תשלום.', 'Four questions, an instant price range and a personal journey brochure. No commitment and no payment.') },
    scripts: ['planner.js'],
    body: `<section class="band"><div class="wrap planner" data-planner data-lang="${lang}">
<form class="panel" id="planner" novalidate>
 <div class="steps-nav" aria-hidden="true"><span class="on"></span><span></span><span></span><span></span></div>
 <fieldset class="field" style="border:0;padding:0" data-step="1"><legend class="legend"><h2 style="font-size:clamp(26px,2.6vw,34px)">${t('1. מתי?', '1. When?')}</h2></legend>
  <div class="row2"><div class="field"><label for="p-month">${t('חודש', 'Month')}</label><select id="p-month" name="month">${months.map((m, i) => `<option value="${i + 1}"${i === 7 ? ' selected' : ''}>${m} 2027</option>`).join('')}</select></div>
  <div class="field"><label for="p-flex">${t('גמישות בתאריכים', 'Date flexibility')}</label><select id="p-flex" name="flex"><option value="fixed">${t('תאריכים קבועים', 'Fixed dates')}</option><option value="week">${t('פלוס/מינוס שבוע', 'Plus or minus a week')}</option><option value="month">${t('גמיש בתוך החודש', 'Flexible within the month')}</option></select></div></div>
 </fieldset>
 <fieldset class="field" style="border:0;padding:0" data-step="2"><legend class="legend"><h2 style="font-size:clamp(26px,2.6vw,34px)">${t('2. מי מצטרף?', '2. Who is coming?')}</h2></legend>
  <div class="chips" role="group" aria-label="${t('סוג המסע', 'Type of trip')}">${t([['couple', 'זוג'], ['honeymoon', 'ירח דבש'], ['family', 'משפחה'], ['mitzvah', 'בר/בת מצווה'], ['group', 'קבוצה פרטית']], [['couple', 'Couple'], ['honeymoon', 'Honeymoon'], ['family', 'Family'], ['mitzvah', 'Bar/bat mitzvah'], ['group', 'Private group']]).map(([v, l], i) => `<label class="chip"><input type="radio" name="occasion" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
  <div class="row2" style="margin-top:18px"><div class="field"><label for="p-adults">${t('מבוגרים (18+)', 'Adults (18+)')}</label><input id="p-adults" name="adults" type="number" min="1" max="8" value="2" inputmode="numeric"></div>
  <div class="field"><label for="p-teens">${t('נוער (12–17)', 'Teens (12–17)')}</label><input id="p-teens" name="teens" type="number" min="0" max="4" value="0" inputmode="numeric"></div></div>
  <div class="row2"><div class="field"><label for="p-kids">${t('ילדים (2–11)', 'Children (2–11)')}</label><input id="p-kids" name="kids" type="number" min="0" max="4" value="0" inputmode="numeric"></div><p class="small muted" style="align-self:center">${t('עד 8 מטיילים במחשבון. לקבוצות גדולות יותר נבנה הצעה ידנית.', 'Up to 8 travellers in the estimator. For larger groups we prepare a manual proposal.')}</p></div>
 </fieldset>
 <fieldset class="field" style="border:0;padding:0" data-step="3"><legend class="legend"><h2 style="font-size:clamp(26px,2.6vw,34px)">${t('3. איזו רמה?', '3. Which level?')}</h2></legend>
  <div class="chips">${[['luxury', 'Luxury'], ['ultra', 'Ultra Luxury']].map(([v, l], i) => `<label class="chip"><input type="radio" name="tier" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
  <p class="small muted" style="margin-top:10px"><a href="${href('luxury-safari')}">Luxury</a> · <a href="${href('ultra-luxury-safari')}">Ultra Luxury</a></p>
 </fieldset>
 <fieldset class="field" style="border:0;padding:0" data-step="4"><legend class="legend"><h2 style="font-size:clamp(26px,2.6vw,34px)">${t('4. מה חשוב לכם?', '4. What matters to you?')}</h2></legend>
  <div class="chips">${t(['הנדידה וחציות נהר', 'טורפים וצילום', 'פרטיות ושקט', 'ספא וחוף', 'חוויות לילדים', 'תרבות ומפגשים מקומיים'], ['Migration & river crossings', 'Predators & photography', 'Privacy & quiet', 'Spa & beach', 'Experiences for children', 'Culture & local encounters']).map((l, i) => `<label class="chip"><input type="checkbox" name="interests" value="i${i}"><span>${l}</span></label>`).join('')}</div>
 </fieldset>
 <hr style="border:0;border-top:1px solid var(--rule);margin:28px 0">
 <h2 style="font-size:clamp(26px,2.6vw,34px)">${t('לקבלת הצעה מפורטת', 'For a detailed proposal')}</h2>
 ${formFields(lang, { slots: true })}
 <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px"><button class="btn" type="submit">${t('שליחת הבקשה', 'Send my request')}</button><button class="btn ghost" type="button" data-brochure>${t('יצירת חוברת מסע אישית', 'Create my journey brochure')}</button></div>
 <div class="form-msg" role="status" aria-live="polite" hidden data-form-msg></div>
</form>
<aside class="estimate" aria-live="polite" data-estimate>
 <p class="kicker" style="color:#d2b077;margin:0">${t('הערכה אינדיקטיבית', 'Indicative estimate')}</p>
 <div class="big num" data-e-range>—</div><div class="range" data-e-pp></div>
 <dl><dt>${t('אזור בסרנגטי', 'Serengeti area')}</dt><dd data-e-zone></dd><dt>${t('רכבים פרטיים', 'Private vehicles')}</dt><dd data-e-veh></dd><dt>${t('טיסה בינלאומית', 'International cabin')}</dt><dd data-e-cabin></dd><dt>${t('מבוסס מחירון פומבי', 'Based on published rates')}</dt><dd data-e-conf></dd></dl>
 <p data-e-warn class="small" style="color:#f1c48a" hidden></p>
 <p class="disclaimer">${t('טווח בין מחיר חוזה משוער למחיר מחירון פומבי לשנת 2027, כולל טיסות מישראל. זו אינה הצעת מחיר ואינה מחייבת. מחיר סופי נקבע רק אחרי אישור זמינות ומחיר בכתב מהספקים.', 'A range between an assumed contract rate and the published 2027 rack rate, including flights from Israel. This is not a quote and is not binding. Final prices follow written availability and rates from suppliers.')}</p>
</aside>
</div></section>
<section class="band paper2" id="brochure" hidden data-brochure-out><div class="wrap"></div></section>
<script type="application/json" id="planner-i18n">${JSON.stringify({ lang, months, zones: S.seasonText[lang].zones, itinerary: S.itinerary[lang], inclusions: S.inclusions[lang] })}</script>`,
  };
};

pages.contact = (lang) => {
  const t = B.x(lang);
  return {
    title: t('צור קשר וקביעת שיחת ייעוץ', 'Contact us and book a consultation'), crumb: t('צור קשר', 'Contact'),
    description: t('קביעת שיחת ייעוץ ללא עלות, בעברית או באנגלית, לתכנון ספארי פרטי בטנזניה וזנזיבר.', 'Book a free consultation, in Hebrew or English, to plan a private safari in Tanzania and Zanzibar.'),
    scene: 'lodge', hero: { short: true, title: t('נשמח לשמוע מכם', 'We would love to hear from you'), lede: t('השאירו פרטים ובחרו מתי נוח לכם לדבר. נחזור אליכם תוך יום עסקים אחד.', 'Leave your details and choose when suits you to talk. We reply within one business day.') },
    scripts: ['planner.js'],
    body: `<section class="band"><div class="wrap planner" data-lang="${lang}">
<form class="panel" id="contact-form" novalidate><h2 style="font-size:clamp(26px,2.6vw,34px)">${t('קביעת שיחת ייעוץ', 'Book a consultation')}</h2>${formFields(lang, { slots: true })}
<button class="btn" type="submit">${t('שליחה', 'Send')}</button><div class="form-msg" role="status" aria-live="polite" hidden data-form-msg></div></form>
<aside class="panel" id="whatsapp"><h3>WhatsApp</h3><p class="muted">${S.brand.whatsapp ? `+${S.brand.whatsapp}` : t('מספר הוואטסאפ העסקי יפורסם כאן עם פתיחת ההזמנות. עד אז אפשר להשאיר פרטים בטופס, ונחזור אליכם בוואטסאפ.', 'Our business WhatsApp number will appear here once bookings open. Until then, leave your details in the form and we will reply on WhatsApp.')}</p>
<h3 style="margin-top:28px">${t('שעות פעילות', 'Hours')}</h3><p class="muted">${t('ראשון עד חמישי, 9:00 עד 19:00 (שעון ישראל). בזמן מסע: קו חירום 24/7 למטיילים.', 'Sunday to Thursday, 9:00–19:00 Israel time. During a journey: a 24/7 emergency line for travellers.')}</p>
<h3 style="margin-top:28px">${t('אימייל', 'Email')}</h3><p class="muted">${S.brand.email || t('כתובת האימייל תפורסם עם רכישת הדומיין.', 'Our email address will appear once the domain is registered.')}</p></aside>
</div></section>`,
  };
};

pages.faq = (lang) => {
  const t = B.x(lang);
  return {
    title: t('שאלות ותשובות על ספארי בטנזניה', 'Tanzania safari FAQ'), crumb: t('שאלות ותשובות', 'FAQ'),
    description: t('תשובות ישירות לשאלות על ספארי פרטי בטנזניה: מחיר, עונה, טיסות, ויזה, ביטוח חובה, חיסונים, ילדים ותשלומים.', 'Straight answers on a private Tanzania safari: price, season, flights, visa, mandatory insurance, vaccines, children and payments.'),
    scene: 'crater', hero: { short: true, title: t('שאלות ותשובות', 'Questions & answers') }, faqLd: S.faq[lang],
    body: `<section class="band"><div class="wrap" style="max-width:900px">${B.faqList(lang, S.faq[lang])}</div></section>${B.cta(lang, t('לא מצאתם תשובה?', 'Did not find your answer?'), t('שאלו אותנו ישירות.', 'Ask us directly.'))}`,
  };
};

const legal = (lang, slug, title, sections) => ({
  title, crumb: title, description: title + ' · ' + S.brand.name, hero: false,
  body: `<section class="band"><div class="wrap prose"><h1 style="font-size:clamp(36px,4vw,56px)">${title}</h1><p class="callout">${B.x(lang)('טיוטה לבדיקה משפטית. המסמך אינו בתוקף עד לאישור עורך דין ולהקמת הישות המשפטית.', 'Draft for legal review. This document is not in force until a lawyer approves it and the legal entity is established.')}</p>${sections.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('')}<p class="small muted">${B.x(lang)('עודכן לאחרונה: 3 בדצמבר 2026', 'Last updated: 3 December 2026')}</p></div></section>`,
});

pages.privacy = (lang) => { const t = B.x(lang); return legal(lang, 'privacy', t('מדיניות פרטיות', 'Privacy policy'), t([
  ['איזה מידע אנחנו אוספים', 'שם, אימייל, טלפון, העדפות נסיעה והודעות שאתם שולחים בטפסים. אנחנו לא אוספים בטפסים פרטי אשראי או מספרי דרכון.'],
  ['למה', 'כדי לחזור אליכם, להכין הצעה ולתאם את המסע. לא נמכור את המידע ולא נעביר אותו לצד שלישי, מלבד ספקים שצריכים אותו לביצוע ההזמנה ובהסכמתכם.'],
  ['איפה המידע נשמר', 'במערכת ניהול לקוחות מאובטחת עם גישה מוגבלת. מסמכים רגישים (כמו דרכונים לצורך כרטיסים) יועברו רק בערוץ מאובטח, ונמחק אותם בסיום הצורך.'],
  ['עוגיות ומדידה', 'האתר משתמש במדידת תנועה רק לאחר הסכמה, אם תופעל.'],
  ['הזכויות שלכם', 'אפשר לבקש לעיין במידע, לתקן אותו או למחוק אותו, לפי חוק הגנת הפרטיות, התשמ״א־1981 ותיקון 13.'],
], [
  ['What we collect', 'Name, email, phone, travel preferences and messages you send through forms. We never collect card details or passport numbers through forms.'],
  ['Why', 'To reply, prepare a proposal and arrange your journey. We do not sell your data or share it with third parties, except suppliers who need it to fulfil a booking, with your consent.'],
  ['Where it is kept', 'In a secured CRM with restricted access. Sensitive documents (such as passports for ticketing) are exchanged only over a secure channel and deleted once no longer needed.'],
  ['Cookies and analytics', 'The site uses traffic measurement only after consent, if enabled.'],
  ['Your rights', 'You may ask to see, correct or delete your data under the Israeli Privacy Protection Law, 1981, and its Amendment 13.'],
])); };
pages.accessibility = (lang) => { const t = B.x(lang); return legal(lang, 'accessibility', t('הצהרת נגישות', 'Accessibility statement'), t([
  ['המחויבות שלנו', 'האתר נבנה לפי תקן ישראלי 5568 ו־WCAG 2.1 ברמה AA: ניווט מלא במקלדת, טקסט חלופי, ניגודיות צבעים, תמיכה בקוראי מסך ובהגדלת טקסט, וכיבוי אנימציות לפי הגדרות המכשיר.'],
  ['מגבלות ידועות', 'המפה והאיורים הם המחשה בלבד, וכל המידע שבהם מופיע גם בטקסט.'],
  ['רכז נגישות', 'פרטי רכז הנגישות יפורסמו עם הקמת החברה. עד אז אפשר לפנות דרך טופס יצירת הקשר.'],
], [
  ['Our commitment', 'This site is built to Israeli Standard 5568 and WCAG 2.1 AA: full keyboard navigation, text alternatives, colour contrast, screen reader and text-zoom support, and reduced motion when your device asks for it.'],
  ['Known limitations', 'The map and illustrations are decorative, and everything they show also appears as text.'],
  ['Accessibility coordinator', 'The coordinator’s details will be published once the company is established. Until then, please use the contact form.'],
])); };
pages.terms = (lang) => { const t = B.x(lang); return legal(lang, 'terms', t('תנאי שימוש', 'Terms of use'), t([
  ['מידע באתר', 'המידע והמחירים באתר אינדיקטיביים ואינם הצעה מחייבת. כל הזמנה כפופה להצעה כתובה, לאישור זמינות ולתנאי הספקים.'],
  ['הזמנות ותשלומים', 'בשלב זה האתר אינו מקבל הזמנות או תשלומים. תנאי הזמנה, ביטול והחזרים יפורסמו לפני פתיחת ההזמנות.'],
  ['קניין רוחני', 'האיורים, הטקסטים והעיצוב באתר מקוריים ושייכים לבעלי האתר. שמות הלודג׳ים והמותגים שייכים לבעליהם.'],
  ['קישורים חיצוניים', 'קישורים למקורות רשמיים ניתנים לנוחות בלבד.'],
], [
  ['Site information', 'Information and prices on this site are indicative and not a binding offer. Every booking is subject to a written proposal, availability and supplier terms.'],
  ['Bookings and payments', 'The site does not take bookings or payments at this stage. Booking, cancellation and refund terms will be published before bookings open.'],
  ['Intellectual property', 'The illustrations, text and design are original and belong to the site owner. Lodge names and brands belong to their owners.'],
  ['External links', 'Links to official sources are provided for convenience only.'],
])); };

module.exports = { pages };
