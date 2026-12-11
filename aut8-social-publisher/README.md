# AUT8 Social Publisher
כלי פנימי, בלי שירותים בתשלום. מסך אחד, מותג לכל לשונית.

## התקנה (פעם אחת)
לחיצה כפולה על **Setup.bat** → מתקין Python (אם חסר, חינם), יוצר DB, מייבא `groups.csv` אם קיים, מוריד מודל Ollama אם אין, יוצר משימת Task Scheduler יומית ב-07:00 (`Run-Daily.bat`).
## שימוש יומי
לחיצה כפולה על **Dashboard.bat** → נפתח הדפדפן: "העתק ופתח את הקבוצה" → הדבק ופרסם בפייסבוק → "פורסם – הבא".

## גבולות (מכוונים)
* אין API מורשה לפרסום בקבוצות פייסבוק (הוסר ב-2024) ואין אוטומציית דפדפן: בקבוצות הפרסום ידני, בלחיצה אחת.
* בקבוצות שבהן אתם אדמין/מודרייטור אפשר לתזמן בפייסבוק עצמה (הלוח מסמן אותן).
* פרסום אוטומטי: רק בדפים שלכם (`mode=graph`) דרך Graph API הרשמי, עם טוקן במשתנה סביבה (`token_env`), לא נשמר ב-DB.
* מדידה: קישורי UTM (`utm_content=p<ID>`); כניסות מיובאות מ-Google Analytics (CSV), לידים נרשמים ב"+ליד".

## CSV
`brand,name,url,language,country,permission,topic,rules,mode,target_id,token_env,min_days_between,allow_links` (ראה groups.sample.csv; brand = שם או slug: `nyikara`, `bracha-vehatzlacha`).

## בדיקות
`python tests/e2e_test.py` — Ollama ו-Graph מדומים; בודק לוגיקה בלבד, לא פרסום אמיתי.
