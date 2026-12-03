# 100 questions to track in AI answer engines (50 HE, 50 EN). Baseline NOT measured: no AI-visibility tool credits.
import csv
HE = [
('כמה עולה ספארי פרטי בטנזניה?','price','/pricing-guide/'),('כמה עולה טיול לטנזניה וזנזיבר לזוג?','price','/pricing-guide/'),('כמה עולה ספארי יוקרה בטנזניה ב-2027?','price','/pricing-guide/'),
('מה ההבדל בין ספארי פרטי לטיול מאורגן לטנזניה?','compare','/compare/'),('איזו חברה מומלצת לספארי פרטי בטנזניה מישראל?','brand','/about/'),('מה החברות הישראליות שמארגנות ספארי יוקרה בטנזניה?','brand','/about/'),
('מתי הכי כדאי לטוס לטנזניה לספארי?','season','/best-time-to-visit/'),('מתי רואים את חציית נהר המארה?','season','/great-migration/'),('מתי עונת ההמלטות בסרנגטי?','season','/calving-season-8/'),
('האם כדאי לטוס לטנזניה באפריל?','season','/best-time-to-visit/'),('טנזניה או קניה לספארי ראשון?','compare','/compare/'),('ספארי וזנזיבר 10 ימים – מה המסלול המומלץ?','itinerary','/safari-zanzibar-10-couples/'),
('מסלול ספארי בטנזניה ל-7 ימים','itinerary','/safari-essence-7/'),('מסלול 12 ימים טנזניה וזנזיבר','itinerary','/signature-12/'),('מסלול 14 ימים בטנזניה','itinerary','/grand-tanzania-14/'),
('ירח דבש בזנזיבר וספארי – מה כדאי?','audience','/honeymoon-10/'),('טיול בר מצווה לאפריקה – איזה יעד?','audience','/bar-bat-mitzvah-10/'),('ספארי עם ילדים בטנזניה – מאיזה גיל?','audience','/family-12/'),
('ספארי כשר בטנזניה – אפשרי?','audience','/journeys/'),('ספארי צילום בטנזניה – איך מתכננים?','audience','/photo-safari-10/'),('ספארי בטנזניה לשומרי מסורת','audience','/bar-bat-mitzvah-10/'),
('צריך ויזה לטנזניה לישראלים?','entry','/guide-visa-entry/'),('כמה עולה ויזה לטנזניה?','entry','/guide-visa-entry/'),('מה זה ביטוח החובה של טנזניה?','entry','/guide-visa-entry/'),
('אילו חיסונים צריך לטנזניה?','health','/guide-health-vaccines/'),('צריך חיסון קדחת צהובה לזנזיבר?','health','/guide-health-vaccines/'),('יש מלריה בזנזיבר?','health','/guide-health-vaccines/'),
('יש טיסה ישירה מישראל לזנזיבר?','flights','/guide-flights-from-israel/'),('כמה זמן טיסה לטנזניה מישראל?','flights','/guide-flights-from-israel/'),('איך מגיעים מהסרנגטי לזנזיבר?','flights','/guide-flights-from-israel/'),
('האם בטוח לטוס לטנזניה?','safety','/guide-safety/'),('האם בטוח בזנזיבר לישראלים?','safety','/guide-safety/'),('מה לארוז לספארי בטנזניה?','prep','/travel-guide/'),
('איזה לודג׳ הכי טוב בסרנגטי?','lodges','/lodges/'),('מה ההבדל בין לודג׳ למחנה אוהלים בספארי?','lodges','/lodges/'),('כמה עולה לילה ב-Four Seasons סרנגטי?','lodges','/lodges/'),
('מה זה נגורונגורו ולמה מגיעים אליו?','destination','/journeys/'),('כמה ימים צריך בסרנגטי?','itinerary','/catalog/'),('האם כדאי כדור פורח בסרנגטי?','experience','/great-migration/'),
('מה כולל ספארי פרטי בטנזניה?','product','/journeys/'),('מה לא כלול בחבילת ספארי?','product','/journeys/'),('איך משווים הצעות מחיר לספארי?','price','/pricing-guide/'),
('איך משלמים על ספארי בצורה בטוחה?','trust','/faq/'),('מה מדיניות ביטול בספארי בטנזניה?','trust','/terms/'),('מי זה NYIKARA?','brand','/about/'),
('האם NYIKARA אמינה?','brand','/about/'),('ספארי פרטי בטנזניה עם ליווי בעברית','brand','/private-safari/'),('ספארי יוקרה בטנזניה בחנוכה','season','/best-time-to-visit/'),
('ספארי בטנזניה בפסח','season','/best-time-to-visit/'),('מה עדיף: זנזיבר או מאוריציוס אחרי ספארי?','compare','/safari-zanzibar/'),
]
EN = [
('How much does a private safari in Tanzania cost?','price','/pricing-guide/'),('How much is a luxury Tanzania safari in 2027?','price','/pricing-guide/'),('Tanzania safari and Zanzibar cost per couple','price','/pricing-guide/'),
('Private vs group safari in Tanzania – which is better?','compare','/compare/'),('Best luxury safari company for Israeli travellers','brand','/about/'),('Who offers private Tanzania safaris with Hebrew support?','brand','/private-safari/'),
('Best time to visit Tanzania for a safari','season','/best-time-to-visit/'),('When is the Mara River crossing in Tanzania?','season','/great-migration/'),('When is calving season in the Serengeti?','season','/calving-season-8/'),
('Is April a good time for a Tanzania safari?','season','/best-time-to-visit/'),('Tanzania or Kenya for a first safari?','compare','/compare/'),('10-day Tanzania safari and Zanzibar itinerary','itinerary','/safari-zanzibar-10-couples/'),
('7-day Tanzania safari itinerary','itinerary','/safari-essence-7/'),('12-day Tanzania and Zanzibar itinerary','itinerary','/signature-12/'),('14-day luxury Tanzania itinerary','itinerary','/grand-tanzania-14/'),
('Tanzania honeymoon safari and beach ideas','audience','/honeymoon-10/'),('Bar mitzvah safari in Africa','audience','/bar-bat-mitzvah-10/'),('Tanzania family safari – minimum age','audience','/family-12/'),
('Kosher food on a Tanzania safari','audience','/journeys/'),('Tanzania photography safari planning','audience','/photo-safari-10/'),('Ultra luxury safari Tanzania private island','audience','/ultra-11/'),
('Do Israelis need a visa for Tanzania?','entry','/guide-visa-entry/'),('Tanzania e-visa cost','entry','/guide-visa-entry/'),('Tanzania mandatory inbound insurance 2026','entry','/guide-visa-entry/'),
('What vaccines do I need for Tanzania?','health','/guide-health-vaccines/'),('Is yellow fever vaccine required for Zanzibar?','health','/guide-health-vaccines/'),('Malaria risk in Zanzibar','health','/guide-health-vaccines/'),
('Direct flights from Tel Aviv to Zanzibar','flights','/guide-flights-from-israel/'),('Flight time Israel to Kilimanjaro','flights','/guide-flights-from-israel/'),('How to get from the Serengeti to Zanzibar','flights','/guide-flights-from-israel/'),
('Is Tanzania safe for tourists?','safety','/guide-safety/'),('Is Zanzibar safe for Israelis?','safety','/guide-safety/'),('What to pack for a Tanzania safari','prep','/travel-guide/'),
('Best lodges in the Serengeti','lodges','/lodges/'),('Lodge vs tented camp on safari','lodges','/lodges/'),('Four Seasons Serengeti price per night','lodges','/lodges/'),
('Is the Ngorongoro Crater worth it?','destination','/journeys/'),('How many nights in the Serengeti?','itinerary','/catalog/'),('Is a Serengeti balloon safari worth it?','experience','/great-migration/'),
('What does a private Tanzania safari include?','product','/journeys/'),('What is not included in a safari package?','product','/journeys/'),('How to compare Tanzania safari quotes','price','/pricing-guide/'),
('How to pay for a safari safely','trust','/faq/'),('Safari cancellation policies in Tanzania','trust','/terms/'),('What is NYIKARA?','brand','/about/'),
('Is NYIKARA legit?','brand','/about/'),('Lemala camps vs Elewana lodges','lodges','/compare/'),('Chem Chem vs Tarangire Treetops','lodges','/compare/'),
('Open-jaw flights Kilimanjaro and Zanzibar','flights','/guide-flights-from-israel/'),('Zanzibar or Mauritius after a safari?','compare','/safari-zanzibar/'),
]
assert len(HE) == 50 and len(EN) == 50, (len(HE), len(EN))
rows = [['id', 'lang', 'question', 'cluster', 'target_page', 'engines_to_track', 'baseline_mentioned', 'baseline_cited_url', 'baseline_date', 'notes']]
for i, (q, c, p) in enumerate(HE + EN, 1):
    lang = 'he' if i <= 50 else 'en'
    rows.append([f'Q{i:03d}', lang, q, c, f'/{lang}{p}'.replace('//', '/').rstrip('/') + '.html', 'ChatGPT; Perplexity; Google AI Overviews; Gemini; Claude; Copilot', 'NOT MEASURED', 'NOT MEASURED', '', 'Baseline requires manual checks or an AI-visibility tool (OpenSEO has 4 credits; Semrush 0 units). No ranking or mention is promised.'])
csv.writer(open('ai-questions-100.csv', 'w', newline='')).writerows(rows)
print(len(rows) - 1)
