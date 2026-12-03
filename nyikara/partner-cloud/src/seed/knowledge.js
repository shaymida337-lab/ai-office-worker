'use strict';
// Knowledge base seed. Every APPROVED item restates content NYIKARA itself published on its site
// (preview build, checked 3 Dec 2026) and links that page as its source. Items whose business answer
// has not been decided yet are seeded as PENDING with no answer, so the Concierge opens a clarification
// instead of inventing one. Official rules (visa, insurance, health) carry a 90-day re-check date.
const SITE = 'https://www.nyikara.com/en/';
const V = '2026-12-03';
const RECHECK = '2027-03-03';

const K = (category, q_en, a_en, q_he, a_he, page, extra = {}) => ({
  category, q_en, a_en, q_he, a_he,
  source_label: `NYIKARA site — ${page}`, source_url: SITE + page + '.html',
  verified_at: V, valid_until: extra.valid_until || null, status: 'approved', access: extra.access || 'agent', tags: extra.tags || '',
});
const PENDING = (category, q_en, q_he, tags) => ({
  category, q_en, q_he, a_en: null, a_he: null, source_label: null, source_url: null,
  verified_at: null, valid_until: null, status: 'pending', access: 'agent', tags,
});

module.exports = [
  // Company & positioning
  K('company', 'What is NYIKARA?', 'A small studio devoted to one destination: private luxury safaris in Tanzania, ending in Zanzibar, planned from scratch with Hebrew and English support.',
    'מה זה NYIKARA?', 'סטודיו קטן שמתמחה ביעד אחד: ספארי יוקרה פרטי בטנזניה שמסתיים בזנזיבר, מתוכנן מאפס, עם ליווי בעברית ובאנגלית.', 'about', { tags: 'brand,about' }),
  K('company', 'Where does the name NYIKARA come from?', 'It draws on the Swahili word nyika, “open plain” or “bush”, and was chosen to sound right in both Hebrew and English.',
    'מאיפה מגיע השם NYIKARA?', 'מהמילה הסווהילית nyika — “מישור פתוח” או “בוש”. השם נבחר כך שיישמע טוב בעברית ובאנגלית.', 'about', { tags: 'brand,name' }),
  K('company', 'Why does NYIKARA sell only Tanzania?', 'Focusing on one destination lets the team know every lodge, light-aircraft route and season in depth. NYIKARA plans one journey and plans it well rather than selling fifty destinations.',
    'למה NYIKARA מוכרת רק טנזניה?', 'התמקדות ביעד אחד מאפשרת להכיר לעומק כל לודג׳, כל נתיב טיסה קלה וכל עונה. לא מוכרים חמישים יעדים — מתכננים מסע אחד, ומתכננים אותו היטב.', 'about', { tags: 'brand,positioning' }),
  K('company', 'What will clients never see from NYIKARA?', 'Reviews not written by real clients; photographs without usage rights; “partners” without a signed agreement; a price shown as final before suppliers confirm it in writing; payments taken before the payment and client-money protection set-up is in place.',
    'מה לקוחות לעולם לא יראו מ־NYIKARA?', 'ביקורות שלא נכתבו על ידי לקוחות אמיתיים; תמונות ללא זכויות שימוש; “שותפים” ללא הסכם חתום; מחיר שמוצג כסופי לפני אישור כתוב מהספקים; גביית תשלום לפני שהסדרי התשלום והגנת כספי הלקוחות מוכנים.', 'about', { tags: 'trust,policy' }),
  K('company', 'How are proposal components marked?', 'Every component of a proposal is marked as a published rate, an estimate, or confirmed in writing.',
    'איך מסומנים רכיבי הצעה?', 'כל רכיב בהצעה מסומן: תעריף מפורסם, הערכה, או מאושר בכתב.', 'about', { tags: 'trust,quotes' }),
  K('company', 'Who issues flight tickets and insurance?', 'Flight tickets are issued through a licensed ticketing agent, and insurance is sold only through a licensed party.',
    'מי מנפיק כרטיסי טיסה וביטוח?', 'כרטיסי טיסה מונפקים דרך סוכן כרטיסים מורשה, וביטוח נמכר רק דרך גורם מורשה.', 'about', { tags: 'operations,licensing' }),

  // Pricing & bookings
  K('payments', 'Can I quote a NYIKARA price to a client today?', 'Only a price produced by the Partner Cloud quote engine from approved, in-date supplier rates is final. NYIKARA does not publish an unverified price; until rates are verified for the client’s dates, tell the client a verified proposal will follow.',
    'אפשר לתת היום ללקוח מחיר של NYIKARA?', 'רק מחיר שהופק במנוע ההצעות מתעריפי ספקים מאושרים ובתוקף הוא סופי. NYIKARA לא מפרסמת מחיר שלא אומת; עד שהתעריפים מאומתים לתאריכי הלקוח, אומרים ללקוח שתגיע הצעה מאומתת.', 'pricing-guide', { tags: 'price,quote' }),
  K('payments', 'What does the market publish for luxury Tanzania safaris?', 'Read on 3 Dec 2026: Israeli-market tours including flights about US$2,050–7,490 per person (6–13 days, 9 operators); international luxury specialists excluding flights about US$7,250–21,600 per person (7–13 nights, 5 operators). “From” prices usually exclude peak season, single rooms and extras. These are market ranges, not NYIKARA prices.',
    'מה טווחי המחירים בשוק לספארי יוקרה בטנזניה?', 'נכון ל־3.12.2026: טיולים בשוק הישראלי כולל טיסות — כ־2,050–7,490 $ לאדם (6–13 ימים, 9 מפעילים); מומחי יוקרה בינלאומיים ללא טיסות — כ־7,250–21,600 $ לאדם (7–13 לילות, 5 מפעילים). מחירי “החל מ־” בדרך כלל לא כוללים עונת שיא, חדר יחיד ותוספות. אלה טווחי שוק — לא מחירי NYIKARA.', 'pricing-guide', { tags: 'price,market', valid_until: RECHECK }),
  K('payments', 'What makes up the price of a journey?', 'Flights; accommodation (usually the largest and most seasonal share); park entry and concession fees set by Tanzanian authorities; one private vehicle and guide per four travellers; light aircraft (Serengeti–Zanzibar, plus a northern flight in crossing season); service and safety (air evacuation cover, mandatory entry insurance, 24/7 support and an FX buffer).',
    'ממה מורכב מחיר המסע?', 'טיסות; לינה (בדרך כלל החלק הגדול והעונתי ביותר); דמי כניסה ושימור שקובעות רשויות טנזניה; רכב פרטי ומדריך לכל ארבעה נוסעים; טיסות קלות (סרנגטי–זנזיבר, ובעונת המעברים גם טיסה צפונה); שירות ובטיחות (כיסוי פינוי אווירי, ביטוח כניסה חובה, תמיכה 24/7 ומרווח מטבע).', 'pricing-guide', { tags: 'price,components' }),
  K('payments', 'How do payments work?', 'Once a client approves a proposal they pay a deposit and the balance on a date set by supplier terms (about 45 days before arrival is common at leading lodges). NYIKARA does not collect money or sell journeys until its payment and client-money protection set-up is fully in place.',
    'איך עובדים התשלומים?', 'לאחר אישור ההצעה משלמים מקדמה, והיתרה במועד שנקבע לפי תנאי הספקים (בלודג׳ים מובילים נפוץ כ־45 יום לפני ההגעה). NYIKARA לא גובה כסף ולא מוכרת מסעות עד שהסדרי התשלום והגנת כספי הלקוחות מוכנים במלואם.', 'faq', { tags: 'payments,deposit' }),
  K('payments', 'Are bookings open?', 'Not yet. The site states that bookings and payments are not taken at this stage; booking, cancellation and refund terms will be published before bookings open. In the Partner Cloud, agents can open availability requests, which NYIKARA checks with suppliers — no binding booking or payment is taken.',
    'האם ההזמנות פתוחות?', 'עדיין לא. האתר מציין שבשלב זה לא מתקבלות הזמנות ותשלומים, ותנאי הזמנה, ביטול והחזר יפורסמו לפני פתיחת ההזמנות. בפורטל אפשר לפתוח בקשת זמינות ש־NYIKARA בודקת מול הספקים — ללא הזמנה מחייבת וללא תשלום.', 'terms', { tags: 'booking,status' }),
  PENDING('payments', 'What are the cancellation and refund terms?', 'מהם תנאי הביטול וההחזר?', 'cancellation,refund'),
  PENDING('payments', 'What deposit percentage does NYIKARA require?', 'מה אחוז המקדמה ש־NYIKARA דורשת?', 'deposit'),
  PENDING('commissions', 'What commission does an agent earn?', 'כמה עמלה מקבל סוכן?', 'commission'),
  PENDING('commissions', 'When and how are commissions paid?', 'מתי ואיך משולמות עמלות?', 'commission,payout'),
  PENDING('payments', 'Is client money protected (trust account / bonding)?', 'האם כספי הלקוחות מוגנים (חשבון נאמנות / ערבות)?', 'protection,trust'),

  // Seasons & migration
  K('seasons', 'When is the best time to go?', 'For Mara River crossings: July to October. For calving and predator action: January and February. For quiet, green landscapes and value: November, March, and April to May if the client knows what to expect.',
    'מתי הזמן הטוב ביותר לנסוע?', 'למעברי נהר המארה: יולי עד אוקטובר. להמלטות ולפעילות טורפים: ינואר ופברואר. לנופים ירוקים ושקטים ולתמורה טובה: נובמבר, מרץ, ואפריל–מאי למי שיודע למה לצפות.', 'faq', { tags: 'season,when' }),
  K('seasons', 'What is the dry season like?', 'June to October: clear skies, thin vegetation and animals near water. The easiest viewing, and also the busiest and most expensive.',
    'איך העונה היבשה?', 'יוני עד אוקטובר: שמיים בהירים, צמחייה דלילה ובעלי חיים קרוב למים. הצפייה הקלה ביותר — וגם העמוסה והיקרה ביותר.', 'best-time-to-visit', { tags: 'season,dry' }),
  K('seasons', 'What are the short rains?', 'November to December: brief afternoon showers, the landscape greening and the herds heading south.',
    'מה הם הגשמים הקצרים?', 'נובמבר עד דצמבר: ממטרים קצרים אחר הצהריים, הנוף מוריק והעדרים נעים דרומה.', 'best-time-to-visit', { tags: 'season,rain' }),
  K('seasons', 'What are the long rains?', 'April to May: greenest, quietest and best value. Some camps close. In Zanzibar this is the wettest season.',
    'מה הם הגשמים הארוכים?', 'אפריל עד מאי: הירוק, השקט והמשתלם ביותר. חלק מהמחנות סגורים. בזנזיבר זו העונה הגשומה ביותר.', 'best-time-to-visit', { tags: 'season,rain,closures' }),
  K('migration', 'What is the Great Migration?', 'Around one and a half million wildebeest, with zebra and gazelle, travel a circuit of some 800 km each year following rain and grass. It is a continuous movement, not one event.',
    'מהי הנדידה הגדולה?', 'כמיליון וחצי גנו, יחד עם זברות וצבאים, נעים מדי שנה במעגל של כ־800 ק״מ בעקבות הגשם והעשב. זו תנועה מתמשכת, לא אירוע בודד.', 'great-migration', { tags: 'migration' }),
  K('migration', 'Where are the herds month by month?', 'General pattern used by NYIKARA routing: Jan–Mar south (calving, Ndutu), Apr–May central, Jun west-central, Jul–Oct north (Mara crossings), Nov central, Dec south. Timing shifts with the rains; it is not a guarantee. The north needs a fly-in from Manyara to Kogatende plus a repositioned vehicle.',
    'איפה העדרים בכל חודש?', 'הדפוס הכללי שלפיו NYIKARA מתכננת: ינואר–מרץ דרום (המלטות, נדוטו), אפריל–מאי מרכז, יוני מערב־מרכז, יולי–אוקטובר צפון (מעברי המארה), נובמבר מרכז, דצמבר דרום. התזמון משתנה עם הגשמים ואינו מובטח. לצפון נדרשת טיסה ממניארה לקוגטנדה ורכב שמוצב מראש.', 'great-migration', { tags: 'migration,zones' }),
  K('migration', 'Can we promise a river crossing?', 'No. Timing shifts year to year with the rains. NYIKARA routes on current field reports and never promises a specific event such as a crossing.',
    'אפשר להבטיח מעבר נהר?', 'לא. התזמון משתנה משנה לשנה לפי הגשמים. NYIKARA מתכננת לפי דיווחי שטח עדכניים ולעולם לא מבטיחה אירוע מסוים כמו מעבר.', 'great-migration', { tags: 'migration,promise,objection' }),
  K('migration', 'When should crossing-season trips be booked?', 'July–October is the most requested and most expensive season; book 9 to 12 months ahead.',
    'מתי להזמין טיול בעונת המעברים?', 'יולי–אוקטובר היא העונה המבוקשת והיקרה ביותר; מומלץ להזמין 9 עד 12 חודשים מראש.', 'great-migration', { tags: 'migration,booking-window' }),
  K('migration', 'What are the shoulder months?', 'November, March and June: fewer vehicles, gentler prices and green landscapes.',
    'מהם חודשי הביניים?', 'נובמבר, מרץ ויוני: פחות רכבים, מחירים נוחים יותר ונופים ירוקים.', 'great-migration', { tags: 'season,value' }),

  // Product structure
  K('itineraries', 'What is the NYIKARA Signature journey?', 'The flagship: 12 days / 11 nights — Arusha (1), Tarangire (2), Ngorongoro (2), Serengeti (3, positioned for the herds), Zanzibar (3) — with a private Land Cruiser and senior guide and a light-aircraft flight from the Serengeti to Zanzibar.',
    'מהו מסלול Signature של NYIKARA?', 'מסלול הדגל: 12 ימים / 11 לילות — ארושה (1), טרנגירה (2), נגורונגורו (2), סרנגטי (3, לפי מיקום העדרים), זנזיבר (3) — עם לנד קרוזר פרטי ומדריך בכיר וטיסה קלה מהסרנגטי לזנזיבר.', 'signature-12', { tags: 'signature,flagship' }),
  K('itineraries', 'What levels are offered?', 'Four ways to sleep along the same route: Smart Luxury (quality camps, strong value), Signature (one camp family throughout), Classic Luxury (classic lodges with character) and Ultra (the iconic lodges and a private island, business class where available).',
    'אילו רמות אירוח קיימות?', 'ארבע דרכים לישון לאורך אותו מסלול: Smart Luxury (מחנות איכותיים, תמורה חזקה), Signature (משפחת מחנות אחת לאורך כל הדרך), Classic Luxury (לודג׳ים קלאסיים עם אופי) ו־Ultra (הלודג׳ים האיקוניים ואי פרטי, ומחלקת עסקים כשזמינה).', 'compare', { tags: 'tiers,levels' }),
  K('itineraries', 'What is included in a journey?', 'Private Land Cruiser and senior guide throughout the safari; selected lodges on each lodge’s meal basis; park entry and conservation fees; domestic flights and transfers per itinerary; Tanzania e-Visa and mandatory inbound insurance; air evacuation cover; Hebrew 24/7 on-trip support; a personal travel kit.',
    'מה כלול במסע?', 'לנד קרוזר פרטי ומדריך בכיר לאורך הספארי; לינה בלודג׳ים שנבחרו לפי בסיס הארוחות של כל לודג׳; דמי כניסה ושימור; טיסות פנימיות והעברות לפי המסלול; ויזה אלקטרונית לטנזניה וביטוח הכניסה החובה; כיסוי פינוי אווירי; תמיכה בעברית 24/7 במהלך הטיול; ערכת נסיעה אישית.', 'signature-12', { tags: 'inclusions' }),
  K('itineraries', 'How many travellers per vehicle?', 'One private vehicle and guide per four travellers (the photo safari uses up to two per vehicle).',
    'כמה נוסעים ברכב?', 'רכב פרטי ומדריך לכל ארבעה נוסעים (בספארי צילום — עד שניים ברכב).', 'pricing-guide', { tags: 'vehicle' }),
  K('itineraries', 'Private safari or group tour?', 'Private: any date, the vehicle and pace are the client’s, lodges chosen one by one, Hebrew support 24/7. Group: fixed departures, shared vehicles often 6–7 per vehicle, usually cheaper and often with an Israeli tour leader. A group tour suits some travellers well.',
    'ספארי פרטי או טיול מאורגן?', 'פרטי: כל תאריך, הרכב והקצב של הלקוח, לודג׳ים נבחרים אחד־אחד, תמיכה בעברית 24/7. מאורגן: יציאות קבועות, רכב משותף לרוב 6–7 איש, בדרך כלל זול יותר ולעיתים עם מדריך ישראלי. טיול מאורגן מתאים היטב לחלק מהמטיילים.', 'compare', { tags: 'private,group,objection' }),
  K('lodges', 'Are the named lodges NYIKARA partners?', 'No. The lodges named are independent properties NYIKARA is evaluating. Naming them implies no partnership, and final placement depends on availability. Never describe them as partners to a client.',
    'האם הלודג׳ים המוזכרים הם שותפים של NYIKARA?', 'לא. אלה נכסים עצמאיים ש־NYIKARA בוחנת. אזכורם אינו מעיד על שותפות, והשיבוץ הסופי תלוי בזמינות. אין להציג אותם ללקוח כשותפים.', 'lodges', { tags: 'lodges,partnership,trust' }),
  K('lodges', 'Why are there illustrations instead of lodge photos?', 'The illustrations are original and are not photographs of the properties. Licensed lodge photography is added only once the properties grant permission.',
    'למה יש איורים ולא תמונות של הלודג׳ים?', 'האיורים מקוריים ואינם צילומים של הנכסים. צילומי לודג׳ים מורשים יתווספו רק לאחר קבלת אישור מהנכסים.', 'lodges', { tags: 'media,rights' }),

  // Practical
  K('entry', 'Do Israeli passport holders need a visa for Tanzania?', 'Yes. Apply for an e-Visa on Tanzania’s official immigration website. The ordinary single-entry visa fee is US$50 per the official site. The passport must be valid for at least 6 months, with blank pages.',
    'האם בעלי דרכון ישראלי צריכים ויזה לטנזניה?', 'כן. מגישים בקשה לוויזה אלקטרונית באתר ההגירה הרשמי. אגרת ויזה רגילה לכניסה אחת: 50 $ לפי האתר הרשמי. הדרכון צריך להיות בתוקף לפחות 6 חודשים, עם דפים ריקים.', 'guide-visa-entry', { tags: 'visa', valid_until: RECHECK }),
  K('entry', 'What is the Tanzania mandatory inbound insurance?', 'As reported under government notice GN 256/2026, from 1 October 2026 every foreign visitor must buy a government inbound insurance of about US$44. It does not replace full travel insurance.',
    'מהו ביטוח הכניסה החובה לטנזניה?', 'לפי הודעת הממשלה GN 256/2026 כפי שדווחה, מ־1.10.2026 כל מבקר זר חייב לרכוש ביטוח כניסה ממשלתי של כ־44 $. הוא אינו מחליף ביטוח נסיעות מלא.', 'guide-visa-entry', { tags: 'insurance,entry', valid_until: RECHECK }),
  K('entry', 'Does Zanzibar need anything separate?', 'Zanzibar is part of Tanzania and the Tanzanian visa is valid there. Since 1 October 2024 every foreign visitor to Zanzibar must also buy inbound insurance from the Zanzibar Insurance Corporation, sold only on inbound.visitzanzibar.go.tz — required even with other travel insurance. The two entry insurances are separate requirements.',
    'האם לזנזיבר נדרש משהו נפרד?', 'זנזיבר היא חלק מטנזניה והוויזה הטנזנית תקפה בה. מאז 1.10.2024 כל מבקר זר בזנזיבר חייב לרכוש גם ביטוח כניסה מחברת הביטוח של זנזיבר, הנמכר רק באתר inbound.visitzanzibar.go.tz — גם אם יש ביטוח נסיעות אחר. שני ביטוחי הכניסה הם דרישות נפרדות.', 'guide-visa-entry', { tags: 'zanzibar,insurance', valid_until: RECHECK }),
  K('health', 'Is yellow fever vaccination mandatory?', 'Usually only when arriving from a country with transmission risk, including long airport transits there. On a direct flight from Israel it usually does not apply — check the official source for the route. NYIKARA gives no medical advice.',
    'האם חיסון לקדחת צהובה הוא חובה?', 'בדרך כלל רק בהגעה ממדינה עם סיכון הדבקה, כולל קונקשן ארוך שם. בטיסה ישירה מישראל לרוב לא נדרש — יש לבדוק במקור הרשמי לפי המסלול. NYIKARA אינה נותנת ייעוץ רפואי.', 'guide-health-vaccines', { tags: 'health,vaccine', valid_until: RECHECK }),
  K('health', 'What about malaria and vaccines?', 'Parts of Tanzania and Zanzibar carry a malaria risk. Clients should see a travel clinic at least 6 weeks before departure for personal advice. Bite protection is wise either way. Never give medical advice yourself.',
    'מה לגבי מלריה וחיסונים?', 'בחלקים מטנזניה ומזנזיבר יש סיכון למלריה. על הלקוחות לפנות למרפאת מטיילים לפחות 6 שבועות לפני היציאה לייעוץ אישי. הגנה מעקיצות מומלצת בכל מקרה. לעולם אין לתת ייעוץ רפואי בעצמך.', 'guide-health-vaccines', { tags: 'health,malaria' }),
  K('safety', 'Is it safe to travel?', 'Official advisories are the authority: check Israel’s National Security Council travel warnings and Foreign Ministry notices before booking and before flying. On safari: stay in the vehicle near wildlife, follow guide and lodge instructions, do not walk alone at night in unfenced camps.',
    'האם בטוח לנסוע?', 'הסמכות היא ההנחיות הרשמיות: יש לבדוק את אזהרות המל״ל והודעות משרד החוץ לפני ההזמנה ולפני הטיסה. בספארי: נשארים ברכב ליד חיות, מקשיבים למדריך ולצוות הלודג׳, ולא מסתובבים לבד בלילה במחנות לא מגודרים.', 'guide-safety', { tags: 'safety,objection' }),
  K('safety', 'What happens in a medical emergency?', 'Every journey includes air evacuation cover and a 24/7 emergency line. Full medical travel insurance is required and is sold only by a licensed party.',
    'מה קורה במקרה חירום רפואי?', 'כל מסע כולל כיסוי פינוי אווירי וקו חירום 24/7. נדרש ביטוח נסיעות רפואי מלא, הנמכר רק על ידי גורם מורשה.', 'guide-safety', { tags: 'safety,emergency' }),
  K('transport', 'Is there a direct flight from Israel?', 'In December 2026 Israeli carriers published direct flights from Tel Aviv to Kilimanjaro (JRO) and Zanzibar (ZNZ), mainly in certain seasons; about 5.5–6 hours. Otherwise connections run via Addis Ababa, Istanbul, Doha and Dubai. Schedules are re-checked for every journey.',
    'יש טיסה ישירה מישראל?', 'בדצמבר 2026 חברות ישראליות פרסמו טיסות ישירות מתל אביב לקילימנג׳רו (JRO) ולזנזיבר (ZNZ), בעיקר בעונות מסוימות; כ־5.5–6 שעות. אחרת יש קונקשנים דרך אדיס אבבה, איסטנבול, דוחא ודובאי. לוחות הזמנים נבדקים מחדש לכל מסע.', 'guide-flights-from-israel', { tags: 'flights', valid_until: RECHECK }),
  K('transport', 'What is an open-jaw ticket?', 'Land at Kilimanjaro to start the safari and fly home from Zanzibar, without backtracking. A light aircraft links the Serengeti and Zanzibar.',
    'מה זה כרטיס Open-Jaw?', 'נוחתים בקילימנג׳רו לתחילת הספארי וטסים הביתה מזנזיבר, בלי לחזור על עקבותיכם. טיסה קלה מחברת בין הסרנגטי לזנזיבר.', 'guide-flights-from-israel', { tags: 'flights' }),
  K('transport', 'What is the luggage limit on light aircraft?', 'About 15 kg including hand luggage, in a soft bag.',
    'מה מגבלת המטען בטיסות קלות?', 'כ־15 ק״ג כולל תיק יד, בתיק רך.', 'travel-guide', { tags: 'luggage,packing' }),
  K('practical', 'What should clients pack?', 'A soft bag (~15 kg incl. hand luggage), earth-toned clothing with layers for cold mornings, hat, sunglasses and sunscreen, binoculars (one each if possible), insect repellent, a type G power adapter.',
    'מה לארוז?', 'תיק רך (כ־15 ק״ג כולל תיק יד), בגדים בגווני אדמה ושכבות לבקרים קרים, כובע, משקפי שמש וקרם הגנה, משקפת (אחת לכל אחד אם אפשר), דוחה יתושים, מתאם חשמל מסוג G.', 'travel-guide', { tags: 'packing' }),
  K('practical', 'Money and connectivity on safari?', 'Lodges accept cards or US dollars. Bring dollar notes printed after 2009 for tips. Most lodges have Wi-Fi; coverage in the field varies.',
    'כסף ותקשורת בספארי?', 'הלודג׳ים מקבלים כרטיסי אשראי או דולרים. כדאי להביא שטרות דולר שהודפסו אחרי 2009 לטיפים. ברוב הלודג׳ים יש Wi‑Fi; הקליטה בשטח משתנה.', 'travel-guide', { tags: 'money,wifi' }),
  K('families', 'Is it suitable for children?', 'Very much so. Most lodges welcome children, some offer family suites and children’s programmes. Balloon flights usually have a minimum age (often 7) and some lodges have age limits. The route is built around the children’s ages.',
    'האם זה מתאים לילדים?', 'מאוד. רוב הלודג׳ים מקבלים ילדים, וחלקם מציעים סוויטות משפחתיות ותוכניות לילדים. לטיסת כדור פורח יש בדרך כלל גיל מינימום (לרוב 7), ולחלק מהלודג׳ים מגבלות גיל. המסלול נבנה לפי גילי הילדים.', 'faq', { tags: 'family,children' }),

  // Internal — never retrievable by agents
  { category: 'internal', q_en: 'Pricing policy notes', q_he: 'הערות מדיניות תמחור', a_en: 'Internal only. Markup and margin are managed in Admin → Pricing.', a_he: 'פנימי בלבד. מרווח ורווח מנוהלים בניהול ← תמחור.',
    source_label: 'Internal', source_url: null, verified_at: V, valid_until: null, status: 'approved', access: 'internal', tags: 'internal' },
];
