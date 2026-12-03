// Content shared by all pages: brand, navigation, itinerary, seasons, route map and FAQ.
'use strict';

const brand = {
  name: 'NYIKARA',
  workingNameNote: 'Recommended name (see 08-Brand/NAME-DECISION.md). The previous working name SERENORA conflicts with an active UK travel company.',
  tagline: { he: 'האמנות השקטה של הספארי הפרטי', en: 'The quiet art of the private safari' },
  baseUrl: 'https://www.nyikara.com',
  email: '', // not created yet (blocked: domain purchase needs approval)
  whatsapp: '', // not created yet (blocked: business number needs approval)
  leadEndpoint: '/api/lead',
};

const nav = {
  he: [['catalog', 'המסעות'], ['great-migration', 'הנדידה הגדולה'], ['lodges', 'לודג׳ים'], ['compare', 'השוואה'], ['best-time-to-visit', 'מתי לטוס'], ['about', 'אודות']],
  en: [['catalog', 'Journeys'], ['great-migration', 'The Migration'], ['lodges', 'Lodges'], ['compare', 'Compare'], ['best-time-to-visit', 'When to go'], ['about', 'About']],
};

const ui = {
  he: { plan: 'תכנון מסע', skip: 'דילוג לתוכן', menu: 'תפריט', langName: 'English', langCode: 'en', home: 'בית',
    draft: 'גרסת תצוגה מקדימה. התוכן בטיוטה, לא מוצגים מחירים עד לאימות מול ספקים, ועדיין לא ניתן להזמין.',
    wa: 'שיחה בוואטסאפ', footAbout: 'ספארי פרטי יוקרתי בטנזניה, עם סיום בזנזיבר. מתכננים כל מסע מאפס, ומלווים אתכם בעברית מהשיחה הראשונה ועד הנחיתה בבית.',
    footCols: ['מסעות', 'תכנון', 'החברה'], rights: 'כל הזכויות שמורות', more: 'לפרטים',
  },
  en: { plan: 'Plan a journey', skip: 'Skip to content', menu: 'Menu', langName: 'עברית', langCode: 'he', home: 'Home',
    draft: 'Preview build. Content is in draft, no prices are shown until verified with suppliers, and bookings are not open yet.',
    wa: 'Chat on WhatsApp', footAbout: 'Private luxury safaris in Tanzania, ending in Zanzibar. Every journey is planned from scratch, with Hebrew and English support from the first call until you land back home.',
    footCols: ['Journeys', 'Planning', 'Company'], rights: 'All rights reserved', more: 'Discover',
  },
};

const footLinks = {
  he: [
    [['catalog', 'כל המסעות'], ['journeys', 'מסע הדגל'], ['luxury-safari', 'ספארי Luxury'], ['ultra-luxury-safari', 'ספארי Ultra Luxury'], ['safari-zanzibar', 'ספארי וזנזיבר'], ['family-safari', 'ספארי משפחתי'], ['honeymoon-safari', 'ירח דבש']],
    [['plan', 'שאלון תכנון'], ['budget-planner', 'מחשבון תקציב'], ['compare', 'השוואת רמות'], ['best-time-to-visit', 'מתי לטוס'], ['pricing-guide', 'מדריך מחירים'], ['travel-guide', 'מדריך טנזניה'], ['guide-visa-entry', 'ויזה וכניסה'], ['guide-health-vaccines', 'בריאות וחיסונים'], ['guide-flights-from-israel', 'טיסות מישראל'], ['guide-safety', 'בטיחות'], ['faq', 'שאלות ותשובות'], ['private-safari', 'ספארי פרטי']],
    [['about', 'אודות'], ['contact', 'צור קשר'], ['privacy', 'פרטיות'], ['accessibility', 'הצהרת נגישות'], ['terms', 'תנאי שימוש']],
  ],
  en: [
    [['catalog', 'All journeys'], ['journeys', 'The flagship journey'], ['luxury-safari', 'Luxury safari'], ['ultra-luxury-safari', 'Ultra Luxury safari'], ['safari-zanzibar', 'Safari & Zanzibar'], ['family-safari', 'Family safari'], ['honeymoon-safari', 'Honeymoon']],
    [['plan', 'Journey quiz'], ['budget-planner', 'Budget planner'], ['compare', 'Compare levels'], ['best-time-to-visit', 'When to go'], ['pricing-guide', 'Pricing guide'], ['travel-guide', 'Tanzania guide'], ['guide-visa-entry', 'Visa & entry'], ['guide-health-vaccines', 'Health & vaccines'], ['guide-flights-from-israel', 'Flights from Israel'], ['guide-safety', 'Safety'], ['faq', 'FAQ'], ['private-safari', 'Private safari']],
    [['about', 'About'], ['contact', 'Contact'], ['privacy', 'Privacy'], ['accessibility', 'Accessibility'], ['terms', 'Terms']],
  ],
};

