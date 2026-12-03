# ספר 03 · Supplier Directory
קובץ הנתונים: `supplier-directory.csv`, ובו **109 ספקים** (101 ספקי מסע ועוד 8 ספקי תשתית). אף ספק לא נוצר איתו קשר, ואף ספק אינו "שותף".

## בדיקת אתרים (3 בדצמבר 2026, אוטומטית)
- 91 אתרים מחזירים 200 OK.
- 8 מחזירים 403, כלומר חוסמים בוטים. האתר קיים, ויש לבדוק ידנית.
- 10 לא נגישים או איטיים מסביבת הבדיקה (Lake Masek, Kibo Safaris, Northern Air, Knight Support, Turkish, Qatar, flydubai, e-Visa portal, Issta, Diesenhaus). יש לבדוק ידנית.

## כיסוי רכיבים קריטיים (לפחות 2 חלופות לכל רכיב)
| רכיב | ראשי | חלופות |
|---|---|---|
| לינה ארושה | Arusha Coffee Lodge | Rivertrees, Kili Villa, Legendary Lodge |
| טרנגירי | Tarangire Treetops / Chem Chem | Lemala Mpingo, Oliver's, Kuro, Sanctuary Swala |
| נגורונגורו | The Manor / &Beyond Crater Lodge | Entamanu, The Highlands, Lemala Osonjoi, Gibb's Farm, Serena |
| סרנגטי | Pioneer/Migration Camp / Four Seasons / Klein's | Nomad Lamai, Asilia Sayari/Namiri, Lemala Kuria/Ewanjan, Bushtops, Singita |
| זנזיבר | Zuri / Mnemba | Kilindi, The Residence, Baraza, Melia, Xanadu, Zawadi |
| רכב ומדריך פרטי | The Luxury Africa (DMC) | Tanganyika Expeditions, Ranger, Hoopoe, Roy, Asilia/Nomad private guiding |
| טיסות פנימיות | Coastal Aviation | Auric Air, Flightlink, Air Excel, Regional Air |
| כדור פורח | Serengeti Balloon Safaris | Kilimanjaro Balloon Safaris, Adventures Aloft |
| פינוי רפואי | AMREF Flying Doctors | Knight Support, Global Rescue |
| טיסה בינלאומית | Arkia (JRO), Israir (ZNZ) | Ethiopian (ADD), Turkish, Qatar, flydubai |
| כרטוס | (לבחירה) | Issta, Ophir, Diesenhaus, Gulliver, Eshet, Flying Carpet, Amsalem |

## תבנית רשומת ספק
כל שורה כוללת את השדות: מזהה, קטגוריה, שם, אתר, אזור, תפקיד, רכיב קריטי, בדיקת אתר, סטטוס קשר, איש קשר, אימייל, טלפון, האם התקבל NET, תוקף מחירים, תנאי תשלום, תנאי ביטול, עמלה/NET, תנאי אשראי, ביטוח/רישיון, דירוג, הערות. אותה תבנית נמצאת בגיליון Suppliers ב־CRM.
