# CAC / funnel model per monthly budget. Benchmarks are cited; NYIKARA-specific rates are ESTIMATES (no campaign has run).
import csv
FX = 3.258
SRC = {
 'google_travel_cpc_usd': (2.12, 'WordStream/LocalIQ Google Ads Benchmarks 2025 – Travel (US data): CPC $2.12, CTR 8.73%, CVR 5.75%, CPL $73.70 – wordstream.com/blog/2025-google-ads-benchmarks'),
 'google_travel_cvr': (0.0575, 'same source'),
 'google_travel_cvr_alt': (0.0249, 'Focus Digital 2025 (16k US campaigns): Travel CVR 2.49%, cost/conv $22.55 – focus-digital.co/google-ads-average-cost-per-conversion/'),
}
# Scenarios (₪). Hebrew luxury-safari terms are a small, contested auction (10+ Israeli advertisers seen in Google Ads Transparency IL) – so CPC above the US travel average is assumed.
SC = {
 'conservative': dict(g_cpc=14, g_cvr=0.025, m_cpc=4.5, m_cvr=0.012, qual=0.30, close=0.06),
 'base':         dict(g_cpc=9,  g_cvr=0.04,  m_cpc=3.0, m_cvr=0.02,  qual=0.40, close=0.10),
 'optimistic':   dict(g_cpc=6,  g_cvr=0.0575,m_cpc=2.0, m_cvr=0.03,  qual=0.50, close=0.15),
}
SPLIT_G = 0.6  # 60% Google search (intent), 40% Meta (demand creation + retargeting)
CONTRIB = 22832  # ₪ net profit per booking BEFORE CAC: blended mix from 05-Pricing/v3 (₪20,332 net after ₪2,500 assumed CAC)
CONTRIB_LOW = 11399  # NY01 7-day smart couple (₪8,899 + 2,500)
OVERHEAD = 15000
BUDGETS = [1500, 3000, 5000, 10000, 20000]
rows = [['budget_ils_month', 'scenario', 'google_clicks', 'meta_clicks', 'leads', 'qualified_leads', 'customers_per_month', 'cpl_ils', 'cost_per_qualified_lead_ils', 'cac_ils', 'meets_QL<=150', 'meets_CAC<=1500', 'contribution_after_ads_ils (blended mix)', 'profit_after_overhead_ils', 'months_per_booking']]
for b in BUDGETS:
    for name, s in SC.items():
        gc = b * SPLIT_G / s['g_cpc']; mc = b * (1 - SPLIT_G) / s['m_cpc']
        leads = gc * s['g_cvr'] + mc * s['m_cvr']; ql = leads * s['qual']; cust = ql * s['close']
        cpl = b / leads; cpql = b / ql; cac = b / cust
        contrib = cust * CONTRIB - b
        rows.append([b, name, round(gc), round(mc), round(leads, 1), round(ql, 1), round(cust, 2), round(cpl), round(cpql), round(cac), 'yes' if cpql <= 150 else 'no', 'yes' if cac <= 1500 else 'no', round(contrib), round(contrib - OVERHEAD), round(1 / cust, 1) if cust else ''])
csv.writer(open('cac-by-budget.csv', 'w', newline='')).writerows(rows)
# Bookings and ad budget needed for profit targets (base & conservative CAC)
t = [['target_monthly_profit_ils', 'scenario', 'cac_ils', 'bookings_needed_per_month (blended mix)', 'ad_budget_needed_ils_per_month', 'bookings_needed_if_all_7day_smart']]
for target in (50000, 100000):
    for name in SC:
        cac = [r for r in rows[1:] if r[0] == 5000 and r[1] == name][0][9]
        n = (target + OVERHEAD) / (CONTRIB - cac); n7 = (target + OVERHEAD) / (CONTRIB_LOW - cac)
        ok = CONTRIB > cac
        t.append([target, name, cac, round(n, 1) if ok else 'not viable (CAC > contribution)', round(n * cac) if ok else 'n/a', round(n7, 1) if CONTRIB_LOW > cac else 'not viable'])
csv.writer(open('profit-targets.csv', 'w', newline='')).writerows(t)
for r in rows: print(r)
for r in t: print(r)
