# Package-level dataset taken from the observed price signals in competitors.csv (checked 2026-12-03).
# Only packages with a visible price are listed; prices are per person in USD unless noted. Nothing is estimated here.
import csv
P=[# id, competitor_id, operator, package, days, private?, flights_from_IL_included?, price_low, price_high, basis
('PK001','IL01','Sima Safari','Safari + Zanzibar incl. direct flight (2 pax/vehicle)',None,'shared-by-party','yes',2490,2490,'pp'),
('PK002','IL01','Sima Safari','Safari + Zanzibar incl. direct flight (6 pax/vehicle)',None,'shared-by-party','yes',2050,2050,'pp'),
('PK003','IL02','TRYIT','Group departures',None,'group','yes',3500,None,'pp from'),
('PK004','IL07','Another World','9-day Tanzania routes',9,'group','yes',5690,7490,'pp'),
('PK005','IL07','Another World','Luxury Tanzania + Zanzibar (March)',9,'group','yes',7490,7490,'pp'),
('PK006','IL07','Another World','Sukkot luxury departure',9,'group','yes',7290,7290,'pp'),
('PK007','IL08','Ish HaOlam','Tanzania safari (4 pax)',None,'group','unknown',3300,3300,'pp'),
('PK008','IL08','Ish HaOlam','Tanzania safari (2 pax)',None,'private','unknown',3430,3430,'pp'),
('PK009','IL22','EWA Safari Outfitters','6-day comfort safari',6,'private','no',2554,None,'pp from'),
('PK010','IL22','EWA Safari Outfitters','Family safari',None,'private','no',2600,None,'pp from'),
('PK011','INT01','Abercrombie & Kent','Ultimate Tanzania Safari',None,'small-group','no',9795,None,'pp from'),
('PK012','INT01','Abercrombie & Kent','Luxury Tented Safari',None,'small-group','no',9695,None,'pp from'),
('PK013','INT02','Black Tomato','Tailor-made Tanzania (per week)',7,'private','no',8500,None,'pp from per week'),
('PK014','INT03','Scott Dunn','Ultimate Tanzania (12 nights)',13,'private','no',21600,None,'pp from'),
('PK015','INT03','Scott Dunn','Extraordinary Tanzania',None,'private','no',10800,None,'pp from'),
('PK016','INT10','The Luxury Africa','12-day Tanzania + Zanzibar – midrange',12,'private','no',7250,None,'pp from'),
('PK017','INT10','The Luxury Africa','12-day Tanzania + Zanzibar – luxury',12,'private','no',10700,None,'pp from'),
('PK018','INT13','Micato Safaris','Tanzania Spectacular (2027)',10,'small-group','no',21900,25000,'pp'),
('PK019','INT14','Thomson Safaris','Founders Signature',11,'small-group','no',13190,None,'pp from'),
('PK020','INT14','Thomson Safaris','Ultimate Tanzania',13,'small-group','no',14290,None,'pp from'),
('PK021','INT17','Duma Explorer','Luxury fly-in 7–10 days',10,'private','no',8000,15000,'pp'),
('PK022','INT18','Lion King Adventures','12-day Premium Luxury Safari & Beach',12,'private','no',5300,6740,'pp'),
('PK023','INT19','African Big Cats Safaris','12-day Bush to Beach Luxury',12,'private','no',4151,4680,'pp'),
('PK024','INT20','Bald Eagle Safaris','12-day Migration & Zanzibar Honeymoon Luxury',12,'private','no',10157,10157,'pp'),
('PK025','INT21','Taswira Africa Safaris','12-day mid-range',12,'private','no',4280,4330,'pp'),
('PK026','INT22','Serengeti Mufasa Tours','12-day mid-range',12,'private','no',3788,3788,'pp'),
('PK027','INT23','Maramatta Safaris','12-day',12,'private','no',5400,5513,'pp'),
('PK028','INT24','Uwanda Tours','12-day south circuit',12,'private','no',3825,3825,'pp'),
('PK029','INT25','GetSafariTours','12-day luxury honeymoon',12,'private','no',8145,None,'pp from'),
('PK030','INT31','Swift Africa Safaris','8-day private luxury',8,'private','no',1900,1900,'pp'),
('PK031','INT33','Extra Miles Unique Adventures','Private luxury Tanzania + Zanzibar',None,'private','no',3700,6500,'pp'),
('PK032','INT48','TripAdvisor listing','12-day luxury honeymoon',12,'private','no',8800,8800,'per adult'),
('PK033','INT52','Tanda Afrika Safari','11 days incl. Arusha Coffee Lodge',11,'private','no',16900,None,'pp sharing from'),
('PK034','INT12','Ker & Downey Africa','Journeys (per day)',1,'private','no',950,3000,'pp per day'),
('PK035','INT16','Trunk Trails Safaris','Luxury (per day)',1,'private','no',800,4500,'pp per day'),
('PK036','INT27','Kilipori Safaris','Private (per day)',1,'private','no',300,750,'pp per day'),
('PK037','INT38','Rhino Africa','Tanzania (per day, third-party)',1,'private','no',500,1800,'pp per day'),
('PK038','INT47','SafariBookings','Luxury guidance (per day)',1,'mixed','no',400,None,'pp per day from'),
]
with open('packages-observed.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['package_id','competitor_id','operator','package','days','format','flights_from_IL_included','price_low_usd','price_high_usd','basis','pppd_low_usd','checked_on'])
    for p in P:
        d=p[4]; lo=p[7]; pppd=round(lo/d) if d and p[9].startswith('pp') and 'per day' not in p[9] else (lo if 'per day' in p[9] else '')
        w.writerow([*[('' if v is None else v) for v in p],pppd,'2026-12-03'])
print(len(P))
