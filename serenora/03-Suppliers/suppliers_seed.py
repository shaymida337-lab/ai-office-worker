# Supplier candidates. Names and websites are public; nothing has been contacted or agreed.
# category | name | url | area | role(primary/alternative) | critical_component
S = """
Lodge|Elewana Collection (Arusha Coffee Lodge, Tarangire Treetops, The Manor, Serengeti Migration & Pioneer Camps, Kilindi)|https://www.elewanacollection.com|Northern TZ + Zanzibar|primary|lodging-luxury
Lodge|Asilia Africa (Namiri Plains, Sayari, Dunia, Olakira, The Highlands, Oliver's Camp)|https://www.asiliaafrica.com|Serengeti/Tarangire/Ngorongoro|alternative|lodging-luxury
Lodge|Nomad Tanzania (Lamai Serengeti, Entamanu Ngorongoro, Kuro Tarangire, Serengeti Safari Camp)|https://www.nomad-tanzania.com|Serengeti/Ngorongoro/Tarangire|alternative|lodging-luxury
Lodge|Lemala Camps & Lodges (Mpingo Ridge, Ngorongoro, Kuria Hills, Ewanjan, Nanyukie, Osonjoi)|https://www.lemalacamps.com|Northern TZ|alternative|lodging-luxury
Lodge|Chem Chem Safari Lodges (Chem Chem Lodge, Little Chem Chem, Forest Chem Chem)|https://www.chemchemsafari.com|Tarangire corridor|primary|lodging-ultra
Lodge|andBeyond (Ngorongoro Crater Lodge, Klein's Camp, Grumeti Serengeti Tented Camp, Lake Manyara Tree Lodge, Mnemba Island)|https://www.andbeyond.com|Northern TZ + Zanzibar|primary|lodging-ultra
Lodge|Four Seasons Safari Lodge Serengeti|https://www.fourseasons.com/serengeti/|Central Serengeti|primary|lodging-ultra
Lodge|Singita (Grumeti Reserves: Sasakwa, Faru Faru, Sabora, Explore)|https://singita.com|Western Corridor|alternative|lodging-ultra
Lodge|Gibb's Farm|https://www.gibbsfarm.com|Karatu/Ngorongoro highlands|alternative|lodging-luxury
Lodge|The Highlands (Asilia)|https://www.asiliaafrica.com|Ngorongoro|alternative|lodging-luxury
Lodge|Entamanu Ngorongoro (Nomad)|https://www.nomad-tanzania.com/camps/entamanu-ngorongoro/|Ngorongoro rim|alternative|lodging-ultra
Lodge|Ngorongoro Serena Safari Lodge|https://www.serenahotels.com|Ngorongoro rim|alternative|lodging-premium
Lodge|Melia Serengeti Lodge|https://www.melia.com|Central Serengeti|alternative|lodging-premium
Lodge|Serengeti Bushtops|https://www.bushtopscamps.com|Northern Serengeti|alternative|lodging-ultra
Lodge|Mwiba Lodge / Legendary Expeditions|https://legendaryexpeditions.com|Southern Serengeti (private)|alternative|lodging-ultra
Lodge|Sanctuary Retreats (Kichakani, Swala)|https://www.sanctuaryretreats.com|Serengeti/Tarangire|alternative|lodging-luxury
Lodge|Tanzania Under Canvas (andBeyond)|https://www.andbeyond.com|Mobile Serengeti|alternative|lodging-luxury
Lodge|Kimondo / Alex Walker's Serian|https://www.serian.com|Serengeti mobile|alternative|lodging-luxury
Lodge|Sayari Camp (Asilia)|https://www.asiliaafrica.com|Northern Serengeti|alternative|lodging-luxury
Lodge|Namiri Plains (Asilia)|https://www.asiliaafrica.com|Eastern Serengeti|alternative|lodging-luxury
Lodge|Lake Masek Tented Camp|https://www.lakemasek.com|Ndutu|alternative|lodging-premium
Lodge|Ndutu Safari Lodge|https://www.ndutu.com|Ndutu|alternative|lodging-mid
Lodge|Tarangire Sopa / Sopa Lodges|https://www.sopalodges.com|Tarangire/Serengeti|alternative|lodging-mid
Lodge|Oliver's Camp (Asilia)|https://www.asiliaafrica.com|Tarangire|alternative|lodging-luxury
Lodge|Legendary Lodge Arusha|https://legendaryexpeditions.com|Arusha|alternative|lodging-luxury
Lodge|Arusha Coffee Lodge (Elewana)|https://www.elewanacollection.com|Arusha|primary|lodging-arrival
Lodge|Rivertrees Country Inn|https://www.rivertrees.com|Arusha (Usa River)|alternative|lodging-arrival
Lodge|Kili Villa|https://www.kilivilla.com|Arusha|alternative|lodging-arrival
Resort|Zuri Zanzibar|https://www.zurizanzibar.com|Zanzibar Kendwa|primary|beach-luxury
Resort|Kilindi Zanzibar (Elewana)|https://www.elewanacollection.com|Zanzibar Kendwa|alternative|beach-luxury
Resort|Mnemba Island (andBeyond)|https://www.andbeyond.com|Mnemba|primary|beach-ultra
Resort|Melia Zanzibar|https://www.melia.com|Zanzibar Kiwengwa|alternative|beach-luxury
Resort|The Residence Zanzibar|https://www.cenizaro.com/theresidence/zanzibar|Zanzibar Kizimkazi|alternative|beach-luxury
Resort|Park Hyatt Zanzibar|https://www.hyatt.com|Stone Town|alternative|beach-luxury
Resort|Baraza Resort & Spa|https://www.baraza-zanzibar.com|Zanzibar Bwejuu|alternative|beach-luxury
Resort|Xanadu Villas|https://www.xanaduvillas.com|Zanzibar Dongwe|alternative|beach-luxury
Resort|Zawadi Hotel|https://www.zawadihotel.com|Zanzibar Michamvi|alternative|beach-luxury
Resort|Matemwe Lodge / Matemwe Retreat (Asilia)|https://www.asiliaafrica.com|Zanzibar Matemwe|alternative|beach-luxury
Resort|Emerson Spice / Emerson Zanzibar|https://www.emersonzanzibar.com|Stone Town|alternative|town-boutique
Resort|Zanzibar White Sand Luxury Villas|https://www.whitesandvillas.com|Zanzibar Paje|alternative|beach-luxury
Resort|Mwezi Boutique Resort|https://www.mwezizanzibar.com|Zanzibar|alternative|beach-boutique
Resort|Gold Zanzibar Beach House|https://www.goldzanzibar.com|Zanzibar Kendwa|alternative|beach-luxury
DMC|The Luxury Africa (Tanzania)|https://theluxuryafrica.com|Arusha|primary|ground-dmc
DMC|Tanganyika Expeditions|https://www.tanganyika.com|Arusha|alternative|ground-dmc
DMC|Ranger Safaris|https://www.rangersafaris.com|Arusha|alternative|ground-dmc
DMC|Leopard Tours|https://www.leopard-tours.com|Arusha|alternative|ground-dmc
DMC|Hoopoe Safaris|https://www.hoopoe.com|Arusha|alternative|ground-dmc
DMC|&Beyond Tanzania ground (andBeyond)|https://www.andbeyond.com|Arusha|alternative|ground-dmc
DMC|Asilia private guiding|https://www.asiliaafrica.com|Arusha|alternative|ground-private-guide
DMC|Nomad Tanzania private guiding|https://www.nomad-tanzania.com|Arusha|alternative|ground-private-guide
DMC|Tanzania Odyssey|https://www.tanzaniaodyssey.com|UK/TZ|alternative|ground-dmc
DMC|Roy Safaris|https://www.roysafaris.com|Arusha|alternative|ground-dmc
DMC|Thomson Safaris (TZ operations)|https://thomsonsafaris.com|Arusha|alternative|ground-dmc
DMC|Wayo Africa|https://www.wayoafrica.com|Arusha|alternative|walking/mobile
DMC|Duma Explorer|https://www.dumaexplorer.com|Arusha|alternative|ground-dmc
DMC|Shadows of Africa|https://www.shadowsofafrica.com|Arusha|alternative|ground-dmc
DMC|Kibo Guides / Kibo Safaris|https://www.kibosafaris.com|Arusha|alternative|ground-dmc
DMC|Tropical Trails|https://www.tropicaltrails.com|Arusha|alternative|ground-dmc
DMC|Zara Tours|https://www.zaratours.com|Moshi|alternative|ground-dmc
DMC|Africa Travel Resource|https://www.africatravelresource.com|UK/TZ|alternative|ground-dmc
DMC|Zanzibar: ZanTours|https://www.zantours.com|Zanzibar|primary|zanzibar-ground
DMC|Zanzibar: Easy Travel & Tours|https://www.easytravel.co.tz|Zanzibar/Arusha|alternative|zanzibar-ground
DMC|Zanzibar: Safari Blue (dhow excursion)|https://www.safariblue.net|Zanzibar|alternative|zanzibar-activity
Air-domestic|Coastal Aviation|https://www.coastal.co.tz|TZ scheduled bush flights|primary|light-aircraft
Air-domestic|Auric Air|https://www.auricair.com|TZ scheduled bush flights|alternative|light-aircraft
Air-domestic|Flightlink|https://www.flightlink.co.tz|TZ scheduled flights|alternative|light-aircraft
Air-domestic|Air Excel|https://www.airexcelonline.com|Northern circuit|alternative|light-aircraft
Air-domestic|Regional Air|https://www.regionaltanzania.com|Northern circuit|alternative|light-aircraft
Air-domestic|Precision Air|https://www.precisionairtz.com|TZ domestic|alternative|domestic-jet
Air-domestic|Air Tanzania|https://www.airtanzania.co.tz|TZ domestic + regional|alternative|domestic-jet
Air-domestic|As Salaam Air|https://www.assalaamair.com|Zanzibar/coast|alternative|light-aircraft
Air-charter|Northern Air|https://www.northernair.co.tz|Charter|alternative|private-charter
Air-charter|Safari Air Link / private charter brokers (TBC)|https://www.coastal.co.tz|Charter|alternative|private-charter
Air-intl|Arkia (TLV-JRO direct, seasonal)|https://www.arkia.co.il|TLV|primary|intl-flight
Air-intl|Israir (TLV-ZNZ direct, seasonal)|https://www.israir.co.il|TLV|primary|intl-flight
Air-intl|Ethiopian Airlines (via ADD)|https://www.ethiopianairlines.com|TLV|alternative|intl-flight
Air-intl|Turkish Airlines (via IST)|https://www.turkishairlines.com|TLV|alternative|intl-flight
Air-intl|Qatar Airways (via DOH)|https://www.qatarairways.com|TLV|alternative|intl-flight
Air-intl|flydubai / Emirates (via DXB)|https://www.flydubai.com|TLV|alternative|intl-flight
Air-intl|EL AL (charter/ad-hoc programmes)|https://www.elal.com|TLV|alternative|intl-flight
Ticketing-IL|Issta (ticketing consolidator candidate)|https://www.issta.co.il|Israel|candidate|ticketing
Ticketing-IL|Ophir Tours|https://www.ophirtours.co.il|Israel|candidate|ticketing
Ticketing-IL|Diesenhaus|https://www.diesenhaus.com|Israel|candidate|ticketing
Ticketing-IL|Gulliver|https://www.gulliver.co.il|Israel|candidate|ticketing
Ticketing-IL|Eshet Tours|https://www.eshet.com|Israel|candidate|ticketing
Ticketing-IL|Flying Carpet / Kishrey Teufa|https://www.flying.co.il|Israel|candidate|ticketing
Ticketing-IL|Amsalem Tours|https://www.amsalem.com|Israel|candidate|ticketing
Experience|Serengeti Balloon Safaris|https://www.balloonsafaris.com|Serengeti|primary|balloon
Experience|Kilimanjaro Balloon Safaris|https://www.kilimanjaroballoonsafaris.com|Serengeti/Tarangire|alternative|balloon
Experience|Adventures Aloft (Wild Frontiers)|https://www.wildfrontiers.com|Serengeti|alternative|balloon
Emergency|Flying Doctors / AMREF Flying Doctors (Maisha evacuation cover)|https://flydoc.org|East Africa|primary|evacuation
Emergency|Knight Support / IMS (TZ evacuation)|https://www.knightsupport.co.za|East Africa|alternative|evacuation
Emergency|Global Rescue|https://www.globalrescue.com|Global|alternative|evacuation
Insurance-IL|Licensed insurance agency partner (TBD – e.g. Passportcard, Harel, Phoenix via agent)|https://www.passportcard.co.il|Israel|candidate|travel-insurance
Insurance-IL|Harel travel insurance|https://www.harel-group.co.il|Israel|alternative|travel-insurance
Insurance-IL|Phoenix travel insurance|https://www.fnx.co.il|Israel|alternative|travel-insurance
Payments|Cardcom (IL payment gateway)|https://www.cardcom.solutions|Israel|candidate|payments
Payments|Tranzila (IL payment gateway)|https://www.tranzila.com|Israel|alternative|payments
Payments|Wise Business (USD supplier payments)|https://wise.com/business|Global|candidate|fx-payments
Payments|Bank FX desk (business account, TBD)|https://www.boi.org.il|Israel|candidate|fx-payments
Visa|Tanzania Immigration e-Visa portal|https://visa.immigration.go.tz|TZ|official|visa
Photo|Licensed image libraries (Alamy / Getty / lodge media kits)|https://www.alamy.com|Global|candidate|photography
Photo|Lodge press kits (via media request to each lodge)|https://www.elewanacollection.com|TZ|candidate|photography
Tech|Cloudflare Pages + Turnstile|https://pages.cloudflare.com|Global|primary|hosting
Tech|Netlify (alternative hosting)|https://www.netlify.com|Global|alternative|hosting
Tech|Google Workspace (Sheets CRM, email)|https://workspace.google.com|Global|candidate|crm-email
Tech|HubSpot Free CRM|https://www.hubspot.com|Global|alternative|crm
Tech|Calendly (consultation booking)|https://calendly.com|Global|candidate|booking
Tech|WhatsApp Business|https://business.whatsapp.com|Global|candidate|messaging
"""
