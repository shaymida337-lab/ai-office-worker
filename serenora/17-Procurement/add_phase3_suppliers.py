#!/usr/bin/env python3
"""Phase 3: add every supplier contacted via aut8 that was missing from the directory, extend the
directory schema to a supplier-management system, and map each Gmail inquiry to explicit directory IDs
(name-token matching produced false positives, e.g. Harel/Phoenix; explicit IDs replace it).
Sources: Gmail hello@aut8.co.il sent folder (read-only, 2026-12-03); supplier websites as listed."""
import csv, pathlib
HERE = pathlib.Path(__file__).resolve().parent
DIR = HERE.parent / '03-Suppliers' / 'supplier-directory.csv'
LST = HERE / 'contacted-aut8.csv'

NEW = [  # id, category, name, website, area, role, critical_component, notes
 ('SUP111','DMC','Gosheni Safaris','https://goshenisafaris.com','Arusha','alternative','ground-ops',
  'Founded Arusha 2009; claims own fleet 50+ Land Cruisers (Instagram bio). VERIFIED on own site: runs all Tanzania ground ops for Another World Geographic Ltd (עולם אחר), 5 groups/yr for 3 years (goshenisafaris.com/about/dmc/another-world-israel-group-safaris-northern-tanzania). Has a Global Partners programme for foreign agents. Israel-market limits: none published – ask.'),
 ('SUP112','DMC','Africa Spirit','https://www.africa-spirit.com','Arusha','alternative','ground-ops','Inquiry BOUNCED (safari@africa-spirit.com does not exist). Website not checked.'),
 ('SUP113','DMC','Shidolya Tours & Safaris','https://www.shidolya.co.tz','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP114','DMC','Kiwoito Africa Safaris','https://www.kiwoitoafricasafaris.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP115','DMC','EWA Safari Outfitters (Extreme Wilderness Adventures)','https://www.theextremewilderness.com','Arusha','alternative','ground-ops','Identity EWA = theextremewilderness.com is the sender\'s assumption – confirm.'),
 ('SUP116','DMC','Takims Holidays','https://www.takimsholidays.com','Arusha','alternative','ground-ops','Long-established Arusha DMC. Website not checked.'),
 ('SUP117','DMC','Kiliclimb Africa Safaris','https://www.kiliclimbafricasafaris.com','Moshi/Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP118','DMC','Roadside Expeditions','https://www.roadsidetanzania.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP119','Lodge','Wellworth Collection','https://www.wellworthgroup.com','Northern TZ','alternative','lodging-premium','Lodge group (Tarangire/Serengeti/Ngorongoro/Lake Manyara). Website not checked.'),
 ('SUP120','Resort','Essque Zalu Zanzibar','https://www.essquehotels.com','Nungwi, Zanzibar','alternative','lodging-beach','Website not checked.'),
 ('SUP121','DMC','Lion Crest Expeditions','https://www.lioncrestsafaris.com','Arusha','alternative','ground-ops','REPLIED 2026-12-03: works with travel advisors; NET per enquiry only, for real dates and group size, reply within 24h. Note: contacted twice by aut8 (duplicate already exists).'),
 ('SUP122','DMC','Nguli Tours','https://www.ngulitours.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP123','DMC','Lindo Travel','https://www.lindotravel.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP124','DMC','Serengeti Smile','https://www.serengetismile.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP125','DMC','Bobby Safaris','https://www.bobbysafaris.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP126','DMC','Tanzania Choice Safaris','https://www.tanzaniachoicesafaris.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP127','DMC','Suricata Safaris','https://www.suricatasafaris.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP128','DMC','Lion King Adventures','https://www.lionkingadventures.com','Arusha','alternative','ground-ops','Also listed by owner as a competitor (sells direct to consumers). Website not checked.'),
 ('SUP129','DMC','Epic Luxury Safaris','https://www.epicluxurysafaris.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP130','DMC','African Big Cats Safaris','https://www.africanbigcatssafaris.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP131','DMC','Serengeti Wakanda Tours','https://www.serengetiwakandatours.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP132','DMC','Savannah Explorers','https://www.savannahexplorers.com','Arusha','alternative','ground-ops','Website not checked.'),
 ('SUP133','DMC','Soul of Tanzania','https://www.souloftanzania.com','Arusha','alternative','ground-ops','Website not checked.'),
]
# Tanganyika verification (appended to SUP044 notes)
TANG = ('VERIFIED (own site, references list 2013–2018, tanganyika.com/nos-references-7-fr.htm): groups for "MAGMA AFRICAN DRIVE – ISRAEL" '
        '(37 and 38 pax), also Carmel/Luna Group/Israelair Israeli groups. Contact page lists a Tel Aviv representative. Current (2025–26) '
        'Magma relationship NOT confirmed publicly; Magma Tanzania page does not name its ground operator. Israel-market limits: none published – ask.')
