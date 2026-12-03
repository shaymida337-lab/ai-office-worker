# NYIKARA CRM v3: lead -> qualification -> RFQ -> quote -> booking -> payments -> partner commission.
# The v1 file (build_crm.py / NYIKARA-CRM.xlsx) is kept untouched. Runs offline; import into Google Sheets or open in Excel.
import csv, json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.workbook.defined_name import DefinedName

STAGES = ['01 New lead', '02 Qualified', '03 Consultation held', '04 RFQ sent to suppliers', '05 Supplier quotes in',
          '06 Proposal sent', '07 Follow-up', '08 Deposit received', '09 Suppliers confirmed', '10 Docs & ticketing',
          '11 Pre-travel', '12 Travelling', '13 Completed', '14 Review requested', '15 Commission settled', '99 Lost']
JOURNEYS = [f"{j['id']} {j['title']['en']}" for j in json.load(open('04-Packages/catalog/itineraries.json'))]
GREEN, GOLD = '173726', 'B8914F'
HD = PatternFill('solid', fgColor=GREEN); HF = Font(bold=True, color='FFFFFF'); SAMPLE = PatternFill('solid', fgColor='F7F2E8')
RED = PatternFill('solid', fgColor='F4CCCC'); OK = PatternFill('solid', fgColor='D9EAD3')
wb = Workbook(); N = 1000

def sheet(name, cols, widths=None, first=False):
    ws = wb.active if first else wb.create_sheet(name); ws.title = name
    for i, c in enumerate(cols, 1):
        x = ws.cell(1, i, c); x.font = HF; x.fill = HD; x.alignment = Alignment(wrap_text=True, vertical='top')
        ws.column_dimensions[x.column_letter].width = (widths or {}).get(c, 15)
    ws.row_dimensions[1].height = 42; ws.freeze_panes = 'B2'; return ws

def lst(ws, col, ref):
    d = DataValidation(type='list', formula1=ref, allow_blank=True); ws.add_data_validation(d); d.add(f'{col}2:{col}{N}')

def sample(ws, row):
    ws.append(row)
    for c in ws[ws.max_row]: c.fill = SAMPLE

# ---------- README ----------
R = sheet('README', ['NYIKARA CRM v3 – read first'], {'NYIKARA CRM v3 – read first': 120}, first=True)
for t in [
    'Flow: Leads → RFQ_Log (supplier requests) → Quotes → Bookings → Payments → Commissions. Dashboard counts every stage.',
    'PRIVACY: never type passport numbers, ID numbers, card numbers or medical details into this file. Store them only in an encrypted, access-controlled system and delete after ticketing.',
    'CONSENT: a lead without consent (Y) may be contacted only to answer their own request. No marketing.',
    'SUPPLIERS: before any RFQ, check Gmail (hello@aut8.co.il) and the "inquiry_gate" column. 48 suppliers are "SENT – no reply": follow-up only with owner approval. No duplicates.',
    'PARTNERS: a supplier or partner is shown to clients as a partner only after an agreement is signed (Agreement signed = Y).',
    'QUOTES: Quotes!"Client-ready" turns YES only when Price verified = Y (written NET/availability from supplier, in date) AND Owner approval = Y. Otherwise the quote generator prints "price on verification".',
    'MONEY: no client payment is taken until the legal/financial set-up in 07-Legal is complete and approved (licence/insurance/trust account).',
    'Grey rows = SAMPLE data for testing formulas. Delete before real use.',
    'Rebuild: python3 10-CRM/build_crm_v3.py (reads supplier-directory.csv, itineraries.json, partners file if present).']:
    R.append([t]); R.cell(R.max_row, 1).alignment = Alignment(wrap_text=True)

# ---------- Lists ----------
Ls = wb.create_sheet('Lists')
lists = {'Stages': STAGES, 'Journeys': JOURNEYS, 'Tiers': ['smart', 'signature', 'luxury', 'ultra'],
         'Sources': ['Website form', 'WhatsApp', 'Phone', 'Instagram', 'Facebook', 'Google organic', 'Google Ads', 'Meta Ads', 'Referral (client)', 'Partner', 'AI answer engine', 'Other'],
         'Channels': ['direct', 'partner-referral', 'agent (B2B)'], 'YN': ['Y', 'N'],
         'Models': ['M1 one DMC', 'M2 DMC + direct lodges', 'M3 direct NET', 'rack'],
         'QuoteStatus': ['draft', 'awaiting supplier', 'sent', 'accepted', 'expired', 'rejected'],
         'RFQStatus': ['drafted – needs approval', 'approved', 'sent', 'replied', 'declined', 'no reply'],
         'PayStatus': ['scheduled', 'paid', 'overdue', 'refunded'],
         'CommStatus': ['not due', 'due', 'approved', 'paid', 'void (cancelled)'],
         'Lost': ['budget', 'dates', 'chose competitor', 'no response', 'postponed', 'not a fit', 'other']}
