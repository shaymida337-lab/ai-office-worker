# 100+ potential referral partners in Israel, from public web search results on 2026-12-03 (Firecrawl, location Israel).
# Mapping only: NOBODY has been contacted. Any approach needs owner approval and must be logged in CRM v3 (Partners sheet).
import csv
D = '2026-12-03'
# (name, category, url, fit, model, priority)
P = [
# Bar/bat mitzvah producers – NY07 family/bar-mitzvah journey
('Eron Events Productions','bar-mitzvah producer','https://www.eron.co.il/','35 years producing private events incl. bar mitzvah and luxury weddings','referral','A'),
('Hayago – טיולי בני מצווה בעולם','bar-mitzvah producer','https://hayago.co.il/','Already sells bar-mitzvah trips abroad; no East-Africa product seen','B2B co-op (we supply safari)','A'),
('Shon Belaish Productions','bar-mitzvah producer','https://sbluxuryparties.com/bar/','Luxury bar-mitzvah production','referral','A'),
('Arbel Pro Events','bar-mitzvah producer','https://www.arbelpro.co.il/','Markets "events for the top decile" – matching audience','referral','A'),
('בשביל החוויה (Beshvil)','bar-mitzvah producer','https://www.beshvil.com/','Bar-mitzvah journeys and experience trips','referral','B'),
('Plannerz Events','bar-mitzvah producer','https://plannerz.co.il/','Bar/bat mitzvah and luxury events','referral','B'),
('Keren Ofek Productions','bar-mitzvah producer','https://kerenofek.co.il/event-production/bar-mitzvah/','Bespoke bar-mitzvah production','referral','B'),
('ארץ אהבתי – בר מצווה בכותל','bar-mitzvah producer','https://barmitsvabakotel.co.il/','Kotel ceremonies; families may add a trip abroad after the ceremony','referral','C'),
('פורטל בר בת מצווה (בר-בת-מצווה.com)','bar-mitzvah media','https://www.xn--5dbajda6c0cnt.com/','Supplier portal with a "trip abroad" guide','paid listing / content','B'),
('Event360 – מגזין אירועים','bar-mitzvah media','https://event360.co.il/articles/bar-mitzvah-trip-or-event-cost-comparison/','Published "trip vs event" cost article – natural content partner','content','B'),
('AllPlaces','bar-mitzvah media','https://allplaces.co.il/','Article on bar mitzvah abroad vs hall','content','C'),
# Wedding planners – NY04 honeymoon
('Yona Events','wedding planner','https://yonaevents.com/he/','Boutique luxury weddings + bar mitzvahs','referral','A'),
('Dafna Shahar Productions','wedding planner','https://www.instagram.com/dafna_shahar/','Luxury wedding & event planner','referral','A'),
('ORH – Orly Refaeli','wedding planner','https://www.orh.co.il/','Luxury event production company','referral','A'),
('Lumiere Events','wedding planner','https://lumiere-events.co.il/wedding/','Luxury event production & design','referral','A'),
('Bebke Events','wedding planner','https://bebke.co.il/wedding-planners-in-israel','Destination/American-Israeli weddings – EN-speaking couples','referral','A'),
('Noa Bukai Wedding Producer','wedding planner','https://www.haflanet.co.il/product/noa-bukai-wedding-producer/','Boutique luxury weddings','referral','B'),
('Ortal Idisis Wedding Producer','wedding planner','https://www.mit4mit.co.il/top/6628aec0eeee0d9101b66573/','Herzliya wedding producer','referral','B'),
('Oryom – The Wedding Planner','wedding planner','https://www.facebook.com/p/%D7%90%D7%95%D7%A8%D7%99%D7%95%D7%9D-%D7%9E%D7%A4%D7%99%D7%A7%D7%AA-%D7%94%D7%97%D7%AA%D7%95%D7%A0%D7%95%D7%AA-Oryom-The-Wedding-Planner-100063722343526/','Wedding planner','referral','C'),
('Imagine Events','wedding planner','https://www.imagine-events.co.il/','Weddings for clients from US/UK/France – EN market','referral','B'),
('Sharon Hadar Events','wedding planner','https://www.sh-events.co.il/','Nature/concept weddings – nature-loving couples','referral','B'),
('Deluxe Events Production','wedding planner','https://deluxe-hafakot.co.il/weddings-in-israel','Wedding production and design','referral','B'),
('Mit4Mit','wedding media','https://www.mit4mit.co.il/','Largest wedding-supplier directory; honeymoon category','paid listing','B'),
('Haflanet','wedding media','https://www.haflanet.co.il/','Wedding-supplier directory','paid listing','C'),
('Easywed','wedding media','https://easywed.co.il/','Wedding planning portal with honeymoon articles','content','C'),
('Unwrapped – honeymoon fund','wedding gifts','https://unwrapped.wedding/he/guides/honeymoon-fund-or-gift-list','Honeymoon-fund registry: guests fund the safari','integration / referral','A'),
('BuyMe','gift cards','https://buyme.co.il/','Gift-card platform; wedding gift guides','voucher partnership (needs legal check)','C'),
('Swish','gift cards','https://swish.co.il/home/anniversary-event','Couples/anniversary experience vouchers','voucher partnership (needs legal check)','C'),
# Photographers & schools – NY10 photo safari
('Yossi Eshbol (nature photographer)','photographer','https://www.masa.co.il/article/%D7%A6%D7%99%D7%9C%D7%95%D7%9D-%D7%95%D7%97%D7%95%D7%A4%D7%A9%D7%94-%D7%99%D7%93-%D7%91%D7%99%D7%93-%D7%A1%D7%93%D7%A0%D7%90%D7%95%D7%AA/','Leads annual workshops, mostly Africa','private photo-guide for NY10 groups','A'),
('Galitz School of Photography','photo school','https://galitz.co.il/phototrips/','Large photo school; students = photo-safari audience','referral / co-marketing','A'),
('Wild Travel – photography school','photo school','https://www.wildtravel.co.il/photography-school/advance-courses/wildlife-workshop/','Wildlife photography course','referral','A'),
('Studio Harel (RL)','photo school','https://www.studiorl.co.il/photography-trip-abroad/','Runs photo trips abroad','B2B co-op','B'),
('B Photos – nature workshops','photo school','https://bphotos.co.il/','Nature workshops in Israel + abroad','referral','B'),
('Tal Israel – nature photographer','photographer','https://talisrael.co.il/','Nature-photography courses','referral','B'),
('Ilan Shacham – photo tours','photographer','https://ilanshacham.com/phototours/','Award-winning nature photographer; leads tours','private photo-guide','B'),
('Allon Kira – travel photo course','photographer','https://www.allonkira.com/','Photography course for travellers','referral','B'),
('Ziv Koren','photographer','https://www.facebook.com/zivkorenphoto/','Leading Israeli photographer; ran a Mara migration trip','private photo-guide','B'),
('Tomer Azabi – photo trips','photographer','https://www.tomerazabi.com/workshops/%D7%98%D7%99%D7%95%D7%9C%D7%99-%D7%A6%D7%99%D7%9C%D7%95%D7%9D/','Leads Tanzania/Kenya photo trips (check overlap)','B2B co-op','C'),
('Eyal Bartov – lecturer & photographer','lecturer','https://www.youtube.com/watch?v=T_HhXtppL0w','Africa nature lectures (works with Travelog – check exclusivity)','lecture / content','C'),
('Erlich Photo Center','camera store','https://www.erlich.co.il/','Pro camera retailer – telephoto buyers','co-marketing','B'),
('Lens4Rent','camera rental','https://lens4rent.biz/','Lens rental – safari lens package','co-marketing (lens package for clients)','A'),
('Yogend Photo & Video – rentals','camera rental','https://www.j-sale.co.il/128548-%D7%94%D7%A9%D7%9B%D7%A8%D7%95%D7%AA','Camera/lens rental','co-marketing','B'),
('Glikson Photo Rental','camera rental','https://www.arielglikson.com/about','Pro equipment rental','co-marketing','C'),
('CameraCity','camera importer','https://www.facebook.com/CameraCityIsrael/','Importer/distributor','co-marketing','C'),
('View Center','camera store','https://viewcenter.co.il/','Pro photo store','co-marketing','C'),
('Camera.co.il','camera store','https://camera.co.il/','Camera store + repair labs','co-marketing','C'),
('Studio Land','camera store','https://www.studioland.co.il/','Camera store','co-marketing','C'),
('Shefa Spot (SIGMA importer)','camera importer','https://www.sfo.co.il/','SIGMA importer – telephoto lenses','co-marketing','B'),
# Concierge / lifestyle
('Noire7 Concierge','concierge','https://noire7.com/he/concierge/private-travel','Private-travel concierge – plans around client priorities','referral (B2B net)','A'),
('Private Concierge Israel','concierge','https://www.instagram.com/p/DecBRL2odIQ/','Lifestyle management incl. luxury travel','referral','A'),
('Israel Concierge','concierge','https://www.israel-concierge.com/template/our-service','VIP/airport concierge','referral','B'),
('Royalty – luxury cars & concierge','concierge','https://royaltyil.com/en/concierge-services-in-israel-from-the-airport-to-a-real-treat-2/','Luxury car + concierge clientele','referral','B'),
('Pascale Concierge TLV','concierge','https://www.conciergetlv.com/en','French-speaking clientele in Tel Aviv','referral','B'),
('IC Concierge','concierge','https://www.instagram.com/p/DHYjjf3CqDC/','Luxury concierge Israel','referral','C'),
('Gold Star Concierge','concierge','https://goldstarconciergeil.com/','Concierge for Israel-based needs (often olim / EN)','referral','C'),
('Or Hakerem Concierge','concierge','https://www.orhakerem.com/services','Tel Aviv concierge','referral','C'),
('Elite VIP Agency','concierge','https://www.facebook.com/elitevip.agency/','VIP services for business guests','referral','C'),
('Valet / VClub Concierge','concierge','https://en.vclub.org.il/concierge/','High-end property & concierge management','referral','C'),
('Laufer VIP','airport VIP','https://passportnews.co.il/luxury','Airport VIP service – luxury travellers at departure','co-marketing','B'),
# Incentive / corporate
('WTC Specials – incentives','incentive','https://www.wtc-specials.com/incentives','Tailor-made incentive trips for companies/startups','B2B co-op (East-Africa module)','A'),
('Yom Kef – incentive','incentive','https://www.yomkef.co.il/','Bespoke premium incentive events','B2B co-op','B'),
('Elateva – incentive','incentive','https://www.elateva.co.il/','Incentive trips abroad (no Africa product listed)','B2B co-op','B'),
('Uproduction','incentive','https://upe.co.il/','Incentive trip production','B2B co-op','B'),
('Imagine Group','incentive','https://imaginegroup.co.il/','Corporate events abroad','B2B co-op','B'),
('Boutiqo Tourism','incentive','https://www.boutiqo.co.il/','Incentive + boutique tours','B2B co-op','C'),
('Genesis Incentive Tours','incentive','https://genesisincentive.com/he/israel/','Corporate trips','B2B co-op','C'),
('Anat Tour VIP','incentive','https://anattour.co.il/vip-tours/','VIP tours for companies & families','referral','C'),
('bttr – flexible benefits','employee benefits','https://www.bttr.co.il/','Employee benefit budgets spendable on holidays','benefit listing','C'),
# Travel agents (non-Africa specialists) – B2B
('Go East Travel','travel agent','https://goeast.co.il/','Far-East specialist – refers Africa requests out','B2B commission','A'),
('Secretrip','travel agent','https://secretrip.co.il/','Full-service agency','B2B commission','B'),
('Skyline Tours','travel agent','https://skylinetours.co.il/','Personal-service agency','B2B commission','B'),
('Travel with Nili & Maayan','trip planner','https://www.travelwithnilma.com/home','Tailor-made planners (paid planning)','B2B commission','B'),
('Chelly Tours','travel agent','https://chellytours.co.il/tailor-made-trips.html','Tailor-made trips abroad','B2B commission','B'),
('Fly High boutique agency','travel agent','http://www.f-high.com/','Boutique agency','B2B commission','C'),
('Yafit Tours','travel agent','https://yafit-tours.co.il/','Boutique agency','B2B commission','C'),
('Hagitours','travel agent','https://www.hagitours.com/personal-trip','Personal travel agent','B2B commission','C'),
('Fantasy Trip – Tali Koren','trip planner','https://fantasy-trip.com/','Trip-planning consultant','B2B commission','C'),
('VIP Traveler','trip planner','https://viptraveler.co.il/','Itinerary planning for independent travellers','B2B commission','C'),
('Ophir Tours','travel agent','https://www.ophirtours.co.il/','Large agency (packages); possible luxury referrals','B2B commission','C'),
# Media / bloggers
('Two Flying Boys (Mako columnists)','media','https://www.twoflyingboys.com/','Luxury travel blog + Mako column','content / hosted trip (needs disclosure)','A'),
('Passport News – Luxury','media','https://passportnews.co.il/luxury','Trade + luxury travel magazine','PR / advertorial','A'),
('Secretour – Maya Levi','media','https://secretour.co.il/he/','Hotel & lifestyle travel blog','content','B'),
('Roaolam – רואה עולם','media','https://roaolam.com/','Blog with luxury-trips category (40+)','content','B'),
('Tayarut Israel magazine','media','https://www.tayarutisrael.com/','Tourism magazine','PR','C'),
('Xplorer magazine','media','https://www.xplorer.co.il/magazine/home','Travel magazine of outdoor retailer','content / co-marketing','B'),
('Israeli Travel Bloggers','media','https://israelitravelbloggers.com/he/','Collective of Israeli travel bloggers','content','B'),
('Masa magazine','media','https://www.masa.co.il/','Travel magazine; luxury-trips articles','PR','B'),
('Hamusha Be-adasha','media','https://www.hamusha-adasha.co.il/','Travel blog','content','C'),
('Ad Hatyul Haba','media','https://adhatyul.com/','Family travel blog','content','C'),
('Metayelet Michutz Lakufsa','media','https://www.trvbox.co.il/','Travel blog','content','C'),
('Travel with Chen','media','https://travelwithchen.com/','Travel blog incl. honeymoon','content','C'),
('Alter-na-tiva','media','https://www.alter-na-tiva.co.il/','Travel blog','content','C'),
('Meny – "Africa for the Israeli traveller" book','media','https://meny.co.il/hebrew_posts/africa-israeli-traveler-book/','Africa guidebook author','content','B'),
# Lecturers
('Gili Haskin – Africa lectures','lecturer','https://www.gilihaskin.com/%D7%94%D7%A8%D7%A6%D7%90%D7%94-%D7%A2%D7%9C-%D7%90%D7%A4%D7%A8%D7%99%D7%A7%D7%94/','Safari lecture (Kenya & Tanzania)','lecture sponsorship','B'),
('Megalim Olam – Africa lectures','lecturer','https://www.megalimolam.com/lectures-africa','Lectures on Tanzania and Africa','lecture sponsorship','B'),
('Noam Ways – Africa lectures','lecturer','https://www.noam-ways.com/%D7%9E%D7%96%D7%A8%D7%97-%D7%90%D7%A4%D7%A8%D7%99%D7%A7%D7%94-%D7%95%D7%99%D7%A2%D7%93%D7%99%D7%9D-%D7%A0%D7%95%D7%A1%D7%A4%D7%99%D7%9D','East-Africa lectures','lecture sponsorship','C'),
('BizLive – Tanzania lecture platform','lecturer','https://bizlive.co.il/event/76810/','Hosts a Tanzania lecture','event sponsorship','C'),
# Benefit clubs / cards
('Poalim Wonder (Bank Hapoalim)','benefits club','https://www.bankhapoalim.co.il/poalim-wonder/vacation-in','Bank benefits club – travel category','benefit listing (client discount, no commission)','B'),
('FIBI Beyond card','benefits club','https://www.fibi.co.il/private/creditcard/beyond/','Travel-points card (operated with Issta – check conflict)','benefit listing','C'),
('Tov+ (state employees club)','benefits club','https://tovplus.org.il/','Large club incl. vacations','benefit listing','C'),
('Histadrut – Beyachad Bishvilcha','benefits club','https://www.histadrut.org.il/clubs/%D7%91%D7%99%D7%97%D7%93-%D7%91%D7%A9%D7%91%D7%99%D7%9C%D7%9A/','Very large members club','benefit listing','C'),
('Mizrahi-Tefahot business card club','benefits club','https://www.mizrahi-tefahot.co.il/businesscard/tourism/','Business-client tourism benefits','benefit listing','B'),
('FlyAll card','benefits club','https://flyall.co.il/','Travel-rewards card','benefit listing','C'),
('Max benefits','benefits club','https://www.max.co.il/benefits/vacation/hotels','Card benefits – vacation','benefit listing','C'),
('Isracard','benefits club','https://www.isracard.co.il/credit-cards/tov','Card issuer benefits','benefit listing','C'),
('Yours – municipal employees club','benefits club','https://yours.co.il/category/761','Vacation abroad category','benefit listing','C'),
# Insurance (referral both ways)
('Bestie travel insurance','travel insurance','https://bestie.co.il/travel_insurance/blog/bar-mitzvah-abroad/','Travel insurer writing on bar mitzvah abroad – mandatory insurance for our clients','mutual referral (licensing check)','B'),
]
EXCLUDED = [  # competitors that sell their own Africa/Tanzania trips – do NOT approach as partners
('עולם אחר (Another World)','https://www.another-world.co.il/africa'),('Travelog – יומן מסע','https://www.travelog.co.il/photography_tours/'),
('TryIt','https://www.tryit.co.il/photography-journeys/'),('Phototeva','https://phototeva.co.il/'),('Geotours (Ayala)','https://www.geotours.co.il/'),
('Ayala Geographic','https://www.ayalageo.co.il/lectures'),('Muscat Travel Boutique','https://www.muscat.co.il/'),('My Trip','https://my-trip.co.il/'),
('Yoel Amit Safaris','https://yoelamitsafaris.com/'),('Amir Peleg','https://www.amir-peleg.com/african-safari-guide/'),('Authentico','https://authentico.co.il/luxury-tours-guide'),
('Hidden World (private-trip.co.il)','https://www.private-trip.co.il/'),('Issta','https://www.issta.co.il/'),('Eshet Tours','https://www.eshet.com/'),('Spirit (mspirit)','https://mspirit.co.il/')]
pt = {'A': 'A – approach first', 'B': 'B – second wave', 'C': 'C – opportunistic'}
cols = ['partner_id', 'name', 'category', 'source_url', 'source_date', 'why_fit', 'partner_model', 'proposed_terms', 'priority', 'conflict_check', 'contact_status', 'agreement_signed']
def terms(m):
    if 'B2B' in m and 'co-op' in m: return 'net rate to partner (they add their margin) or 8% of land price'
    if 'B2B commission' in m: return '8% of land price excl. flights'
    if 'referral' in m: return '5% of land price excl. flights (7% from 3rd booking/yr)'
    if 'photo-guide' in m: return 'guide fee per trip (fixed) – not a commission'
    if 'benefit' in m: return 'client discount 2–3% instead of commission'
    if 'listing' in m or 'PR' in m or 'advertorial' in m: return 'paid media – needs budget approval'
    if 'voucher' in m: return 'voucher scheme – legal/accounting review first'
    if 'lecture' in m or 'event' in m: return 'sponsorship fee – needs budget approval'
    return 'content swap / affiliate 3% (disclosed)'
rows = [cols]
for i, (n, c, u, f, m, p) in enumerate(P, 1):
    rows.append([f'P-{i:03d}', n, c, u, D, f, m, terms(m), pt[p], 'no Africa product seen in search snippet – verify before approach' if 'co-op' in m or 'B2B' in m else 'n/a', 'NOT CONTACTED – owner approval required', 'N'])
csv.writer(open('partners-israel-100.csv', 'w', newline='')).writerows(rows)
csv.writer(open('excluded-competitors.csv', 'w', newline='')).writerows([['name', 'source_url', 'reason']] + [[n, u, 'sells own Africa/Tanzania trips – competitor'] for n, u in EXCLUDED])
from collections import Counter
print(len(P), Counter(x[1] for x in P).most_common(), Counter(x[5] for x in P))
