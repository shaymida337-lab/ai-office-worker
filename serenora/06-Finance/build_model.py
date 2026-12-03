# Financial model (live Excel formulas) built from the pricing engine output.
import csv, json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
G='173726'; GOLD='B8914F'; IN=PatternFill('solid',fgColor='FFF4D6'); HD=PatternFill('solid',fgColor=G)
hf=Font(bold=True,color='FFFFFF'); bf=Font(bold=True); thin=Side(style='thin',color='D6C9AD')
rates=json.load(open('05-Pricing/engine/rates-2027.json'))
wb=Workbook()
def head(ws,row,cols):
    for i,c in enumerate(cols,1):
        x=ws.cell(row,i,c); x.font=hf; x.fill=HD; x.alignment=Alignment(wrap_text=True,vertical='center')
def widths(ws,w):
    for i,v in enumerate(w): ws.column_dimensions[chr(65+i)].width=v

# Assumptions
A=wb.active; A.title='Assumptions'
A['A1']='NYIKARA – financial model 2027 (draft). Yellow cells are inputs. All prices are hypotheses until supplier NET rates are confirmed in writing.'; A['A1'].font=bf
rowsA=[('USD/ILS (BoI 02/12/2026)',rates['_meta']['fx']['USD_ILS'],'rate'),
('Target margin % of sell – Luxury',0.12,'pct'),('Min margin per booking ILS – Luxury',8000,'ils'),('Max margin per booking ILS – Luxury',20000,'ils'),
('Target margin % of sell – Ultra',0.12,'pct'),('Min margin per booking ILS – Ultra',12000,'ils'),('Max margin per booking ILS – Ultra',30000,'ils'),
('FX buffer % of direct cost',0.03,'pct'),('Contingency % of direct cost',0.02,'pct'),('Card/processing % of sell',0.015,'pct'),
('Assumed NET discount vs rack (hypothesis)',0.20,'pct'),
('Monthly profit target ILS',50000,'ils'),
('Fixed costs / month ILS – tools (free tiers at setup)',0,'ils'),('Fixed costs / month ILS – accountant (estimate, TBC)',800,'ils'),('Fixed costs / month ILS – E&O / liability insurance (estimate, TBC)',600,'ils'),('Fixed costs / month ILS – domain, email, phone (estimate)',150,'ils'),
('Corporate tax rate (Israel, company)',0.23,'pct'),('VAT note','Tourism services sold abroad may be zero-rated – accountant to confirm','txt'),
('Client deposit % at confirmation',0.30,'pct'),('Client balance due days before travel',60,'n'),('Supplier deposit % (Elewana FIT terms)',0.20,'pct'),('Supplier balance due days before travel',45,'n'),('Booking lead time (days, typical)',180,'n')]
head(A,3,['Assumption','Value','Type'])
for i,(k,v,t) in enumerate(rowsA,4):
    A.cell(i,1,k); c=A.cell(i,2,v); A.cell(i,3,t)
    if t!='txt': c.fill=IN
    if t=='pct': c.number_format='0.0%'
    if t=='ils': c.number_format='₪#,##0'
nm={k:f'Assumptions!$B${i}' for i,(k,_,_) in enumerate(rowsA,4)}
widths(A,[58,16,8])
FX=nm['USD/ILS (BoI 02/12/2026)']

# PriceBook
P=wb.create_sheet('PriceBook')
pb=list(csv.reader(open('05-Pricing/pricebook-2027.csv')))
head(P,1,pb[0])
for r,row in enumerate(pb[1:],2):
    for c,v in enumerate(row,1):
        try: v=float(v)
        except: pass
        P.cell(r,c,v)
widths(P,[8,26,6,12,5,14,14,12,12,12,12,9,9,9,9,14])
P.freeze_panes='A2'; P.auto_filter.ref=P.dimensions
NPB=len(pb)