// The flagship 12-day / 11-night journey. Placement in the Serengeti changes with the month.
const itinerary = {
  he: [
    ['יום 1', 'נחיתה בקילימנג׳רו, בוקר באחוזת קפה', 'טיסה ישירה בלילה מתל אביב ונחיתה בבוקר. המדריך הפרטי שלכם מחכה ביציאה. נוסעים לאחוזת קפה בארושה, נחים, ובערב עוברים יחד על המסלול כולו.', 'ארושה · לילה אחד'],
    ['יום 2', 'טרנגירי: עצי באובב ועדרי פילים', 'נסיעה של כשעתיים וחצי דרומה. אחר הצהריים יוצאים לספארי ראשון לאורך נהר טרנגירי, האזור שבו מתרכזים עדרי פילים גדולים בעונה היבשה.', 'טרנגירי · לילה 1 מתוך 2'],
    ['יום 3', 'יום שלם בשמורה, בקצב שלכם', 'יוצאים עם אור ראשון, עוצרים לארוחת בוקר בשטח וחוזרים ללודג׳ בשעות החמות. בגרסת ה־Ultra מתווספים ספארי רגלי וספארי לילה בשטח פרטי.', 'טרנגירי · לילה 2 מתוך 2'],
    ['יום 4', 'אל רמות נגורונגורו', 'עולים לרמה הירוקה דרך מניארה וכפר מטו וא מבו. אחר הצהריים פנוי: חוות קפה, הליכה בגבעות, או מנוחה מול הנוף.', 'נגורונגורו · לילה 1 מתוך 2'],
    ['יום 5', 'יורדים אל המכתש עם הזריחה', 'יום שלם על קרקעית המכתש: אריות, קרנפים שחורים, פלמינגו ועדרי זברות על רקע הקירות. פיקניק פרטי ליד אגם קטן.', 'נגורונגורו · לילה 2 מתוך 2'],
    ['יום 6', 'אל הסרנגטי, לפי מיקום העדרים', 'בדצמבר עד מרץ נוסעים דרך ערוץ אולדוואי אל מישורי ההמלטה בדרום. ביולי עד אוקטובר טסים בטיסה פנימית קצרה לצפון, אל אזור החצייה של נהר המארה.', 'סרנגטי · לילה 1 מתוך 3'],
    ['יום 7', 'כדור פורח בזריחה', 'המראה לפני הזריחה, ריחוף שקט מעל המישורים וארוחת בוקר עם שמפניה בשטח. אחר כך ספארי עם המדריך, בלי לוח זמנים קבוע.', 'סרנגטי · לילה 2 מתוך 3'],
    ['יום 8', 'יום עם העדרים', 'יום שלם בשטח, בעקבות מה שקורה באותו בוקר: חציית נהר, ציד, או שעות של שקט מול עדר. ארוחת ערב פרטית בבוש.', 'סרנגטי · לילה 3 מתוך 3'],
    ['יום 9', 'מהבוש אל האוקיינוס', 'ספארי בוקר אחרון וטיסה ישירה מהסרנגטי לזנזיבר. מגיעים לחוף לפני השקיעה.', 'זנזיבר · לילה 1 מתוך 3'],
    ['יום 10', 'זנזיבר בקצב איטי', 'שנירקול בשונית, סיור פרטי בסטון טאון הישנה, או יום שלם בלי לזוז מהחוף.', 'זנזיבר · לילה 2 מתוך 3'],
    ['יום 11', 'שקיעה על דאו מסורתית', 'יום פנוי, ובערב הפלגה פרטית לשקיעה על סירת דאו.', 'זנזיבר · לילה 3 מתוך 3'],
    ['יום 12', 'הביתה', 'העברה פרטית לשדה התעופה וטיסה חזרה לישראל.', ''],
  ],
  en: [
    ['Day 1', 'Kilimanjaro at first light, then a coffee estate', 'An overnight direct flight from Tel Aviv lands in the morning. Your private guide meets you on arrival. Drive to a coffee estate in Arusha, rest, and go over the whole route together in the evening.', 'Arusha · 1 night'],
    ['Day 2', 'Tarangire: baobabs and elephant herds', 'About two and a half hours south. In the afternoon you take your first game drive along the Tarangire River, where large elephant herds gather in the dry season.', 'Tarangire · night 1 of 2'],
    ['Day 3', 'A full day in the park, at your pace', 'Out at first light, breakfast in the bush, back to the lodge for the hottest hours. Ultra Luxury adds a walking safari and a night drive on private land.', 'Tarangire · night 2 of 2'],
    ['Day 4', 'Up to the Ngorongoro highlands', 'Climb onto the green highlands via Manyara and the village of Mto wa Mbu. The afternoon is open: a coffee farm, a walk in the hills, or simply the view.', 'Ngorongoro · night 1 of 2'],
    ['Day 5', 'Down into the crater at sunrise', 'A full day on the crater floor: lions, black rhino, flamingos and zebra herds against the caldera walls. A private picnic beside a small lake.', 'Ngorongoro · night 2 of 2'],
    ['Day 6', 'Into the Serengeti, wherever the herds are', 'From December to March you drive via Olduvai Gorge to the southern calving plains. From July to October a short scheduled flight takes you north to the Mara River crossings.', 'Serengeti · night 1 of 3'],
    ['Day 7', 'Balloon flight at dawn', 'Lift-off before sunrise, a silent drift over the plains and a champagne breakfast in the bush. Then game drives with your guide, with no fixed schedule.', 'Serengeti · night 2 of 3'],
    ['Day 8', 'A day with the herds', 'A full day out, following whatever the morning brings: a river crossing, a hunt, or hours of quiet beside a herd. A private bush dinner.', 'Serengeti · night 3 of 3'],
    ['Day 9', 'From the bush to the ocean', 'One last morning drive, then a direct light-aircraft flight from the Serengeti to Zanzibar. You reach the beach before sunset.', 'Zanzibar · night 1 of 3'],
    ['Day 10', 'Zanzibar, slowly', 'Snorkel the reef, take a private walk through old Stone Town, or stay on the beach all day.', 'Zanzibar · night 2 of 3'],
    ['Day 11', 'Sunset on a traditional dhow', 'A free day, then a private sunset sail on a dhow.', 'Zanzibar · night 3 of 3'],
    ['Day 12', 'Home', 'Private transfer to the airport and your flight back to Israel.', ''],
  ],
};

