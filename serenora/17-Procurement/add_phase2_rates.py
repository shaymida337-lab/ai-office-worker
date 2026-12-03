#!/usr/bin/env python3
"""Phase 2 (procurement): adds Lemala / Baraza / The Retreat lodges, closed-month substitutes,
and three flagship alternatives (signature, icons, smart) to 05-Pricing/engine/rates-2027.json.
Idempotent: re-running overwrites the same keys. Sources are recorded on every entry."""
import json, pathlib
P = pathlib.Path(__file__).resolve().parent.parent / '05-Pricing/engine/rates-2027.json'
r = json.loads(P.read_text())
LEM = 'https://www.lemalacamps.com/rates/'
LEM_NOTE = 'lemalacamps.com/rates, read 2026-12-03: USD pp sharing per night, full board incl. house drinks, laundry; excl. govt levies, guide & vehicle. Valid 6 Jan 2026 – 31 May 2027. Jun–Dec 2027: +5% ESTIMATE until the 2027/28 sheet is out.'
S = r['seasons_2027']
S['lemala_hamerkop'] = {'low': [3, 4, 5], 'mid': [1, 2, 6, 10, 11], 'high': [7, 8, 9, 12]}
S['lemala_mpingo'] = {'low': [3, 4, 5], 'mid': [1, 2, 10, 11], 'high': [6, 7, 8, 9, 12]}
S['lemala_ngorongoro_tc'] = {'low': [3, 4, 5], 'mid': [10, 11], 'high': [1, 2, 6, 7, 8, 9, 12]}
S['lemala_ewanjan'] = {'low': [3, 4, 5, 11], 'mid': [1, 2, 6, 10], 'high': [7, 8, 9, 12]}
S['lemala_ndutu'] = {'high': [1, 2, 3, 12], 'low': [4, 5, 6, 7, 8, 9, 10, 11]}
S['lemala_mara'] = {'low': [6], 'mid': [10], 'high': [7, 8, 9], 'closed': [1, 2, 3, 4, 5, 11, 12]}
S['lemala_kuria'] = {'low': [1, 2, 11], 'mid': [6, 10], 'high': [7, 8, 9, 12], 'closed': [3, 4, 5]}
S['retreat_ngorongoro'] = {'high': [1, 2, 6, 7, 8, 9, 10, 12], 'low': [3, 4, 5, 11]}
S['baraza'] = {'low': [4, 5, 11], 'mid': [1, 2, 3, 6, 9, 10], 'high': [7, 8], 'festive': [12]}
S['_note_phase2'] = 'Split months use the dearer band (same rule as before). December uses the high/festive band.'

def lemala(name, area, pps, smap, ta, **kw):
    d = {'name': name, 'area': area, 'basis': 'Full board incl. house drinks', 'pps': pps, 'season_map': smap,
         'status': 'rack_published', 'rate_year': '2026/27', 'uplift_to_2027': 0.05, 'uplift_from_month': 6,
         'source': LEM_NOTE, 'url': LEM, 'tripadvisor': ta, 'operator': 'Lemala Camps & Lodges'}
    d.update(kw); return d

L = r['lodges']
L['hamerkop_house'] = lemala('Hamerkop House by Lemala – Arusha', 'Usa River, Arusha', {'low': 250, 'mid': 352, 'high': 484}, 'lemala_hamerkop', '4.9 (113)')
L['lemala_mpingo_ridge'] = lemala('Lemala Mpingo Ridge – Tarangire', 'Tarangire', {'low': 585, 'mid': 869, 'high': 1458}, 'lemala_mpingo', '4.9 (533)', alt_for='tarangire', closed_substitute=None)
L['lemala_ngorongoro_tc'] = lemala('Lemala Ngorongoro Tented Camp – crater rim', 'Ngorongoro (inside NCA)', {'low': 370, 'mid': 480, 'high': 720}, 'lemala_ngorongoro_tc', '4.7 (613)',
    inside_ncaa=True, closed_months=[4, 5], closed_substitute='retreat_ngorongoro',
    closed_note='Apr–May are not on the published sheet; we ASSUME the camp is closed and substitute The Retreat at Ngorongoro.')
L['lemala_ewanjan'] = lemala('Lemala Ewanjan Tented Camp – central Serengeti', 'Seronera', {'low': 305, 'mid': 427, 'high': 595}, 'lemala_ewanjan', '4.9 (716)')
L['lemala_ndutu'] = lemala('Lemala Ndutu Tented Camp – calving plains', 'Ndutu (inside NCA)', {'low': 330, 'high': 825}, 'lemala_ndutu', '4.8 (152)',
    closed_months=[4, 5, 6, 7, 8, 9, 10, 11], closed_substitute='lemala_ewanjan', park_fee_note='NCA camp; Serengeti fees used as a conservative proxy.')
L['lemala_mara'] = lemala('Lemala Mara Tented Camp – northern Serengeti', 'Kogatende', {'low': 330, 'mid': 560, 'high': 825}, 'lemala_mara', '4.7 (308)',
    closed_months=[1, 2, 3, 4, 5, 11, 12], closed_substitute='lemala_ewanjan')
L['lemala_kuria_hills'] = lemala('Lemala Kuria Hills Lodge – northern Serengeti', 'Kogatende', {'low': 520, 'mid': 902, 'high': 1496}, 'lemala_kuria', '4.9 (726)',
    closed_months=[3, 4, 5], closed_substitute='lemala_ewanjan', closed_note='Mar–May not on the sheet; assumed closed.')
