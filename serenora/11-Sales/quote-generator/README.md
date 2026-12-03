# מחולל הצעות NYIKARA

```
NODE_PATH=$(npm root -g) node make-quote.js my-quote.json        # → out/<quote>-v<n>-<lang>.pdf + .html
```

- **הקלט:** קובץ JSON כמו `sample-quote.json`, עם מסלול (NY01–NY15), רמה, מטיילים ותאריכים. התוכנית היומית, הלודג'ים, מה כלול ומה לא כלול נמשכים אוטומטית מ-`04-Packages/catalog/itineraries.json`.
- **מחיר מודפס רק כשכל התנאים הבאים מתקיימים:**
  - `price.verified = true`, כלומר יש NET וזמינות בכתב מהספקים
  - `owner_approved = true`
  - `valid_until` לא עבר
  - בכל מצב אחר יוצאת הצעת מסלול עם "המחיר יימסר לאחר אימות" וסימן מים "טיוטה".
- **המחיר עצמו** מחושב בגיליון Quotes ב-`10-CRM/NYIKARA-CRM-v3.xlsx`, או במחשבון `05-Pricing/v3/NYIKARA-profitability-calculator.xlsx`. מעתיקים אותו לשדה `total_ils` רק כשהעמודה Client-ready מראה YES.
- **אין להכניס לקובץ** מספרי דרכון, תעודת זהות או כרטיס אשראי.
- **דוגמאות:** `out/Q-0001-v1-he.pdf` ו-`out/Q-0001-v1-en.pdf` (בלי מחיר, כי הנתונים לא מאומתים).