const inclusions = {
  he: ['טיסות מישראל וחזרה (טיסה ישירה כשיש), כולל כבודה', 'טיסות פנימיות בקלות, כולל מהסרנגטי לזנזיבר', 'מדריך ספארי פרטי ובכיר וג׳יפ לנד קרוזר עם גג נפתח, רק בשבילכם', 'לודג׳ים ומחנות נבחרים, וכל הארוחות בזמן הספארי', 'כל אגרות השמורות, דמי הזיכיון ודמי הירידה למכתש', 'טיסה בכדור פורח מעל הסרנגטי', 'שלושה לילות במלון יוקרה בזנזיבר', 'כל ההעברות, פרטיות בלבד', 'סיוע בהסדרת ויזה וביטוח הכניסה החובה של טנזניה', 'שירות בעברית לפני הטיסה ובמהלכה, וקו חירום פעיל 24/7'],
  en: ['Flights from Israel and back (direct where available), with luggage', 'Light-aircraft flights in Tanzania, including Serengeti to Zanzibar', 'A senior private guide and a pop-up-roof Land Cruiser used only by you', 'Hand-picked lodges and camps, all meals while on safari', 'All park, concession and crater fees', 'A hot-air balloon flight over the Serengeti', 'Three nights at a luxury resort in Zanzibar', 'All transfers, private only', 'Help with your visa and Tanzania’s mandatory entry insurance', 'Hebrew and English support before and during the trip, with a 24/7 emergency line'],
};
const exclusions = {
  he: ['ביטוח נסיעות פרטי, שמומלץ לרכוש דרך סוכן ביטוח מורשה', 'טיפים למדריכים ולצוותים (נמליץ על סכומים מקובלים)', 'משקאות פרימיום, ספא וקניות', 'שינויים שאתם מבקשים אחרי האישור, לפי תנאי הספקים'],
  en: ['Personal travel insurance, best bought through a licensed insurance agent', 'Gratuities for guides and staff (we suggest customary amounts)', 'Premium drinks, spa treatments and shopping', 'Changes you request after confirmation, under supplier terms'],
};

