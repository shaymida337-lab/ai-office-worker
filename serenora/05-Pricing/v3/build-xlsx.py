# Builds NYIKARA-profitability-calculator.xlsx: live Excel formulas over the v3 cost rows.
import json, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter as L
D = os.path.dirname(os.path.abspath(__file__))
rows = json.load(open(f'{D}/out/cost-rows.json')); S = json.load(open(f'{D}/out/assume.json')); A = S['A']
wb = Workbook()
H = Font(bold=True, color='FFFFFF'); HF = PatternFill('solid', fgColor='2F3B2A'); IN = PatternFill('solid', fgColor='FFF4D6'); OUT = PatternFill('solid', fgColor='E8F0E3')
B = Font(bold=True); thin = Border(bottom=Side(style='thin', color='CCCCCC'))
def hdr(ws, r, vals):
    for i, v in enumerate(vals, 1):
        c = ws.cell(r, i, v); c.font = H; c.fill = HF; c.alignment = Alignment(wrap_text=True, vertical='center')
def name(n, ref): wb.defined_names[n] = DefinedName(n, attr_text=ref)

# README
ws = wb.active; ws.title = 'README'; ws.sheet_view.rightToLeft = True
for i, t in enumerate([
 'NYIKARA – מחשבון רווחיות (שלב 3)  ·  2026-12-03',
 'מסמך פנימי. אין לפרסם מחירים מתוך הקובץ: רוב העלויות הן מחירי מדף (rack) או הערכות (estimate), לא NET מאומת מספקים.',
 'תאים בצהוב = קלט שאפשר לשנות. תאים בירוק = חישוב (נוסחאות חיות).',
 'גיליון Calculator: בוחרים מסלול, רמה, עונה, מספר מטיילים, מודל רכש וערוץ → מחיר, רווח גולמי, רווח נקי, נקודת איזון ומחיר מינימום ל-₪9,000 רווח גולמי לזוג.',
 'גיליון Bookings_to_target: כמה הזמנות בחודש נדרשות ל-₪50,000 ול-₪100,000 רווח חודשי, לפי תמהיל מוצרים. בדיקת היתכנות בלבד – לא הבטחה.',
 'גיליון Assumptions: כל ההנחות עם סטטוס (estimate / to_confirm / public_third_party). להחליף בנתוני אמת כשיתקבלו הצעות NET.',
 'גיליון Data: עלויות ישירות בדולר מ-engine-v3.js (15 מסלולים × רמות × 4 עונות × 2/4/6/8 מבוגרים × 4 מודלי רכש). נוצר אוטומטית ע"י dump-costs.js.',
 'מודלי רכש: rack = הכול במחיר מדף (ייחוס) · M1 = DMC יחיד · M2 = DMC לספארי + מלון בזנזיבר ישירות · M3 = לודג׳ים ישירות ב-NET (דורש חוזים ונפח) + ספק קרקע נפרד.',
 'מע"מ על המרווח: הנחה שמרנית 18% מתוך המרווח (to_confirm) – חובה לאמת מול רו"ח.',
], 1):
    c = ws.cell(i, 1, t); c.alignment = Alignment(wrap_text=True)
ws['A1'].font = Font(bold=True, size=14); ws.column_dimensions['A'].width = 130