for i, (k, v) in enumerate(lists.items(), 1):
    Ls.cell(1, i, k).font = Font(bold=True)
    for j, x in enumerate(v, 2): Ls.cell(j, i, x)
    col = Ls.cell(1, i).column_letter
    wb.defined_names[k] = DefinedName(k, attr_text=f"Lists!${col}$2:${col}${len(v)+1}")
Ls.sheet_state = 'hidden'

# ---------- Leads ----------
LC = ['Lead ID', 'Created', 'Name', 'Email', 'Phone', 'Language', 'Source', 'Channel', 'Partner ID', 'Journey', 'Tier', 'Travel month',
      'Adults', 'Children', 'Occasion', 'Budget declared ILS (total)', 'Travel within 12 months (Y/N)', 'Decision-maker on call (Y/N)',
      'Qualification score (0-4)', 'Qualified', 'Stage', 'Stage date', 'Owner', 'Next action', 'Next action date', 'Consent (Y/N)',
      'Lost reason', 'Days in stage', 'Notes – NO passport/card/medical data']
L = sheet('Leads', LC, {'Name': 22, 'Email': 24, 'Journey': 32, 'Notes – NO passport/card/medical data': 40, 'Next action': 26})
for col, ref in [('F', '"he,en"'), ('G', 'Sources'), ('H', 'Channels'), ('J', 'Journeys'), ('K', 'Tiers'), ('Q', 'YN'), ('R', 'YN'), ('U', 'Stages'), ('Z', 'YN'), ('AA', 'Lost')]:
    lst(L, col, ref)
# score: budget >= 25k ILS per adult (lowest market band for private luxury), within 12 months, decision maker, consent
def lead_row(r, vals):
    vals[18] = f'=IF(C{r}="","",(P{r}>=25000*MAX(M{r},1))+(Q{r}="Y")+(R{r}="Y")+(Z{r}="Y"))'
    vals[19] = f'=IF(S{r}="","",IF(S{r}>=3,"YES","no"))'
    vals[27] = f'=IF(V{r}="","",TODAY()-V{r})'
    return vals
sample(L, lead_row(2, ['L-0001', '2026-12-03', 'SAMPLE couple', 'sample@example.com', '', 'he', 'Website form', 'direct', '', JOURNEYS[4], 'signature', 'Aug-2027', 2, 0, 'anniversary', 120000, 'Y', 'Y', None, None, STAGES[5], '2026-12-03', 'Founder', 'Follow-up call', '2026-12-06', 'Y', '', None, 'Sample']))
sample(L, lead_row(3, ['L-0002', '2026-12-03', 'SAMPLE family via partner', '', '', 'he', 'Partner', 'partner-referral', 'P-001', JOURNEYS[6], 'luxury', 'Jul-2027', 2, 2, 'bar mitzvah', 200000, 'Y', 'N', None, None, STAGES[1], '2026-12-03', 'Founder', 'Book consultation', '2026-12-05', 'Y', '', None, 'Sample']))
L.conditional_formatting.add(f'AB2:AB{N}', FormulaRule(formula=['AND(ISNUMBER(AB2),AB2>7,LEFT(U2,2)<"13")'], fill=RED))

# ---------- Suppliers (full directory) ----------
rows = list(csv.reader(open('03-Suppliers/supplier-directory.csv')))
S = sheet('Suppliers', rows[0] + ['Agreement signed (Y/N)', 'May be shown as partner'], {'name': 40, 'website': 28, 'inquiry_gate': 40, 'inquiry_status': 18})
gate_col = rows[0].index('inquiry_gate') + 1
for k, r in enumerate(rows[1:], 2):
    S.append(r + ['N', f'=IF({S.cell(1, len(rows[0])+1).column_letter}{k}="Y","yes","NO – not signed")'])