// Season guide. Indicators are qualitative (1–5). The price index comes from our 2027 price book (luxury couple, rack basis).
const seasons = [
  { m: 1, zone: 'south', herd: 5, weather: 4, crowds: 3, price: 4 }, { m: 2, zone: 'south', herd: 5, weather: 4, crowds: 3, price: 4 },
  { m: 3, zone: 'south', herd: 4, weather: 3, crowds: 2, price: 3 }, { m: 4, zone: 'central', herd: 3, weather: 1, crowds: 1, price: 1 },
  { m: 5, zone: 'central', herd: 3, weather: 2, crowds: 1, price: 1 }, { m: 6, zone: 'west_central', herd: 4, weather: 5, crowds: 3, price: 4 },
  { m: 7, zone: 'north', herd: 5, weather: 5, crowds: 5, price: 5 }, { m: 8, zone: 'north', herd: 5, weather: 5, crowds: 5, price: 5 },
  { m: 9, zone: 'north', herd: 5, weather: 5, crowds: 4, price: 5 }, { m: 10, zone: 'north', herd: 4, weather: 4, crowds: 3, price: 5 },
  { m: 11, zone: 'central', herd: 3, weather: 3, crowds: 2, price: 3 }, { m: 12, zone: 'south', herd: 4, weather: 3, crowds: 4, price: 4 },
];
const seasonText = {
  he: {
    months: ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'],
    zones: { south: 'דרום הסרנגטי ונדוטו', central: 'מרכז הסרנגטי', west_central: 'המרכז והמסדרון המערבי', north: 'צפון הסרנגטי ונהר המארה' },
    labels: ['העדרים', 'מזג אוויר', 'עומס', 'רמת מחיר'],
    notes: {
      1: 'עונת ההמלטה. מאות אלפי גנו ממליטים במישורי הדשא הקצר, והטורפים בעקבותיהם. מתאים מאוד למשפחות ולצילום.',
      2: 'שיא ההמלטה. זה אולי החודש הטוב ביותר לראות ציד. חם ויבש ברובו, עם ממטרים קצרים אחר הצהריים.',
      3: 'העדרים עדיין בדרום, והגשמים הארוכים מתקרבים. המחירים נוחים יותר.',
      4: 'עונת הגשמים הארוכים. חלק מהמחנות סגורים, והנוף ירוק ושקט. מתאים למי שמחפש פרטיות ומחיר נמוך, בתיאום ציפיות.',
      5: 'סוף הגשמים. העדרים מתחילים לנוע צפונה ומערבה. מחירי עונה ירוקה.',
      6: 'העדרים במסדרון המערבי ועוברים את נהר הגרומטי. העונה היבשה מתחילה.',
      7: 'תחילת עונת החציות של נהר המארה. העונה המבוקשת בשנה, ולכן כדאי להזמין לפחות 9 עד 12 חודשים מראש.',
      8: 'שיא החציות בצפון. מבחינתנו זה הזמן שבו טיסה פנימית לצפון חוסכת יום שלם בדרכים.',
      9: 'החציות נמשכות, ויש מעט פחות מבקרים מאשר באוגוסט. מזג אוויר מצוין.',
      10: 'העדרים מתחילים לחזור דרומה. עדיין יבש, ויש פחות רכבים.',
      11: 'הגשמים הקצרים. העדרים חוצים את מרכז הסרנגטי בדרכם דרומה. ירוק, שקט ומשתלם.',
      12: 'העדרים מגיעים לדרום. חופשת חנוכה וסוף השנה מבוקשות מאוד, ולכן מזמינים מוקדם.',
    },
  },
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    zones: { south: 'Southern Serengeti & Ndutu', central: 'Central Serengeti', west_central: 'Central & Western Corridor', north: 'Northern Serengeti & Mara River' },
    labels: ['Herds', 'Weather', 'Crowds', 'Price level'],
    notes: {
      1: 'Calving season. Hundreds of thousands of wildebeest give birth on the short-grass plains, with predators close behind. Excellent for families and photography.',
      2: 'Peak calving, and perhaps the best month to witness a hunt. Mostly warm and dry, with short afternoon showers.',
      3: 'The herds are still in the south and the long rains approach. Prices ease.',
      4: 'The long rains. Some camps close and the landscape turns green and quiet. Right for travellers who want privacy and value, with clear expectations.',
      5: 'The rains end and the herds start moving north and west. Green-season rates.',
      6: 'The herds are in the Western Corridor and cross the Grumeti River. The dry season begins.',
      7: 'Mara River crossings begin. This is the most requested season, so book 9 to 12 months ahead.',
      8: 'Peak crossings in the north. A short scheduled flight north saves a full day on the road.',
      9: 'Crossings continue, with slightly fewer visitors than August. Superb weather.',
      10: 'The herds begin to drift south. Still dry, with fewer vehicles.',
      11: 'The short rains. The herds cross the central Serengeti on their way south. Green, quiet and good value.',
      12: 'The herds reach the south. Hanukkah and year-end dates are in high demand, so book early.',
    },
  },
};

