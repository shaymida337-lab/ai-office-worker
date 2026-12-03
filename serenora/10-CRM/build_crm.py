# Free CRM in a spreadsheet (import to Google Sheets). Pipeline, suppliers, quotes, bookings, payments, tasks and a dashboard.
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
import csv
STAGES=['New Lead','Qualified','Consultation','Supplier Quotes','Proposal','Follow-up','Confirmed','Pre-Travel','Traveling','Completed','Lost']
HD=PatternFill('solid',fgColor='173726'); hf=Font(bold=True,color='FFFFFF')
wb=Workbook()
def sheet(name,cols,widths=None,first=False):
    ws=wb.active if first else wb.create_sheet(name); ws.title=name
    for i,c in enumerate(cols,1):
        x=ws.cell(1,i,c); x.font=hf; x.fill=HD; x.alignment=Alignment(wrap_text=True)
        ws.column_dimensions[x.column_letter].width=(widths or {}).get(c,16)
    ws.freeze_panes='A2'; return ws
def dv(ws,col,options,rows=500):
    d=DataValidation(type='list',formula1='"'+','.join(options)+'"',allow_blank=True); ws.add_data_validation(d); d.add(f'{col}2:{col}{rows}')
L=sheet('Leads',['Lead ID','Created','Name','Email','Phone','Language','Source','Occasion','Month','Adults','Teens','Children','Tier','Budget ILS (client)','Indicative estimate ILS','Stage','Owner','Next action','Next action date','Consent (Y/N)','Lost reason','Notes – NO passport/card data'],{'Notes – NO passport/card data':40,'Name':22,'Email':26},first=True)
dv(L,'P',STAGES); dv(L,'F',['he','en']); dv(L,'M',['luxury','ultra']); dv(L,'G',['Website form','WhatsApp','Instagram','Referral','Google','Partner','Other']); dv(L,'T',['Y','N'])
L.append(['L-0001','2026-12-03','SAMPLE – Test Lead','test@example.com','','he','Website form','honeymoon','Aug',2,0,0,'luxury',130000,'=136000','New Lead','Founder','Call to qualify','2026-12-04','Y','','Sample row – delete before use'])
S=sheet('Suppliers',['Supplier ID','Category','Name','Website','Area','Role','Critical component','Website check','Relationship status','Contact','Email','Phone','NET rates received','Rate validity','Payment terms','Cancellation terms','Commission/NET','Agreement signed (Y/N)','Rating 1-5','Notes'],{'Name':40,'Website':30})
for row in list(csv.reader(open('03-Suppliers/supplier-directory.csv')))[1:]:
    S.append(row[:9]+['','','',row[12],'','','','','N','',''])
dv(S,'I',['not contacted','RFQ drafted','RFQ sent','responded','negotiating','agreement signed','declined'])
H=sheet('Hotels',['Lodge','Area','Tier','Rooms','Season map','Rate status','Closed months','Child policy','Min age activities','Crater fee incl.','Media rights granted (Y/N)','Notes'],{'Lodge':36})
import json; R=json.load(open('05-Pricing/engine/rates-2027.json'))
for k,l in R['lodges'].items(): H.append([l['name'],'','','',l.get('season_map',''),l['status'],','.join(map(str,l.get('closed_months',[]))),'','',str(l.get('includes_crater_fee','')),'N',''])
Q=sheet('Quotes',['Quote ID','Lead ID','Version','Date','Tier','Month','Pax','Supplier cost USD','FX','Sell ILS','Margin ILS','Margin %','Valid until','Status','Share on verified NET %','Notes'])
Q.append(['Q-0001','L-0001',1,'2026-12-05','luxury','Aug',2,30000,3.258,'=ROUND(H2*I2/(1-0.12)/(1-0.015),-2)','=J2-H2*I2*1.05','=K2/J2','2026-12-19','draft',0,'Sample'])
dv(Q,'N',['draft','sent','accepted','expired','rejected'])
SR=sheet('SupplierResponses',['Response ID','Quote ID','Supplier ID','Component','Requested','Received','Availability','NET USD','Rack USD','Option/hold until','Terms note','Chosen (Y/N)'])
CMP=sheet('Comparison',['Quote ID','Component','Option A supplier','A NET USD','Option B supplier','B NET USD','Full DMC package USD','Cheapest','Saving vs DMC USD','Decision note'])
CMP.append(['Q-0001','Total programme','Direct components',0,'Alt components',0,0,'=MIN(D2,F2,G2)','=G2-MIN(D2,F2)','Fill after RFQ responses'])
T=sheet('Tasks',['Task ID','Related (Lead/Booking)','Task','Owner','Due','Status','Priority'],{'Task':50}); dv(T,'F',['open','in progress','done']); dv(T,'G',['high','medium','low'])
for i,(t,p) in enumerate([('Qualify within 24h of lead','high'),('Send proposal within 72h of consultation','high'),('Follow-up D+3 / D+7 / D+14 after proposal','medium'),('Confirm supplier holds before client deposit','high'),('Ticketing via licensed partner – check names vs passport','high'),('T-60 balance reminder','high'),('T-45 supplier balances','high'),('T-14 travel folder & briefing call','medium'),('T-1 emergency card & WhatsApp group','medium'),('D+3 post-trip survey','low')],2):
    T.append([f'TPL-{i-1:02d}','template',t,'Founder','',"open",p])
