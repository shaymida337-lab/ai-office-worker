#!/usr/bin/env python3
"""Inquiry de-duplication gate + top-30 tagging of 03-Suppliers/supplier-directory.csv.
20 suppliers were already contacted separately from hello@aut8.co.il. Until that list is in
contacted-aut8.csv, every supplier stays `HOLD – awaiting aut8 list` and NO inquiry may be sent.
When the list arrives: fill contacted-aut8.csv (name and/or email domain) and re-run.
Matching: normalised name tokens OR website domain == email domain."""
import csv, pathlib, re
HERE = pathlib.Path(__file__).resolve().parent
DIR = HERE.parent / '03-Suppliers' / 'supplier-directory.csv'
LST = HERE / 'contacted-aut8.csv'
if not LST.exists():
    LST.write_text('supplier_name,email_or_domain,date_sent,subject,notes\n')
contacted = [r for r in csv.DictReader(open(LST)) if (r.get('supplier_name') or r.get('email_or_domain'))]
top = {r['id']: (i + 1, r['weighted_score']) for i, r in enumerate(csv.DictReader(open(HERE / 'out' / 'top30-suppliers.csv')))}
rows = list(csv.DictReader(open(DIR)))
cols = list(rows[0].keys())
for c in ['contacted_via_aut8', 'inquiry_gate', 'phase2_top30_rank', 'phase2_score']:
    if c not in cols: cols.append(c)
if not any(r['id'] == 'SUP110' for r in rows):
    rows.append({c: '' for c in cols} | {'id': 'SUP110', 'category': 'Lodge', 'name': 'The Retreat at Ngorongoro', 'website': 'https://www.theretreatngorongoro.com',
                 'area': 'Karatu', 'role': 'alternative', 'critical_component': 'lodging-premium', 'relationship_status': 'not contacted by us',
                 'net_rates_received': 'no', 'notes': 'Added phase 2. Website not checked. TA 4.9 (1,351).'})
norm = lambda s: set(t for t in re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower()).split() if len(t) > 3 and t not in {'safari', 'safaris', 'lodge', 'camp', 'camps', 'tours', 'zanzibar', 'collection', 'tanzania', 'resort'})
dom = lambda s: re.sub(r'^(https?://)?(www\.)?', '', (s or '').lower()).split('/')[0].split('@')[-1]
hits = 0
for r in rows:
    m = None
    for c in contacted:
        if (c['email_or_domain'] and dom(c['email_or_domain']) and dom(c['email_or_domain']) == dom(r['website'])) or (norm(c['supplier_name']) & norm(r['name'])):
            m = c; break
    if not contacted:
        r['contacted_via_aut8'] = 'UNKNOWN'; r['inquiry_gate'] = 'HOLD – awaiting aut8 list'
    elif m:
        hits += 1; r['contacted_via_aut8'] = f"YES {m.get('date_sent','')}".strip(); r['inquiry_gate'] = 'DO NOT CONTACT – already contacted via aut8'
    else:
        r['contacted_via_aut8'] = 'no'; r['inquiry_gate'] = 'eligible after owner approval'
    t = top.get(r['id']); r['phase2_top30_rank'] = t[0] if t else ''; r['phase2_score'] = t[1] if t else ''
with open(DIR, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(rows)
print(f'{len(rows)} suppliers, {len(contacted)} contacted entries, {hits} matches; gate:', 'HOLD' if not contacted else 'active')