// Route map stops. Coordinates are schematic, on a 1000x1000 board. The map is not to scale.
const stops = [
  { id: 'jro', x: 735, y: 395, he: ['קילימנג׳רו (JRO)', 'נחיתה. טיסה ישירה מתל אביב'], en: ['Kilimanjaro (JRO)', 'Arrival. Direct flight from Tel Aviv'] },
  { id: 'arusha', x: 650, y: 420, he: ['ארושה', 'לילה ראשון באחוזת קפה'], en: ['Arusha', 'First night on a coffee estate'] },
  { id: 'tarangire', x: 615, y: 560, he: ['טרנגירי', 'פילים ובאובבים · 2 לילות'], en: ['Tarangire', 'Elephants and baobabs · 2 nights'] },
  { id: 'ngorongoro', x: 470, y: 455, he: ['נגורונגורו', 'המכתש · 2 לילות'], en: ['Ngorongoro', 'The crater · 2 nights'] },
  { id: 'serengeti', x: 330, y: 330, he: ['סרנגטי', 'בעקבות העדרים · 3 לילות'], en: ['Serengeti', 'Following the herds · 3 nights'] },
  { id: 'zanzibar', x: 905, y: 860, he: ['זנזיבר', 'אוקיינוס הודי · 3 לילות'], en: ['Zanzibar', 'Indian Ocean · 3 nights'] },
];