# Assumptions
wa = wb.create_sheet('Assumptions'); hdr(wa, 1, ['key', 'value', 'status', 'note'])
items = [('FX', S['fx'], 'rack_published', 'USD/ILS used across the model'), ('CARD', S['card'], 'estimate', 'Card processing % of sell'),
 ('INST', 0, 'estimate', f"Extra % if offering installments (set {A['installments_extra_pct']['value']})"), ('FXBUF', S['fxbuf'], 'estimate', 'FX buffer % of direct cost'), ('CONT', S['cont'], 'estimate', 'Contingency % of direct cost'),
 ('FXCONS', A['fx_buffer_consumed']['value'], 'estimate', 'Share of FX buffer actually lost'), ('CONTCONS', A['contingency_consumed']['value'], 'estimate', 'Share of contingency actually used'),
 ('VAT', A['vat_on_margin_pct']['value'], 'to_confirm', A['vat_on_margin_pct']['note']), ('RESERVE', A['cancellation_reserve_pct_sell']['value'], 'estimate', 'Cancellation / chargeback reserve % of sell'),
 ('WIREPCT', A['wire_fees_pct_cost']['value'], 'public_third_party', 'Wire/FX transfer cost % of cost'), ('CAC', A['cac_direct_ils']['value'], 'estimate', 'Marketing cost per direct booking (₪). See 12-Marketing/ads CAC model'),
 ('OPS', A['ops_per_booking_ils']['value'], 'estimate', 'Ops per booking (₪)'), ('OPS_rack', A['ops_extra_by_model_ils']['value']['rack'], 'estimate', 'Extra ops – rack'), ('OPS_M1', A['ops_extra_by_model_ils']['value']['M1'], 'estimate', 'Extra ops – M1'),
 ('OPS_M2', A['ops_extra_by_model_ils']['value']['M2'], 'estimate', 'Extra ops – M2'), ('OPS_M3', A['ops_extra_by_model_ils']['value']['M3'], 'estimate', 'Extra ops – M3'),
 ('AGENTPCT', A['agent_commission_pct_sell']['value'], 'estimate', 'Agent commission % of sell (agent channel)'), ('AGENTSUP', A['agent_support_ils']['value'], 'estimate', 'Agent support per booking (₪)'),
 ('TARGET_COUPLE', 9000, 'owner_target', 'Gross profit target per couple (₪)'), ('OVERHEAD', 15000, 'estimate', 'Fixed monthly overhead (₪): accountant, insurance, tools, licence – ESTIMATE, replace with actuals')]
for i, (k, v, st, n) in enumerate(items, 2):
    wa.cell(i, 1, k).font = B; c = wa.cell(i, 2, v); c.fill = IN; wa.cell(i, 3, st); wa.cell(i, 4, n)
    name(k, f"Assumptions!$B${i}")
for c, w in zip('ABCD', (16, 12, 18, 100)): wa.column_dimensions[c].width = w

# Data
wd = wb.create_sheet('Data'); cols = ['key', 'id', 'title', 'days', 'tier', 'season', 'month', 'pax', 'model', 'vehicles', 'suppliers', 'lodging', 'parks', 'ground', 'dom_flights', 'intl_flights', 'other', 'direct', 'wire_usd', 'estimate_share']
hdr(wd, 1, cols)
for r, row in enumerate(rows, 2):
    for i, k in enumerate(cols, 1): wd.cell(r, i, round(row[k], 2) if isinstance(row[k], float) else row[k])
n = len(rows) + 1
for i, k in enumerate(cols, 1): name('D_' + k, f"Data!${L(i)}$2:${L(i)}${n}")
wd.freeze_panes = 'B2'

# Lists
wl = wb.create_sheet('Lists')
lists = {'ids': sorted({r['id'] for r in rows}), 'tiers': ['smart', 'signature', 'luxury', 'ultra'], 'seasons': ['green_may', 'shoulder_nov', 'calving_feb', 'peak_aug'], 'pax': [2, 4, 6, 8], 'models': ['rack', 'M1', 'M2', 'M3'], 'channels': ['direct', 'agent']}
for j, (k, vals) in enumerate(lists.items(), 1):
    wl.cell(1, j, k).font = B
    for i, v in enumerate(vals, 2): wl.cell(i, j, v)
    name('L_' + k, f"Lists!${L(j)}$2:${L(j)}${len(vals)+1}")
wl.sheet_state = 'hidden'