S.conditional_formatting.add(f'A2:{S.cell(1, gate_col).column_letter}{N}', FormulaRule(formula=[f'ISNUMBER(SEARCH("DO NOT CONTACT",${S.cell(1, gate_col).column_letter}2))'], fill=RED))

# ---------- RFQ log ----------
RQ = sheet('RFQ_Log', ['RFQ ID', 'Lead ID', 'Quote ID', 'Supplier ID', 'Supplier name', 'Component', 'Dates', 'Pax', 'Already contacted? (Gmail checked)', 'Owner approval (Y/N)',
                       'Status', 'Sent date', 'Gmail thread', 'Reply date', 'NET USD', 'Rack USD', 'Valid until', 'Hold/option until', 'Can send?', 'Notes'], {'Supplier name': 28, 'Notes': 30})
lst(RQ, 'J', 'YN'); lst(RQ, 'K', 'RFQStatus')
sample(RQ, ['R-0001', 'L-0001', 'Q-0001', 'SUP0xx', 'SAMPLE ground handler', 'Full safari 9n', 'Aug 10–21 2027', 2, 'checked 2026-12-03: no prior thread', 'N', 'drafted – needs approval', '', '', '', '', '', '', '', '=IF(AND(J2="Y",ISNUMBER(SEARCH("checked",I2))),"YES","BLOCKED")', 'Sample'])

# ---------- Quotes ----------
QC = ['Quote ID', 'Lead ID', 'Version', 'Date', 'Journey', 'Tier', 'Travel month', 'Adults', 'Children', 'Procurement model', 'Supplier cost USD (from RFQ)', 'FX USD/ILS',
      'Flights ILS (ticketing partner)', 'Cost ILS', 'Margin %', 'Card/processing %', 'Sell ILS', 'Gross margin ILS', 'Gross / couple', 'Meets ₪9k/couple',
      'Price verified (Y/N)', 'Owner approval (Y/N)', 'Client-ready', 'Valid until', 'Status', 'Notes']
Q = sheet('Quotes', QC, {'Journey': 32, 'Client-ready': 22, 'Notes': 30})
for col, ref in [('E', 'Journeys'), ('F', 'Tiers'), ('J', 'Models'), ('U', 'YN'), ('V', 'YN'), ('Y', 'QuoteStatus')]: lst(Q, col, ref)
def qrow(r, v):
    v[13] = f'=IF(AND(ISNUMBER(K{r}),ISNUMBER(M{r})),K{r}*L{r}*1.05+M{r},"awaiting NET")'                 # +3% FX buffer +2% contingency
    v[16] = f'=IF(NOT(ISNUMBER(N{r})),"—",ROUND(N{r}/(1-O{r}-P{r}),-2))'
    v[17] = f'=IF(NOT(ISNUMBER(Q{r})),"—",Q{r}-N{r}-Q{r}*P{r})'
    v[18] = f'=IF(NOT(ISNUMBER(R{r})),"—",R{r}/MAX((H{r}+I{r})/2,1))'
    v[19] = f'=IF(NOT(ISNUMBER(S{r})),"—",IF(S{r}>=9000,"yes","NO – raise"))'
    v[22] = f'=IF(AND(U{r}="Y",V{r}="Y",X{r}>=TODAY()),"YES","BLOCKED – not verified")'
    return v
sample(Q, qrow(2, ['Q-0001', 'L-0001', 1, '2026-12-05', JOURNEYS[4], 'signature', 'Aug-2027', 2, 0, 'M1 one DMC', 'SAMPLE', 3.6, 'SAMPLE', None, 0.2, 0.015, None, None, None, None, 'N', 'N', None, '2026-12-19', 'draft', 'Sample – numbers missing until supplier NET arrives']))
Q.conditional_formatting.add(f'W2:W{N}', FormulaRule(formula=['LEFT(W2,3)="YES"'], fill=OK))
Q.conditional_formatting.add(f'W2:W{N}', FormulaRule(formula=['LEFT(W2,7)="BLOCKED"'], fill=RED))

# ---------- Bookings ----------
B = sheet('Bookings', ['Booking ID', 'Lead ID', 'Quote ID', 'Channel', 'Partner ID', 'Travel start', 'Travel end', 'Pax', 'Sell ILS', 'Cost ILS', 'Gross margin ILS',
                       'Client paid ILS', 'Client balance ILS', 'Client balance due', 'Supplier paid ILS', 'Supplier balance due', 'Insurance confirmed (Y/N)',
                       'Emergency contacts on file (Y/N)', 'Docs sent (Y/N)', 'Stage', 'Notes'])