# Unit economics – formulas from direct cost
U=wb.create_sheet('UnitEconomics')
U['A1']='Unit economics per booking (rack scenario). Direct cost in USD is taken from the engine; everything else is a live formula.'; U['A1'].font=bf
cols=['Case','Tier','Direct cost USD','FX buffer','Contingency','Cost before processing','Margin ILS (clamped)','Margin USD','Sell USD','Processing USD','Sell ILS','Sell ILS per person','Pax','Margin % of sell']
head(U,3,cols)
ex=json.load(open('05-Pricing/example-quotes-2027.json'))
r=4
for key,q in ex.items():
    t=q['tier']; T='Luxury' if t=='luxury' else 'Ultra'
    U.cell(r,1,key); U.cell(r,2,t); U.cell(r,3,q['totals']['direct_cost_usd']).fill=IN
    U.cell(r,4,f"=C{r}*{nm['FX buffer % of direct cost']}"); U.cell(r,5,f"=C{r}*{nm['Contingency % of direct cost']}")
    U.cell(r,6,f"=C{r}+D{r}+E{r}")
    U.cell(r,7,f"=MIN(MAX((F{r}/(1-{nm['Target margin % of sell – '+T]})-F{r})*{FX},{nm['Min margin per booking ILS – '+T]}),{nm['Max margin per booking ILS – '+T]})")
    U.cell(r,8,f"=G{r}/{FX}"); U.cell(r,9,f"=(F{r}+H{r})/(1-{nm['Card/processing % of sell']})"); U.cell(r,10,f"=I{r}*{nm['Card/processing % of sell']}")
    U.cell(r,11,f"=I{r}*{FX}"); U.cell(r,13,q['travellers']); U.cell(r,12,f"=K{r}/M{r}"); U.cell(r,14,f"=H{r}/I{r}")
    for c in (3,4,5,6,8,9,10): U.cell(r,c).number_format='$#,##0'
    for c in (7,11,12): U.cell(r,c).number_format='₪#,##0'
    U.cell(r,14).number_format='0.0%'; r+=1
UE_LAST=r-1
widths(U,[26,8,14,11,11,14,14,12,12,12,14,14,6,10])

# Breakeven & scenarios
B=wb.create_sheet('Breakeven')
B['A1']='How many bookings per month reach the ₪50k monthly profit target?'; B['A1'].font=bf
head(B,3,['Metric','Value','Note'])
B['A4']='Total fixed costs / month'; B['B4']=f"=SUM(Assumptions!B16:B19)"; B['B4'].number_format='₪#,##0'
B['A5']='Average margin per Luxury booking (UnitEconomics)'; B['B5']=f'=AVERAGEIF(UnitEconomics!B4:B{UE_LAST},"luxury",UnitEconomics!G4:G{UE_LAST})'; B['B5'].number_format='₪#,##0'
B['A6']='Average margin per Ultra booking'; B['B6']=f'=AVERAGEIF(UnitEconomics!B4:B{UE_LAST},"ultra",UnitEconomics!G4:G{UE_LAST})'; B['B6'].number_format='₪#,##0'
B['A7']='Share of Ultra bookings in mix'; B['B7']=0.25; B['B7'].fill=IN; B['B7'].number_format='0%'
B['A8']='Blended margin per booking'; B['B8']='=B5*(1-B7)+B6*B7'; B['B8'].number_format='₪#,##0'
B['A9']='Profit target / month (pre-tax)'; B['B9']=f"={nm['Monthly profit target ILS']}"; B['B9'].number_format='₪#,##0'
B['A10']='Bookings needed per month'; B['B10']='=ROUNDUP((B9+B4)/B8,1)'; B['C10']='Rounded up to 0.1'
B['A11']='Bookings needed per year'; B['B11']='=ROUNDUP(B10*12,0)'
B['A12']='Break-even bookings / month (covers fixed costs only)'; B['B12']='=ROUNDUP(B4/B8,2)'
B['A13']='Leads needed / month at 15% lead→booking conversion (assumption)'; B['B13']='=ROUNDUP(B10/C13,0)'; B['C13']=0.15; B['C13'].fill=IN; B['C13'].number_format='0%'
head(B,16,['Bookings / month','Profit / month (pre-tax)','After corporate tax'])
for i,n in enumerate([1,2,3,4,5,6],17):
    B.cell(i,1,n); B.cell(i,2,f'=A{i}*$B$8-$B$4').number_format='₪#,##0'; B.cell(i,3,f"=B{i}*(1-{nm['Corporate tax rate (Israel, company)']})").number_format='₪#,##0'
widths(B,[62,20,22])