# Calculator
wc = wb.create_sheet('Calculator', 1); wc.sheet_view.rightToLeft = True
wc['A1'] = 'מחשבון רווחיות להזמנה בודדת'; wc['A1'].font = Font(bold=True, size=14)
wc['A2'] = 'פנימי בלבד – עלויות מבוססות מחירי מדף והערכות, לא NET מאומת.'
inputs = [('מסלול', 'NY05', 'L_ids'), ('רמה', 'signature', 'L_tiers'), ('עונה', 'peak_aug', 'L_seasons'), ('מספר מטיילים (מבוגרים)', 2, 'L_pax'), ('מודל רכש', 'M1', 'L_models'), ('ערוץ מכירה', 'direct', 'L_channels'), ('מרווח יעד (% מהמכירה)', 0.2, None)]
for i, (lab, v, lst) in enumerate(inputs, 4):
    wc.cell(i, 1, lab).font = B; c = wc.cell(i, 2, v); c.fill = IN
    if lst: dv = DataValidation(type='list', formula1=f'={lst}', allow_blank=False); wc.add_data_validation(dv); dv.add(c)
wc['B10'].number_format = '0%'
wc['A11'] = 'מפתח'; wc['B11'] = '=B4&"|"&B5&"|"&B6&"|"&B7&"|"&B8'
wc['A12'] = 'שורה ב-Data'; wc['B12'] = '=MATCH(B11,D_key,0)'
wc['A13'] = 'שם המסלול'; wc['B13'] = '=INDEX(D_title,B12)'
out = [
 ('לינה (USD)', '=INDEX(D_lodging,B12)', '#,##0'), ('דמי שמורות (USD)', '=INDEX(D_parks,B12)', '#,##0'), ('קרקע והעברות (USD)', '=INDEX(D_ground,B12)', '#,##0'),
 ('טיסות פנים (USD)', '=INDEX(D_dom_flights,B12)', '#,##0'), ('טיסות בינ"ל (USD)', '=INDEX(D_intl_flights,B12)', '#,##0'), ('חוויות, ויזה, ביטוח, שירות (USD)', '=INDEX(D_other,B12)', '#,##0'),
 ('עלות ישירה (USD)', '=INDEX(D_direct,B12)', '#,##0'), ('חלק העלות שמבוסס הערכה', '=INDEX(D_estimate_share,B12)', '0%'), ('רכבים', '=INDEX(D_vehicles,B12)', '0'),
 ('עלות כולל כריות מט"ח ובלת"ם (₪)', '=B21*(1+FXBUF+CONT)*FX', '#,##0'), ('עמלת סליקה %', '=CARD+INST', '0.0%'), ('עמלת סוכן %', '=IF(B9="agent",AGENTPCT,0)', '0%'),
 ('הוצאות תפעול קבועות להזמנה (₪)', '=OPS+INDEX(Assumptions!B:B,MATCH("OPS_"&B8,Assumptions!A:A,0))+IF(B9="agent",AGENTSUP,0)', '#,##0'), ('CAC (₪)', '=IF(B9="agent",0,CAC)', '#,##0'),
 ('העברות בנקאיות (₪)', '=INDEX(D_wire_usd,B12)*FX+B24*WIREPCT', '#,##0'), ('כריות שלא נוצלו – חוזרות (₪)', '=B21*FX*(FXBUF*(1-FXCONS)+CONT*(1-CONTCONS))', '#,##0'),
 ('מחיר מכירה (₪)', '=B24/(1-B10-B25)', '#,##0'), ('מחיר לאדם (₪)', '=B31/B7', '#,##0'), ('סליקה (₪)', '=B31*B25', '#,##0'),
 ('רווח גולמי (₪)', '=B31-B24-B33', '#,##0'), ('רווח גולמי לזוג (₪)', '=B34/(B7/2)', '#,##0'), ('מע"מ על המרווח (₪, לאימות)', '=MAX(0,B34)*VAT/(1+VAT)', '#,##0'),
 ('עמלת סוכן (₪)', '=B31*B26', '#,##0'), ('רזרבת ביטולים (₪)', '=B31*RESERVE', '#,##0'),
 ('רווח נקי להזמנה (₪)', '=B34-B36-B37-B28-B27-B29-B38+B30', '#,##0'), ('רווח נקי % מהמכירה', '=B39/B31', '0.0%'),
 ('עומד ביעד ₪9,000 לזוג?', '=IF(B35>=TARGET_COUPLE,"כן","לא")', None),
 ('נקודת איזון – מחיר מכירה (₪)', '=(B24*(1-VAT/(1+VAT))+B27+B28+B29-B30)/((1-B25)*(1-VAT/(1+VAT))-B26-RESERVE)', '#,##0'),
 ('מחיר מינימום ל-₪9,000 רווח גולמי לזוג (₪)', '=(B24+TARGET_COUPLE*B7/2)/(1-B25)', '#,##0'),
]
for i, (lab, f, fmt) in enumerate(out, 15):
    wc.cell(i, 1, lab); c = wc.cell(i, 2, f); c.fill = OUT
    if fmt: c.number_format = fmt
