#!/usr/bin/env python3
"""Top-30 supplier shortlist with a weighted score. Evidence and sources sit on every row.
Scores are 1–5. A criterion with no evidence is scored 2 and listed under `unverified`, so
missing data lowers the score instead of being guessed.  Run: python3 17-Procurement/score_suppliers.py"""
import csv, pathlib
HERE = pathlib.Path(__file__).resolve().parent
W = {'quality': .30, 'reliability': .15, 'licensing': .15, 'safety': .15, 'value': .15, 'trade': .10}
TA = 'Tripadvisor via Firecrawl/Alexandria, 2026-12-03'
TATO = 'tatotz.org member profile (TTLB-licensed members list), 2026-12-03'
ELW_SEALS = 'elewanacollection.com shows WTTC SafeTravels + TourSafe Africa seals'
ELW_MEDIA = 'elewanacollection.com/news-information/downloads: public media library; material stays Elewana property, credit the property'

# id, name, category, role, scores(q,r,l,s,v,t), evidence, media/white-label/distribution, unverified
S = [
 ('SUP004', 'Lemala Camps & Lodges (Hamerkop, Mpingo Ridge, Ngorongoro TC, Ewanjan, Ndutu, Mara, Kuria Hills)', 'Lodge', 'Signature/Icons/Smart backbone',
  (5, 4, 3, 3, 5, 4), f'TA: Mpingo 4.9 (533), Ewanjan 4.9 (716), Kuria Hills 4.9 (726), Ngorongoro TC 4.7 (613), Ndutu 4.8 (152), Hamerkop 4.9 (113) [{TA}]. Rack rates public on lemalacamps.com/rates (valid to 31 May 2027). Own DMC arm (Lemala DMC).',
  'Rates sheet is addressed to agents (2020 rack PDF on Wetu mentions agents and Lemala DMC). Media: gallery only; image licence to request in writing.', 'licensing, safety, insurance'),
 ('SUP001', 'Elewana Collection (Arusha Coffee Lodge, Tarangire Treetops, The Manor, Pioneer, Migration Camp)', 'Lodge', 'Classic Luxury (A) + Icons (C: The Manor)',
  (5, 5, 3, 4, 3, 5), f'TA: Treetops 4.9 (1,147), The Manor 4.9 (617), Pioneer 5.0 (1,266), Arusha Coffee Lodge 4.5 (1,396) [{TA}]. 2027 rate PDF with child policy. {ELW_SEALS}.',
  f'{ELW_MEDIA}. Wetu iBrochures with downloadable videos for agents. Sells through the trade worldwide.', 'licensing'),
 ('SUP030', 'Kilindi Zanzibar (Elewana)', 'Resort', 'Beach for Icons (C)',
  (5, 5, 3, 4, 2, 5), f'TA 4.8 (563) [{TA}]. All-inclusive villas; 2027 Elewana PDF.', ELW_MEDIA, 'licensing'),
 ('SUP035', 'Baraza Resort & Spa Zanzibar', 'Resort', 'Beach for Signature/Smart; May substitute for Zuri',
  (5, 4, 2, 2, 5, 3), f'TA 4.9 (1,925) [{TA}]. All-inclusive 2027 bands $555–831.50 pp (+festive $971.50) per magicalafrica.com.', 'Sold through overseas agents (two agents publish its rates). Media licence unknown.', 'licensing, safety, media'),
 ('SUP002', 'Asilia Africa (Namiri Plains, The Highlands, Sayari, Oliver\'s, Dunia)', 'Lodge', 'Premium alternative / Ultra',
  (5, 5, 4, 3, 2, 5), f'TA: Namiri Plains 5.0 (880), The Highlands 4.9 (519), Ubuntu 4.9 (576) [{TA}]. ATTA member (atta.travel). Conservation charge $10 pppn from 1 Jun 2024. ~5% GRI for 2026.',
  'Agent newsletter via ATTA; distribution through the trade. Image assets in the ATTA content library; licence to confirm.', 'safety'),
 ('SUP003', 'Nomad Tanzania (Lamai, Entamanu, Kuro, Serengeti Safari Camp)', 'Lodge', 'Premium alternative',
  (5, 4, 3, 3, 2, 4), f'TA: Lamai 5.0 (561), Entamanu 4.9 (217), Kuro 4.9 (156), Serengeti Safari Camp 4.9 (349) [{TA}].', 'Trade-led brand; media and white-label terms unknown.', 'licensing, safety, price'),
 ('SUP005', 'Chem Chem Safari Lodges', 'Lodge', 'Ultra (Tarangire); closed in April',
  (5, 4, 3, 3, 2, 4), f'TA: Chem Chem 4.9 (197), Little Chem Chem 5.0 (91) [{TA}]. 2026 rate PDF public; conservation fee $210 pppn; closed April.', 'Recommended (trade) rate sheet published. Media unknown.', 'licensing, safety'),
 ('SUP006', '&Beyond (Ngorongoro Crater Lodge, Klein\'s, Mnemba)', 'Lodge', 'Ultra',
  (5, 5, 3, 4, 1, 5), f'TA: Crater Lodge 4.8 (940), Lake Manyara Tree Lodge 4.7 (269), Grumeti River Lodge 4.8 (170) [{TA}].', 'Global trade sales team; media and licence to request.', 'licensing; 2027 rates are estimates'),
 ('SUP007', 'Four Seasons Safari Lodge Serengeti', 'Lodge', 'Ultra (central Serengeti)',
  (5, 5, 3, 4, 1, 4), f'TA 4.8 (1,153) [{TA}]. Only OTA prices found ($1,465/room night on Expedia, Nov 2026).', 'Global distribution (GDS, OTAs, agents).', 'licensing; rate sheet'),
 ('SUP110', 'The Retreat at Ngorongoro', 'Lodge', 'Ngorongoro for Smart (D); Apr–May substitute',
  (5, 3, 2, 2, 5, 2), f'TA 4.9 (1,351) [{TA}]. $210 low / $357.50 high pp (2025, latest published) per getsafaritours.com.', 'Unknown.', 'licensing, safety, trade, 2027 rates'),
 ('SUP009', 'Gibb\'s Farm', 'Lodge', 'Ngorongoro highlands alternative',
  (5, 5, 2, 2, 3, 3), f'TA 4.8 (1,037) [{TA}].', 'Unknown.', 'licensing, safety, rates'),
 ('SUP013', 'Meliá Serengeti Lodge (Meliá Collection)', 'Lodge', 'Central Serengeti alternative',
  (5, 4, 3, 4, 3, 4), f'TA 4.9 (774) [{TA}]. Chain-managed (Meliá). Sister Ngorongoro Lodge 4.8 (332), $1,035 pp on safari.com.', 'Chain trade programme; online booking engine.', 'rates'),
 ('SUP029', 'Zuri Zanzibar', 'Resort', 'Beach for Classic (A); closed May',
  (4, 4, 2, 3, 3, 3), f'TA 4.6 (899) [{TA}]. HB, about $395–670 pp (third-party).', 'Unknown.', 'licensing, rate sheet'),
 ('SUP036', 'Xanadu Luxury Villas & Retreat', 'Resort', 'Boutique beach option (honeymoon)',
  (5, 3, 2, 2, 3, 2), f'TA 4.8 (150) [{TA}].', 'Unknown.', 'rates, licensing, safety'),
 ('SUP042', 'Gold Zanzibar Beach House & Spa', 'Resort', 'Large-volume beach option (families)',
  (4, 4, 2, 3, 3, 3), f'TA 4.6 (2,086) [{TA}].', 'Unknown.', 'rates, licensing'),
 ('SUP052', 'Roy Safaris', 'DMC', 'Ground operator candidate',
  (5, 5, 5, 3, 3, 3), f'TA 5.0 (1,934) [{TA}]. TATO member [{TATO}]. 35+ years (own profile).', 'White label / international resale: ask in the RFQ.', 'insurance certificate, white label'),
 ('SUP045', 'Ranger Safaris', 'DMC', 'Ground operator candidate (luxury)',
  (5, 5, 5, 3, 3, 3), f'TA 4.9 (973) [{TA}]. TATO member; 30 years (TATO profile) [{TATO}].', 'White label: ask in the RFQ.', 'insurance certificate, white label'),
 ('SUP046', 'Leopard Tours', 'DMC', 'Ground operator (scale, 220 vehicles)',
  (5, 5, 5, 3, 3, 3), f'TA 4.9 (952) [{TA}]. TATO member; est. 1985; 220 safari vehicles (TATO profile) [{TATO}].', 'Large inbound operator, works with overseas tour operators.', 'insurance certificate'),
 ('SUP056', 'Shadows of Africa', 'DMC', 'Ground operator candidate',
  (5, 4, 5, 3, 3, 3), f'TA 5.0 (1,765) [{TA}]. TATO member [{TATO}].', 'Ask in the RFQ.', 'insurance certificate, white label'),
 ('SUP047', 'Hoopoe Safaris', 'DMC', 'Boutique ground operator',
  (5, 4, 5, 3, 3, 3), f'TA 4.9 (134) [{TA}]. TATO member [{TATO}].', 'Ask in the RFQ.', 'insurance certificate'),
 ('SUP055', 'Duma Explorer', 'DMC', 'Ground operator candidate',
  (5, 4, 2, 2, 3, 3), f'TA 5.0 (706) [{TA}]. Publishes balloon prices ($599 2026, $660 2027).', 'Ask in the RFQ.', 'TATO/TTLB, insurance'),
 ('SUP043', 'The Luxury Africa (DMC)', 'DMC', 'Full-package benchmark & candidate',
  (4, 3, 2, 2, 4, 4), f'TA 4.9 (38) [{TA}]. Public 12-day Tanzania+Zanzibar: luxury from $10,700 pp, midrange from $7,250 pp.', 'Calls itself a DMC (B2B). White label to confirm.', 'TATO/TTLB, insurance, volume'),
 ('SUP044', 'Tanganyika Expeditions', 'DMC', 'Ground operator candidate',
  (5, 3, 2, 2, 2, 3), f'TA 5.0 (88) [{TA}].', 'Ask in the RFQ.', 'TATO/TTLB, insurance, prices'),
 ('SUP054', 'Wayo Africa', 'DMC', 'Walking/adventure add-ons',
  (4, 3, 2, 2, 2, 3), f'TA 4.8 (200) [{TA}].', 'Ask.', 'TATO/TTLB, insurance, prices'),
 ('SUP064', 'Coastal Aviation', 'Air-domestic', 'Serengeti → Zanzibar, Manyara → Kogatende',
  (3, 5, 4, 3, 3, 4), 'Published fares/timetable (Arusha–Kogatende $355 + $68 taxes); widest bush network.', 'Agent fares through the trade.', 'safety audit (ask for AOC + insurance)'),
 ('SUP065', 'Auric Air', 'Air-domestic', 'Second carrier for the same sectors',
  (3, 4, 4, 3, 4, 3), 'Third-party fare $490 Serengeti → Zanzibar (vs Coastal $601).', 'Agent fares.', 'safety audit'),
 ('SUP066', 'Flightlink', 'Air-domestic', 'Backup carrier', (3, 3, 4, 3, 5, 3), 'Third-party NET fare $395 Serengeti → Zanzibar.', 'Agent fares.', 'safety audit'),
 ('SUP088', 'Serengeti Balloon Safaris', 'Experience', 'Balloon flight (all tiers)', (5, 5, 3, 3, 3, 3), 'Original Serengeti balloon operator; $599 (2026) listed; $660 from Jan 2027 via Duma Explorer.', 'Sold through DMCs and lodges.', 'insurance certificate'),
 ('SUP091', 'AMREF Flying Doctors (Maisha evacuation)', 'Emergency', 'Air evacuation membership', (4, 5, 4, 5, 4, 3), 'East African air ambulance NGO; Maisha cover per traveller.', 'Retail and trade memberships.', 'price for 2027'),
 ('SUP093', 'Global Rescue', 'Emergency', 'Alternative evacuation membership', (4, 4, 3, 4, 3, 3), 'Global field rescue and medical advisory memberships.', 'Retail; trade terms to ask.', 'Tanzania coverage detail'),
]
rows = []
for sid, name, cat, role, sc, ev, media, unv in S:
    total = round(sum(w * s for w, s in zip(W.values(), sc)), 2)
    rows.append([sid, name, cat, role, *sc, total, ev, media, unv])
rows.sort(key=lambda r: -r[10])
hdr = ['id', 'name', 'category', 'role_in_product', 's_quality_reviews', 's_reliability', 's_licensing', 's_safety_insurance', 's_price_value', 's_trade_distribution', 'weighted_score', 'evidence', 'distribution_white_label_media', 'unverified']
with open(HERE / 'out' / 'top30-suppliers.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(hdr); [w.writerow([i + 1] + r if False else r) for i, r in enumerate(rows)]
print(len(rows), 'suppliers'); [print(f'{i+1:2}. {r[10]:.2f} {r[0]} {r[1][:60]}') for i, r in enumerate(rows)]