# Explicit mapping: inquiry email -> directory IDs it covers
MAP = {
 'reservations@essquehotels.com':'SUP120','info@wellworthgroup.com':'SUP119','tradeenquiry@andbeyond.com':'SUP006 SUP017 SUP031 SUP048',
 'reservationsmeliaserengeti@melia.com':'SUP013','salesserengeti@fourseasons.com':'SUP007','info@takimsholidays.com':'SUP116',
 'info@theextremewilderness.com':'SUP115','info@kiwoitoafricasafaris.com':'SUP114','safari@africa-spirit.com':'SUP112',
 'admin@shidolya.co.tz':'SUP113','sonia@tanganyika.com':'SUP044','stay@baraza-zanzibar.com':'SUP035','zuri@beachcomber-holidays.com':'SUP029',
 'info@lioncrestsafaris.com':'SUP121','res@lemalacamps.com':'SUP004','leopardtours@leopardtours.co.tz':'SUP046','info@rangersafaris.com':'SUP045',
 'enquiries@roysafaris.co.tz':'SUP052','info@kiliclimbafricasafaris.com':'SUP117','info@ngulitours.com':'SUP122','info@lindotravel.com':'SUP123',
 'info@roadsidetanzania.com':'SUP118','info@serengetismile.com':'SUP124','travel@bobbysafaris.com':'SUP125',
 'safari@legendaryexpeditions.co.tz':'SUP015 SUP025','info@nomad-tanzania.com':'SUP003 SUP011 SUP050','safaris@tanzaniachoicesafaris.com':'SUP126',
 'info@suricatasafaris.com':'SUP127','info@lionkingadventures.com':'SUP128','operations@epicluxurysafaris.com':'SUP129',
 'reservations@elewana.com':'SUP001 SUP026 SUP030','info@africanbigcatssafaris.com':'SUP130','info@serengetiwakandatours.com':'SUP131',
 'info@savannahexplorers.com':'SUP132','info@theluxuryafrica.com':'SUP043','info@souloftanzania.com':'SUP133',
 'marketing@goshenisafaris.com':'SUP111','agentmarketing@asiliaafrica.com':'SUP002 SUP010 SUP019 SUP020 SUP024 SUP038 SUP049',
}
SCHEMA = ['licence_tala','tato_member','liability_insurance','associations','reviews_source','reviews_score','reviews_count',
          'net_rate_file','availability_status','white_label','image_rights','inquiry_status','inquiry_date','inquiry_thread',
          'response_summary','last_response_date','followup_due','israel_market_notes','sources']

con = list(csv.DictReader(open(LST)))
for c in con:
    c['directory_ids'] = MAP[c['email_or_domain']]
cc = list(con[0].keys())
with open(LST, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=cc); w.writeheader(); w.writerows(con)

rows = list(csv.DictReader(open(DIR)))
cols = list(rows[0].keys()) + [c for c in SCHEMA if c not in rows[0]]
have = {r['id'] for r in rows}
for n in NEW:
    if n[0] in have: continue
    rows.append({c: '' for c in cols} | dict(zip(['id','category','name','website','area','role','critical_component','notes'], n))
                | {'relationship_status': 'contacted via aut8', 'net_rates_received': 'no', 'website_check_2026-12-03': 'not checked'})
byid = {r['id']: r for r in rows}
s = byid['SUP044']
if 'MAGMA' not in s['notes']: s['notes'] = (s['notes'] + ' ' + TANG).strip()
s['israel_market_notes'] = 'Past Israeli groups incl. Magma African Drive (2013–18); Tel Aviv rep listed. Possible channel conflict with Israeli competitors.'
g = byid['SUP111']
g['israel_market_notes'] = 'Ground operator of עולם אחר (Another World Geographic) – 5 groups/yr x 3 yrs (Aug & Sep 2026 groups). Possible channel conflict; ask about exclusivity.'
g['sources'] = 'https://goshenisafaris.com/about/dmc/another-world-israel-group-safaris-northern-tanzania ; https://goshenisafaris.com/global-partners'
s['sources'] = 'https://www.tanganyika.com/nos-references-7-fr.htm ; https://www.tanganyika.com/contact.php?lg=en'
for r in rows:
    for c in cols: r.setdefault(c, '')
    r['inquiry_status'] = r['inquiry_status'] or 'not contacted'
for c in con:
    for i in c['directory_ids'].split():
        r = byid[i]
        r['inquiry_date'] = c['date_sent']; r['inquiry_thread'] = c['gmail_thread']
        n = c['notes']
        r['inquiry_status'] = ('BOUNCED' if 'BOUNCED' in n else 'REPLIED' if 'REPLIED' in n else 'AUTO-REPLY' if 'auto-reply' in n else 'SENT – no reply')
        if r['inquiry_status'] != 'SENT – no reply':
            r['response_summary'] = n; r['last_response_date'] = '2026-12-03'
        r['followup_due'] = '' if r['inquiry_status'] == 'BOUNCED' else '2026-12-10 (owner approval required)'
        if r['relationship_status'].startswith('not contacted'): r['relationship_status'] = 'contacted via aut8'
with open(DIR, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(rows)
print(len(rows), 'suppliers;', sum(1 for r in rows if r['inquiry_status'] != 'not contacted'), 'covered by inquiries')