for r in (31, 34, 39, 42, 43): wc.cell(r, 1).font = B; wc.cell(r, 2).font = B
# margin table
wc['D13'] = 'סימולציית מרווחים להזמנה שנבחרה'; wc['D13'].font = B
for j, v in enumerate(['מרווח', 'מחיר מכירה ₪', 'לאדם ₪', 'רווח גולמי ₪', 'גולמי לזוג ₪', 'רווח נקי ₪', 'נקי %'], 4):
    c = wc.cell(14, j, v); c.font = H; c.fill = HF
for i, m in enumerate([0.15, 0.2, 0.25, 0.3, 0.35], 15):
    r = i
    wc[f'D{r}'] = m; wc[f'D{r}'].number_format = '0%'
    wc[f'E{r}'] = f'=$B$24/(1-D{r}-$B$25)'; wc[f'F{r}'] = f'=E{r}/$B$7'; wc[f'G{r}'] = f'=E{r}-$B$24-E{r}*$B$25'; wc[f'H{r}'] = f'=G{r}/($B$7/2)'
    wc[f'I{r}'] = f'=G{r}-MAX(0,G{r})*VAT/(1+VAT)-E{r}*$B$26-$B$28-$B$27-$B$29-E{r}*RESERVE+$B$30'; wc[f'J{r}'] = f'=I{r}/E{r}'
    for c in 'EFGHI': wc[f'{c}{r}'].number_format = '#,##0'
    wc[f'J{r}'].number_format = '0.0%'
wc.column_dimensions['A'].width = 42; wc.column_dimensions['B'].width = 26
for c in 'DEFGHIJ': wc.column_dimensions[c].width = 14

# Bookings to target
wt = wb.create_sheet('Bookings_to_target', 2); wt.sheet_view.rightToLeft = True
wt['A1'] = 'כמה הזמנות בחודש נדרשות ליעד רווח? (בדיקת היתכנות – לא הבטחה)'; wt['A1'].font = Font(bold=True, size=13)
wt['A2'] = 'רווח נקי להזמנה מחושב בנוסחה מהעלות בגיליון Data, במודל M1, ערוץ ישיר, מרווח מטה. תקורה חודשית קבועה מ-Assumptions.'
wt['A3'] = 'מרווח'; wt['B3'] = 0.2; wt['B3'].fill = IN; wt['B3'].number_format = '0%'
hdr(wt, 5, ['מוצר מייצג', 'מפתח', 'עלות ₪', 'מחיר מכירה ₪', 'רווח נקי להזמנה ₪', 'משקל בתמהיל', 'הזמנות לחודש – ₪50k', 'הזמנות לחודש – ₪100k'])
reps = [('7 ימים Smart, זוג, עונת שיא', 'NY01|smart|peak_aug|2|M1', 0.15), ('10 ימים ספארי+זנזיבר Signature, זוג', 'NY03|signature|peak_aug|2|M1', 0.3), ('ירח דבש 10 ימים Luxury, זוג', 'NY04|luxury|peak_aug|2|M1', 0.15),
        ('Signature 12 יום, זוג', 'NY05|signature|peak_aug|2|M1', 0.15), ('משפחה 12 יום Signature, 4', 'NY06|signature|peak_aug|4|M1', 0.15), ('בר מצווה 10 ימים Luxury, 4', 'NY07|luxury|peak_aug|4|M1', 0.05), ('Ultra 11 יום, זוג', 'NY12|ultra|peak_aug|2|M1', 0.05)]