BK=sheet('Bookings',['Booking ID','Lead ID','Quote ID','Travel start','Travel end','Pax','Sell ILS','Cost ILS','Gross margin ILS','Client deposit paid','Client balance due','Client balance paid','Supplier deposits paid','Supplier balance due','Docs sent','Emergency contacts on file','Status'])
BK.append(['B-0001 (sample)','L-0001','Q-0001','2027-08-10','2027-08-21',2,136000,119000,'=G2-H2','N','=D2-60','N','N','=D2-45','N','N','Pre-Travel'])
PM=sheet('Payments',['Payment ID','Booking ID','Direction (in/out)','Counterparty','Amount','Currency','Due date','Paid date','Method','Reminder sent','Overdue?'])
PM.append(['P-0001','B-0001 (sample)','in','Client','=136000*0.3','ILS','2027-02-11','','bank transfer','N','=IF(AND(H2="",G2<TODAY()),"OVERDUE","")'])
PR=sheet('Profitability',['Booking ID','Sell ILS','Cost ILS','Card/processing ILS','Gross margin ILS','Margin %','Hours spent','Margin per hour'])
PR.append(['B-0001 (sample)','=Bookings!G2','=Bookings!H2','=B2*0.015','=B2-C2-D2','=E2/B2',20,'=E2/G2'])
SV=sheet('Service',['Case ID','Booking ID','Date','Type (question/complaint/emergency)','Description','Severity','Owner','Resolved','Resolution'])
D=wb.create_sheet('Dashboard',0)
D['A1']='NYIKARA – CRM dashboard'; D['A1'].font=Font(bold=True,size=16)
D['A3']='Stage'; D['B3']='Leads'; D['C3']='Indicative value ILS'
for c in ('A3','B3','C3'): D[c].font=hf; D[c].fill=HD
for i,s in enumerate(STAGES,4):
    D.cell(i,1,s); D.cell(i,2,f'=COUNTIF(Leads!P:P,A{i})'); D.cell(i,3,f'=SUMIF(Leads!P:P,A{i},Leads!O:O)').number_format='₪#,##0'
r=len(STAGES)+5
for k,f in [('Open pipeline value (Qualified→Follow-up)','=SUM(C5:C9)'),('Confirmed gross margin','=SUM(Bookings!I:I)'),('Open tasks','=COUNTIF(Tasks!F:F,"open")'),('Overdue payments','=COUNTIF(Payments!K:K,"OVERDUE")'),('Win rate (Confirmed+ / all closed)','=IFERROR((B10+B11+B12+B13)/(B10+B11+B12+B13+B14),0)')]:
    D.cell(r,1,k).font=Font(bold=True); c=D.cell(r,2,f); r+=1
D.column_dimensions['A'].width=44; D.column_dimensions['C'].width=20
D.cell(r+1,1,'Rules: never store passport numbers or card data here. Use secure document exchange; delete after ticketing. Sample rows are marked SAMPLE.')
wb.save('10-CRM/NYIKARA-CRM.xlsx'); print('ok', wb.sheetnames)
