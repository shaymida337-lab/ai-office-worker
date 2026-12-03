import csv, concurrent.futures as cf, urllib.request, ssl, sys
sys.path.insert(0,'.'); from suppliers_seed import S
rows=[l.split('|') for l in S.strip().splitlines()]
ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
def chk(u):
    for m in ('HEAD','GET'):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,method=m,headers={'User-Agent':'Mozilla/5.0 (research check)'}),timeout=15,context=ctx); return str(r.status)
        except urllib.error.HTTPError as e:
            if m=='GET': return str(e.code)
        except Exception as e:
            if m=='GET': return 'ERR:'+type(e).__name__
    return '?'
with cf.ThreadPoolExecutor(16) as ex: st=list(ex.map(chk,[r[2] for r in rows]))
with open('supplier-directory.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','category','name','website','area','role','critical_component','website_check_2026-12-03','relationship_status','contact_name','contact_email','phone','net_rates_received','rate_validity','payment_terms','cancellation_terms','commission_or_net','credit_terms','insurance_licence','rating_1to5','notes'])
    for i,(r,s) in enumerate(zip(rows,st),1): w.writerow([f'SUP{i:03d}',*r,s,'not contacted','','','','no','','','','','','','',''])
print(len(rows)); from collections import Counter; print(Counter(s for s in st))