for col, ref in [('D', 'Channels'), ('Q', 'YN'), ('R', 'YN'), ('S', 'YN'), ('T', 'Stages')]: lst(B, col, ref)
sample(B, ['B-0001', 'L-0002', 'Q-0002', 'partner-referral', 'P-001', '2027-07-12', '2027-07-23', 4, 200000, 165000, '=I2-J2', '=SUMIFS(Payments!F:F,Payments!B:B,A2,Payments!C:C,"in",Payments!J:J,"paid")', '=I2-L2', '=F2-60', '=SUMIFS(Payments!F:F,Payments!B:B,A2,Payments!C:C,"out",Payments!J:J,"paid")', '=F2-45', 'N', 'N', 'N', STAGES[7], 'Sample'])

# ---------- Payments ----------
P = sheet('Payments', ['Payment ID', 'Booking ID', 'Direction (in/out)', 'Counterparty', 'Purpose', 'Amount ILS', 'Currency original', 'Due date', 'Paid date', 'Status', 'Reminder sent', 'Overdue flag'])
lst(P, 'C', '"in,out"'); lst(P, 'J', 'PayStatus')
for r, v in enumerate([['P-0001', 'B-0001', 'in', 'Client', 'Deposit 30%', 60000, 'ILS', '2026-12-20', '2026-12-18', 'paid', 'Y'],
                       ['P-0002', 'B-0001', 'in', 'Client', 'Balance', 140000, 'ILS', '2027-05-13', '', 'scheduled', 'N'],
                       ['P-0003', 'B-0001', 'out', 'SAMPLE DMC', 'Supplier deposit', 50000, 'USD', '2026-12-22', '2026-12-22', 'paid', '']], 2):
    sample(P, v + [f'=IF(AND(I{r}="",H{r}<TODAY()),"OVERDUE","")'])

# ---------- Partners + Commissions ----------
PC = ['Partner ID', 'Name', 'Type', 'City', 'Contact (business only)', 'Commission model', 'Rate %', 'Base', 'Agreement signed (Y/N)', 'Agreement date', 'Leads referred', 'Bookings', 'Commission paid ILS', 'Notes']
PT = sheet('Partners', PC, {'Name': 30, 'Notes': 30})
lst(PT, 'I', 'YN')
sample(PT, ['P-001', 'SAMPLE travel agent', 'travel agent', 'Tel Aviv', '', 'referral', 0.08, 'sell price excl. flights', 'N', '', '=COUNTIF(Leads!I:I,A2)', '=COUNTIF(Bookings!E:E,A2)', '=SUMIFS(Commissions!H:H,Commissions!C:C,A2,Commissions!J:J,"paid")', 'Sample. Real list: 12-Marketing/partners (task 12). No inquiries sent.'])
C = sheet('Commissions', ['Commission ID', 'Booking ID', 'Partner ID', 'Base ILS', 'Rate %', 'Agreement signed', 'Trigger', 'Amount ILS', 'Due date', 'Status', 'Paid date', 'Invoice/receipt ref'])
lst(C, 'J', 'CommStatus')
sample(C, ['C-0001', 'B-0001', 'P-001', '=INDEX(Bookings!I:I,MATCH(B2,Bookings!A:A,0))', '=INDEX(Partners!G:G,MATCH(C2,Partners!A:A,0))', '=INDEX(Partners!I:I,MATCH(C2,Partners!A:A,0))',
           'after client paid in full AND travel completed', '=IF(F2="Y",ROUND(D2*E2,0),0)', '=INDEX(Bookings!G:G,MATCH(B2,Bookings!A:A,0))+14', 'not due', '', ''])