for i, (lab, key, w) in enumerate(reps, 6):
    wt[f'A{i}'] = lab; wt[f'B{i}'] = key; wt[f'F{i}'] = w; wt[f'F{i}'].fill = IN; wt[f'F{i}'].number_format = '0%'
    wt[f'C{i}'] = f'=INDEX(D_direct,MATCH(B{i},D_key,0))*(1+FXBUF+CONT)*FX'
    wt[f'D{i}'] = f'=C{i}/(1-$B$3-CARD-INST)'
    g = f'(D{i}-C{i}-D{i}*(CARD+INST))'
    wt[f'E{i}'] = f'={g}-MAX(0,{g})*VAT/(1+VAT)-CAC-OPS-OPS_M1-INDEX(D_wire_usd,MATCH(B{i},D_key,0))*FX-C{i}*WIREPCT-D{i}*RESERVE+INDEX(D_direct,MATCH(B{i},D_key,0))*FX*(FXBUF*(1-FXCONS)+CONT*(1-CONTCONS))'
    wt[f'G{i}'] = f'=(50000+OVERHEAD)/E{i}'; wt[f'H{i}'] = f'=(100000+OVERHEAD)/E{i}'
    for c in 'CDE': wt[f'{c}{i}'].number_format = '#,##0'
    for c in 'GH': wt[f'{c}{i}'].number_format = '0.0'
e = 5 + len(reps)
wt[f'A{e+1}'] = 'תמהיל משוקלל'; wt[f'A{e+1}'].font = B
wt[f'E{e+1}'] = f'=SUMPRODUCT(E6:E{e},F6:F{e})/SUM(F6:F{e})'; wt[f'E{e+1}'].number_format = '#,##0'
wt[f'F{e+1}'] = f'=SUM(F6:F{e})'; wt[f'F{e+1}'].number_format = '0%'
wt[f'G{e+1}'] = f'=(50000+OVERHEAD)/E{e+1}'; wt[f'H{e+1}'] = f'=(100000+OVERHEAD)/E{e+1}'
for c in 'GH': wt[f'{c}{e+1}'].number_format = '0.0'; wt[f'{c}{e+1}'].font = B
wt[f'A{e+2}'] = 'הזמנות בשנה (×12)'; wt[f'G{e+2}'] = f'=G{e+1}*12'; wt[f'H{e+2}'] = f'=H{e+1}*12'
for c in 'GH': wt[f'{c}{e+2}'].number_format = '0'
wt[f'A{e+4}'] = 'הערות: CAC בגיליון Assumptions הוא הנחה (₪2,500). מודל ה-CAC לפי תקציב נמצא ב-12-Marketing/ads. עונתיות: רוב ההזמנות מתרכזות ביולי–אוקטובר ודצמבר–פברואר, ולכן ממוצע חודשי מסתיר חודשים חלשים.'
wt.column_dimensions['A'].width = 38; wt.column_dimensions['B'].width = 32
for c in 'CDEFGH': wt.column_dimensions[c].width = 16

wb.save(f'{D}/NYIKARA-profitability-calculator.xlsx'); print('saved')