# Cashflow of one booking
C=wb.create_sheet('Cashflow')
C['A1']='Cash timing for one booking (choose a case). Positive = cash in hand. No client money is taken before the escrow/trust account and licensing advice are in place.'; C['A1'].font=bf
C['A3']='Case row in UnitEconomics'; C['B3']=4; C['B3'].fill=IN
C['A4']='Sell ILS'; C['B4']='=INDEX(UnitEconomics!K:K,B3)'; C['A5']='Total cost ILS (incl. processing)'; C['B5']=f'=(INDEX(UnitEconomics!F:F,B3)+INDEX(UnitEconomics!J:J,B3))*{FX}'
for c in ('B4','B5'): C[c].number_format='₪#,##0'
head(C,7,['Event','Days before travel','Client in','Supplier out','Net cash position'])
ev=[('Client confirms, pays deposit',f"={nm['Booking lead time (days, typical)']}",f"=$B$4*{nm['Client deposit % at confirmation']}",f"=$B$5*0.6*{nm['Supplier deposit % (Elewana FIT terms)']}"),
('Flights ticketed (estimate: 25% of cost)','=B8-7','0','=$B$5*0.25'),
('Client pays balance',f"={nm['Client balance due days before travel']}",f"=$B$4*(1-{nm['Client deposit % at confirmation']})",'0'),
('Supplier balances due (lodges & ground)',f"={nm['Supplier balance due days before travel']}",'0',f"=$B$5*0.6*(1-{nm['Supplier deposit % (Elewana FIT terms)']})"),
('Remaining (domestic flights, balloon, ZNZ, service – 15%)','30','0','=$B$5*0.15')]
for i,(e,d,ci,so) in enumerate(ev,8):
    C.cell(i,1,e); C.cell(i,2,d); C.cell(i,3,ci).number_format='₪#,##0'; C.cell(i,4,so).number_format='₪#,##0'
    C.cell(i,5,f'=SUM($C$8:C{i})-SUM($D$8:D{i})').number_format='₪#,##0'
C['A14']='Final retained (= gross margin)'; C['E14']='=E12'; C['E14'].number_format='₪#,##0'; C['A14'].font=bf
widths(C,[56,18,16,16,18])

# Calculator
K=wb.create_sheet('Calculator')
K['A1']='Quote calculator: choose tier, party, month and scenario; enter a competitor price to compare.'; K['A1'].font=bf
inputs=[('Tier','luxury'),('Party','couple'),('Month','Aug'),('Scenario (rack / net_hypothesis)','rack'),('Competitor price for comparable trip ILS (enter real quote)',0)]
for i,(k,v) in enumerate(inputs,3): K.cell(i,1,k); K.cell(i,2,v).fill=IN
dv=DataValidation(type='list',formula1='"luxury,ultra"'); K.add_data_validation(dv); dv.add('B3')
dv2=DataValidation(type='list',formula1='"couple,honeymoon,family_2A_2C_8_10,bar_mitzvah_2A_12_15,two_couples_4A,private_group_6A"'); K.add_data_validation(dv2); dv2.add('B4')
dv3=DataValidation(type='list',formula1='"Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec"'); K.add_data_validation(dv3); dv3.add('B5')
dv4=DataValidation(type='list',formula1='"rack,net_hypothesis"'); K.add_data_validation(dv4); dv4.add('B6')
rng=lambda col: f'PriceBook!${col}$2:${col}${NPB}'
K['A9']='Matching row'; K['B9']=f'=MATCH(1,INDEX(({rng("A")}=B3)*({rng("B")}=B4)*({rng("C")}=B5)*({rng("P")}=B6),0),0)+1'
out=[('Travellers','E'),('Total cost USD','G'),('Recommended sell USD','H'),('Recommended sell ILS','I'),('Per person ILS','J'),('Gross margin ILS','K'),('Margin % of sell','L'),('Share of cost on published rates','M'),('Share on estimates','O')]
for i,(k,col) in enumerate(out,10):
    K.cell(i,1,k); c=K.cell(i,2,f'=INDEX(PriceBook!{col}:{col},$B$9)')
    c.number_format={'G':'$#,##0','H':'$#,##0','I':'₪#,##0','J':'₪#,##0','K':'₪#,##0','L':'0.0%','M':'0%','O':'0%'}.get(col,'0')
K['A20']='Client saving vs competitor ILS'; K['B20']='=IF(B7>0,B7-B13,"enter competitor price")'; K['B20'].number_format='₪#,##0'
K['A21']='Net margin after corporate tax ILS'; K['B21']=f"=B15*(1-{nm['Corporate tax rate (Israel, company)']})"; K['B21'].number_format='₪#,##0'
K['A22']='Bookings like this needed for ₪50k/month'; K['B22']=f"=ROUNDUP(({nm['Monthly profit target ILS']}+Breakeven!B4)/B15,1)"
K['A24']='Status legend: rack_published = from lodge rate sheet; public_third_party = public price seen on third-party site; estimate = our estimate; net_verified = written NET from supplier (none yet).'
widths(K,[52,22])
wb.move_sheet('Calculator',-4)
wb.save('06-Finance/NYIKARA-financial-model-2027.xlsx'); print('saved')