# ---------- Tasks ----------
T = sheet('Tasks', ['Task ID', 'Related ID', 'Task', 'Owner', 'Due', 'Status', 'Priority'], {'Task': 60})
lst(T, 'F', '"open,in progress,done"')
for i, (t, p) in enumerate([('Reply to every new lead within 4 working hours', 'high'), ('Qualify (score) within 24h', 'high'), ('Check Gmail + inquiry_gate before any RFQ; get owner approval', 'high'),
                            ('Proposal within 72h of consultation (price only if verified)', 'high'), ('Follow-up D+3 / D+7 / D+14', 'medium'), ('Supplier hold confirmed before client deposit', 'high'),
                            ('Flights only via licensed ticketing partner', 'high'), ('T-60 client balance', 'high'), ('T-45 supplier balances', 'high'), ('T-14 travel folder & briefing', 'medium'),
                            ('T-1 emergency card & WhatsApp group', 'medium'), ('D+3 survey; ask for review only with consent', 'low'), ('Settle partner commission after trip', 'medium')], 2):
    T.append([f'TPL-{i-1:02d}', 'template', t, 'Founder', '', 'open', p])

# ---------- Dashboard ----------
D = wb.create_sheet('Dashboard', 0)
D['A1'] = 'NYIKARA – pipeline'; D['A1'].font = Font(bold=True, size=16, color=GREEN)
D['A2'] = 'Grey sample rows are included in these counts until deleted.'
for c, h in zip('ABC', ['Stage', 'Leads', 'Conversion from previous']):
    D[f'{c}4'] = h; D[f'{c}4'].font = HF; D[f'{c}4'].fill = HD
for i, s in enumerate(STAGES, 5):
    D.cell(i, 1, s); D.cell(i, 2, f'=COUNTIF(Leads!U:U,A{i})')
r = len(STAGES) + 6
kpis = [('Leads total', '=COUNTA(Leads!A:A)-1'), ('Qualified (score ≥3)', '=COUNTIF(Leads!T:T,"YES")'),
        ('Qualified rate', '=IFERROR(B{q}/B{t},0)'), ('Quotes BLOCKED (not verified)', '=COUNTIF(Quotes!W:W,"BLOCKED*")'),
        ('Quotes client-ready', '=COUNTIF(Quotes!W:W,"YES")'), ('Bookings', '=COUNTA(Bookings!A:A)-1'),
        ('Confirmed gross margin ILS', '=SUM(Bookings!K:K)'), ('Client money outstanding ILS', '=SUM(Bookings!M:M)'),
        ('Overdue payments', '=COUNTIF(Payments!L:L,"OVERDUE")'), ('Commissions due/approved ILS', '=SUMIFS(Commissions!H:H,Commissions!J:J,"due")+SUMIFS(Commissions!H:H,Commissions!J:J,"approved")'),
        ('RFQs blocked (no approval/Gmail check)', '=COUNTIF(RFQ_Log!S:S,"BLOCKED")'), ('Leads stuck >7 days', '=COUNTIF(Leads!AB:AB,">7")'),
        ('Lead → booking rate', '=IFERROR(B{b}/B{t},0)')]
rowmap = {}
for k, f in kpis:
    rowmap[k] = r; r += 1
for k, f in kpis:
    rr = rowmap[k]
    D.cell(rr, 1, k).font = Font(bold=True)
    D.cell(rr, 2, f.format(q=rowmap['Qualified (score ≥3)'], t=rowmap['Leads total'], b=rowmap['Bookings']))
for k in ('Qualified rate', 'Lead → booking rate'): D.cell(rowmap[k], 2).number_format = '0%'
for k in ('Confirmed gross margin ILS', 'Client money outstanding ILS', 'Commissions due/approved ILS'): D.cell(rowmap[k], 2).number_format = '₪#,##0'
for i in range(6, len(STAGES) + 4):
    D.cell(i, 3, f'=IFERROR(SUM(B{i}:B{len(STAGES)+3})/SUM(B{i-1}:B{len(STAGES)+3}),"")').number_format = '0%'
D.column_dimensions['A'].width = 44; D.column_dimensions['B'].width = 16; D.column_dimensions['C'].width = 24
for sh, cols in {'Bookings': 'FGNP', 'Commissions': 'IK', 'Payments': 'HI', 'Leads': 'BVY', 'Quotes': 'DX', 'RFQ_Log': 'LNQR'}.items():
    for col in cols:
        for row in range(2, 6):
            c = wb[sh][f'{col}{row}']
            if isinstance(c.value, str) and len(c.value) == 10 and c.value[4] == '-':
                import datetime; c.value = datetime.date.fromisoformat(c.value)
            c.number_format = 'yyyy-mm-dd'
wb.save('10-CRM/NYIKARA-CRM-v3.xlsx'); print('ok', wb.sheetnames, len(rows) - 1, 'suppliers')