const faq = {
  he: [
    ['כמה עולה ספארי פרטי יוקרתי בטנזניה?', 'זה תלוי בעיקר בחודש, ברמת הלודג׳ים ובמספר המטיילים. בשוק הישראלי פורסמו בדצמבר 2026 מחירי "החל מ־" של כ־2,050 עד 7,490 דולר לאדם כולל טיסה, ומומחי יוקרה בינלאומיים מפרסמים כ־7,250 עד 21,600 דולר לאדם בלי טיסה. NYIKARA לא מפרסמת מחיר לפני שאומת מול הספקים לתאריכים שלכם. במדריך המחירים יש פירוט של הטווחים ושל האגרות הרשמיות.'],
    ['מתי הכי כדאי לנסוע?', 'לחציות נהר המארה: יולי עד אוקטובר. להמלטה ולטורפים: ינואר ופברואר. לשקט, לירוק ולמחיר נוח: נובמבר, מרץ ואפריל עד מאי, אם יודעים מה לצפות. במדריך העונות שלנו יש פירוט לפי חודש.'],
    ['האם יש טיסה ישירה מישראל?', 'כן. בזמן הכתיבה (דצמבר 2026) מתפרסמות טיסות ישירות מתל אביב לקילימנג׳רו ולזנזיבר של חברות ישראליות, כ־5.5 עד 6 שעות טיסה. לוחות הזמנים משתנים לפי עונה, ואנחנו בודקים אותם מחדש לכל מסע.'],
    ['צריך ויזה? ומה עם ביטוח החובה החדש?', 'בעלי דרכון ישראלי צריכים ויזה לטנזניה (דמי ויזה רגילה: 50 דולר). מאז 1 באוקטובר 2026 טנזניה גם מחייבת כל מבקר זר ברכישת ביטוח כניסה ממשלתי (44 דולר לפי הפרסומים). אנחנו מסדירים את שניהם, אבל הם לא מחליפים ביטוח נסיעות מלא.'],
    ['האם צריך חיסונים?', 'חיסון לקדחת צהובה נדרש רק במקרים מסוימים, למשל כשמגיעים ממדינה שיש בה סיכון. לגבי מלריה וחיסונים נוספים, ההמלצה היא להתייעץ עם מרפאת מטיילים לפחות 6 שבועות לפני הטיסה. אנחנו לא נותנים ייעוץ רפואי.'],
    ['זה מתאים לילדים?', 'מאוד. רוב הלודג׳ים מקבלים ילדים, וחלקם מציעים חדרים משפחתיים ותוכניות לילדים. לכדור הפורח בדרך כלל יש גיל מינימום (לרוב 7), ויש לודג׳ים עם מגבלות גיל. בונים את המסלול לפי גילאי הילדים.'],
    ['למה פרטי ולא טיול מאורגן?', 'בספארי פרטי הרכב, המדריך והקצב שייכים רק לכם. אתם עוצרים כמה שרוצים מול נמר על עץ, יוצאים מתי שמתאים לכם, וכל הלוגיסטיקה בנויה סביבכם.'],
    ['איך עובד התשלום?', 'אחרי שאתם מאשרים הצעה, משלמים מקדמה ואת היתרה במועד שנקבע לפי תנאי הספקים (בלודג׳ים מובילים התנאי המקובל הוא כ־45 יום לפני ההגעה). אנחנו לא גובים כסף ולא מוכרים מסעות לפני שתשתית הגבייה וההגנה על כספי הלקוחות מוסדרות במלואן.'],
  ],
  en: [
    ['How much does a private luxury safari in Tanzania cost?', 'It depends mostly on the month, the lodge level and the number of travellers. In December 2026 Israeli operators published “from” prices of about US$2,050–7,490 per person including flights, and international luxury specialists about US$7,250–21,600 per person excluding flights. NYIKARA does not publish a price until it is verified with suppliers for your dates. Our pricing guide details the ranges and the official fees.'],
    ['When is the best time to go?', 'For the Mara River crossings: July to October. For calving and predator action: January and February. For quiet, green landscapes and value: November, March, and April to May if you know what to expect. Our season guide breaks it down by month.'],
    ['Is there a direct flight from Israel?', 'Yes. At the time of writing (December 2026), Israeli carriers publish direct flights from Tel Aviv to Kilimanjaro and to Zanzibar, about 5.5 to 6 hours. Schedules vary by season and we re-check them for every journey.'],
    ['Do I need a visa? What about the new mandatory insurance?', 'Israeli passport holders need a visa for Tanzania (ordinary visa fee: US$50). Since 1 October 2026 Tanzania also requires every foreign visitor to buy a government inbound insurance (US$44 as published). We handle both, but neither replaces full travel insurance.'],
    ['Do I need vaccinations?', 'Yellow fever vaccination is required only in specific cases, such as arriving from a country with a transmission risk. For malaria and other vaccines, consult a travel clinic at least 6 weeks before departure. We do not give medical advice.'],
    ['Is it suitable for children?', 'Very much so. Most lodges welcome children, and some offer family suites and children’s programmes. Balloon flights usually have a minimum age (often 7), and some lodges have age limits. We build the route around your children’s ages.'],
    ['Why private rather than a group tour?', 'On a private safari the vehicle, the guide and the pace are yours alone. You stay as long as you like with a leopard in a tree, set out when it suits you, and all the logistics are built around you.'],
    ['How do payments work?', 'Once you approve a proposal, you pay a deposit and the balance on a date set by supplier terms (about 45 days before arrival is common at leading lodges). We do not collect money or sell journeys until our payment and client-money protection set-up is fully in place.'],
  ],
};

module.exports = { brand, nav, ui, footLinks, itinerary, inclusions, exclusions, seasons, seasonText, stops, faq };