L['lemala_nanyukie'] = lemala('Lemala Nanyukie – eastern Serengeti', 'Serengeti east', {'low': 585, 'mid': 853, 'high': 1480}, 'lemala_mpingo', 'n/a')
L['retreat_ngorongoro'] = {'name': 'The Retreat at Ngorongoro – villa', 'area': 'Karatu (outside NCA)', 'basis': 'per published sheet (meal basis to confirm)',
    'pps': {'low': 210, 'high': 357.5}, 'season_map': 'retreat_ngorongoro', 'status': 'public_third_party', 'rate_year': 2025, 'uplift_to_2027': 0.10,
    'source': 'getsafaritours.com citing the lodge rate sheet: $210 low / $357.50 high pp (2025, latest published). +10% to 2027 is an ESTIMATE.',
    'url': 'https://www.getsafaritours.com/tanzania/guides/best-safari-lodges-tanzania', 'tripadvisor': '4.9 (1,351)'}
L['baraza_zanzibar'] = {'name': 'Baraza Resort & Spa – one-bedroom villa with plunge pool (All Inclusive)', 'area': 'Bwejuu, Zanzibar', 'basis': 'All inclusive',
    'pps': {'low': 555, 'mid': 705, 'high': 831.5, 'festive': 971.5}, 'season_map': 'baraza', 'status': 'public_third_party', 'rate_year': 2027,
    'source': 'magicalafrica.com (updated 2026-11-20): 2027 rack per person sharing; agrees with a second agent for 2026. Festive 23 Dec–8 Jan (5-night min). Airport transfer $75/vehicle each way (not in rate).',
    'url': 'https://magicalafrica.com/indian-ocean-islands/baraza-resort-and-spa/', 'tripadvisor': '4.9 (1,925)'}
# Closed-month substitutes for the existing tiers (task 11)
L['chem_chem_lodge']['closed_substitute'] = 'tarangire_treetops_gp'
L['chem_chem_lodge']['closed_note'] = 'Closed in April → Tarangire Treetops (Elewana, 4.9/1,147, game package).'
L['zuri_zanzibar']['closed_substitute'] = 'baraza_zanzibar'
L['zuri_zanzibar']['closed_note'] = 'Closed in May → Baraza Resort & Spa (4.9/1,925, all inclusive).'
# Tripadvisor ratings for existing lodges (Tripadvisor via Alexandria, 2026-12-03)
for k, ta in {'arusha_coffee_lodge_suite': '4.5 (1,396)', 'arusha_coffee_lodge_room': '4.5 (1,396)', 'tarangire_treetops_gp': '4.9 (1,147)', 'tarangire_treetops_fb': '4.9 (1,147)',
              'manor_ngorongoro_gp': '4.9 (617)', 'serengeti_pioneer_camp_fb': '5.0 (1,266)', 'chem_chem_lodge': '4.9 (197)', 'andbeyond_crater_lodge': '4.8 (940)',
              'four_seasons_serengeti': '4.8 (1,153)', 'zuri_zanzibar': '4.6 (899)', 'kilindi_zanzibar': '4.8 (563)'}.items():
    L[k]['tripadvisor'] = ta

T = r['tiers']
T['signature'] = {'label_he': 'Signature (Lemala)', 'label_en': 'Signature', 'margin_policy': 'luxury', 'intl_cabin': 'economy',
    'concept': 'One camp family (Lemala, 4.7–4.9 on Tripadvisor) across the whole safari + an all-inclusive pool villa on Zanzibar.',
    'stays': {'arusha': 'hamerkop_house', 'tarangire': 'lemala_mpingo_ridge', 'ngorongoro': 'lemala_ngorongoro_tc',
              'serengeti': {'south': 'lemala_ndutu', 'central': 'lemala_ewanjan', 'west_central': 'lemala_ewanjan', 'north': 'lemala_mara'}, 'zanzibar': 'baraza_zanzibar'}}
T['icons'] = {'label_he': 'Icons Hybrid', 'label_en': 'Icons Hybrid', 'margin_policy': 'luxury', 'intl_cabin': 'economy',
    'concept': 'Pay for the two signature moments (The Manor for the crater, a Kogatende lodge for the river crossings) and save elsewhere.',
    'stays': {'arusha': 'hamerkop_house', 'tarangire': 'lemala_mpingo_ridge', 'ngorongoro': 'manor_ngorongoro_gp',
              'serengeti': {'south': 'lemala_ndutu', 'central': 'lemala_ewanjan', 'west_central': 'lemala_ewanjan', 'north': 'lemala_kuria_hills'}, 'zanzibar': 'kilindi_zanzibar'}}
T['smart'] = {'label_he': 'Smart Luxury 12D', 'label_en': 'Smart Luxury', 'margin_policy': 'luxury', 'intl_cabin': 'economy',
    'concept': 'Same 12D/11N, one night moved from Tarangire to the Serengeti (more game time, fewer lodge changes), The Retreat for Ngorongoro, Baraza for the beach.',
    'nights': {'arusha': 1, 'tarangire': 1, 'ngorongoro': 2, 'serengeti': 4, 'zanzibar': 3},
    'stays': {'arusha': 'hamerkop_house', 'tarangire': 'lemala_mpingo_ridge', 'ngorongoro': 'retreat_ngorongoro',
              'serengeti': {'south': 'lemala_ndutu', 'central': 'lemala_ewanjan', 'west_central': 'lemala_ewanjan', 'north': 'lemala_mara'}, 'zanzibar': 'baraza_zanzibar'}}
r['_meta']['phase2'] = {'updated': '2026-12-03', 'script': '17-Procurement/add_phase2_rates.py'}
P.write_text(json.dumps(r, ensure_ascii=False, indent=1))
print('ok', len(L), 'lodges,', len(T), 'tiers')
