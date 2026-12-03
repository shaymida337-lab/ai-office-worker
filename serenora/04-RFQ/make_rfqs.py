# Generates uniform English RFQs. DRAFTS ONLY: none has been sent (sending needs owner approval).
import os
SENDER = "[Founder name] · NYIKARA (company registration pending) · [business email – pending domain] · [phone – pending]"
COMMON_ASK = """Please quote, for each item below:
1. 2027 STO / contracted NET rates (non-commissionable) and published rack rates, per person sharing, by season (please state season dates).
2. Single, child (by age band), teen and third-person policies; family-room / connecting-room options.
3. What is included (meals, drinks, game activities, park/conservation fees, crater fee, transfers, laundry, Wi-Fi).
4. Deposit, balance due date, accepted payment methods and currency, any card or bank surcharges.
5. Cancellation schedule, amendment policy and force-majeure terms.
6. Release / option-hold policy and how long a provisional hold is kept.
7. Minimum-night rules, closure months, minimum age for activities.
8. Agent registration requirements (documents, trade-licence, credit terms) and any FAM/site-inspection policy.
9. Marketing permissions: may we name your property on our website and use your official images? Please share the media kit and usage terms.
10. A named reservations contact and emergency contact."""
RFQS = [
 ("01","Elewana Collection","reservations@elewanacollection.com (verify on site)","Arusha Coffee Lodge (Plantation Room & Suite, 1N, B&B); Tarangire Treetops (2N, Game Package); The Manor at Ngorongoro (2N, Game Package); Serengeti Pioneer Camp (3N, FB/GP) for Dec–Jun; Serengeti Migration Camp (3N, FB/GP) for Jul–Nov; Kilindi Zanzibar (3N, AI) as alternative.","We have the published 2027 rack sheet (valid 3 Jan 2027–4 Jan 2028); we are requesting agent NET/STO rates and confirmation of which table applies to Serengeti Migration Camp."),
 ("02","Asilia Africa","(verify on asiliaafrica.com contact page)","The Highlands (2N), Oliver's Camp (2N), Namiri Plains / Sayari / Dunia (3N by season), Matemwe Retreat (3N) — as like-for-like alternatives to the Elewana itinerary.",""),
 ("03","Nomad Tanzania","(verify on nomad-tanzania.com)","Kuro Tarangire (2N), Entamanu Ngorongoro (2N), Lamai Serengeti (3N, Jul–Oct), Serengeti Safari Camp mobile (3N, Dec–Jun); private vehicle & guide option.",""),
 ("04","Lemala Camps & Lodges","(verify on lemalacamps.com)","Lemala Mpingo Ridge (2N), Lemala Ngorongoro or Osonjoi (2N), Lemala Kuria Hills (3N, Jul–Oct), Lemala Ewanjan/Ndutu (3N, Dec–Mar).",""),
 ("05","Chem Chem Safari Lodges","(verify on chemchemsafari.com)","Chem Chem Lodge, Luxury Tented Suite, 2N, all-inclusive incl. walking & night drives; confirm 2027 rates (we hold 2026 rates), conservation fee and April closure.",""),
 ("06","andBeyond","(verify on andbeyond.com – agent/trade portal)","Ngorongoro Crater Lodge (2N), Klein's Camp (3N, Jul–Oct), Grumeti Serengeti Tented Camp (3N, Jun) and Mnemba Island (3N, incl. boat transfers).","Our andBeyond figures are estimates; we need current 2027 rates."),
 ("07","Four Seasons Safari Lodge Serengeti","(verify on fourseasons.com/serengeti)","3N Serengeti, double room & family suite, full board with game drives; Dec–Jun dates.",""),
 ("08","Coastal Aviation (copy: Auric Air, Flightlink)","(verify on coastal.co.tz)","Scheduled seats 2027: Seronera/Ndutu → Zanzibar; Lake Manyara → Kogatende; JRO → Arusha; infant/child fares; baggage policy (15 kg soft bags); agent NET fares and ticketing time limits; private charter rates for 2–6 pax.","Seen publicly: Seronera–ZNZ about $601 gross; Manyara–Kogatende about $355 + $68 tax. Please confirm 2027 agent NET."),
 ("09","The Luxury Africa (Tanzania DMC)","(verify on theluxuryafrica.com)","FULL PACKAGE quote for the 12D/11N flagship (Luxury & Ultra tiers) for 2 adults and for 2A+2C (8,10), months Feb, Aug, Nov 2027: lodges, private Land Cruiser + senior guide, park fees, internal flights, balloon, transfers, Zanzibar. Please price ALSO the ground-only part (vehicle + guide per day, transfers, park-fee handling, 24/7 local emergency support).","Used for the DMC-package vs component-by-component comparison."),
 ("10","Zuri Zanzibar","(verify on zurizanzibar.com)","3N, Bungalow / Suite, half board vs full board; honeymoon and family offers; airport transfers; May closure confirmation.",""),
]
os.makedirs('rfqs',exist_ok=True)
for n,name,to,items,note in RFQS:
    body=f"""DRAFT – NOT SENT – requires owner approval before sending
To: {name} – {to}
Subject: Agent rate request 2027 – private luxury safari programme from Israel (NYIKARA)

Dear {name} reservations team,

We are setting up NYIKARA, a specialist planner of private luxury safaris in Tanzania and Zanzibar for travellers from Israel (Hebrew and English service). Our flagship is a private 12-day / 11-night journey: Arusha 1N, Tarangire 2N, Ngorongoro 2N, Serengeti 3N (placed by migration month), Zanzibar 3N, with private vehicle and guide throughout.

We expect a small number of high-value bookings (typically couples, families of 4 and private groups of up to 8), year-round, and would like to evaluate working with you.

Products we would like priced:
{items}

{COMMON_ASK}

{('Context: ' + note) if note else ''}

We are not requesting holds or making any booking at this stage, and nothing in this message is a commitment.

Kind regards,
{SENDER}
"""
    open(f'rfqs/RFQ-{n}-{name.split(" (")[0].replace(" ","-").replace("&","and")}.txt','w').write(body)
print(sorted(os.listdir('rfqs')))
