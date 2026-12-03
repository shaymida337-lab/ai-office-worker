# Build keywords-he.csv / keywords-en.csv (200 each) from autocomplete evidence + analyst classification.
# Volume, CPC, competition, seasonality curve: MISSING (no keyword tool access). Fill from Google Keyword Planner.
import json, re, csv
D = json.load(open('raw/autocomplete-2026-12-03.json'))
serp = {}
for r in csv.DictReader(open('../../02-Competitors/phase3/serp-IL-2026-12-03.csv')):
    serp.setdefault(r['keyword'], []).append(r)
EXCL_HE = r'רמת גן|משקפ|8370|גרמניה|סדרה|פירוש|סרט|אבישי|חדשות|סיפור דרך|ספרי ילדים|גלישה|כרמיאל|אילת|דובאי|במדבר|צלילה|סאן|יוטיוב|נכה|חבר$|מוזל|כניסה|לילה|באנגלית|תמונות|גובה|אירועים|sky|חבד'
EXCL_EN = r'\bjobs?\b|movie|song|lyrics|reddit|tripadvisor forum|map$|wikipedia|youtube|logo|wallpaper|clipart|game|lego|toy|cast|\bpdf\b|stock|careers|for sale|shirt|book$|pictures|images|quotes|meaning|coloring|drawing|animal|\bvs\b chem|chem chem (shampoo|ral)|chemchem|chemistry|ohio|zoo|columbus|disney|busch|florida|kenya airways|costume|costco|joke|from india|india|uk$|from uk|australia|photos?$|picture|pictures|requirements|gift|speech|cake|card'
def rules(k, lang):
    s = k.lower()
    he = lang == 'he'
    # intent
    if re.search(r'מחיר|כמה עולה|מאורגן|פרטי|חבילה|טיול|\bcosts?\b|price|packages?|tour|operator|book|deal|all inclusive|הכל כלול|private|luxury|יוקרה|itinerary|day', s): intent = 'commercial'
    elif re.search(r'ויזה|visa|חיסונ|vaccin|מזג אוויר|weather|עונה|best time|מתי|pack|safe|בטיחות|tips|המלצות|vs|או |עדיף', s): intent = 'informational'
    else: intent = 'commercial-investigation' if re.search(r'safari|ספארי|honeymoon|ירח דבש|lodge|לודג|resort|מלון|camp', s) else 'informational'
    if re.search(r'מחיר|כמה עולה|\bcosts?\b|price|packages|\bbook', s) and re.search(r'ספארי|safari|טנזניה|tanzania|זנזיבר|zanzibar', s): intent = 'transactional'
    # landing page
    p = '/guide/tanzania/'
    for pat, page in [(r'ויזה|visa', '/guide/visa-entry/'), (r'חיסונ|vaccin|malaria|yellow fever', '/guide/health-vaccines/'), (r'מזג אוויר|weather|עונה|best time|מתי|month|january|february|march|april|may|june|july|august|september|october|november|december|באוגוסט|באפריל|דצמבר|ינואר|יולי|ספטמבר', '/guide/when-to-go/'),
                      (r'כמה עולה|מחיר|\bcosts?\b|price|budget', '/pricing-guide/'), (r'טיסה|טיסות|flight|fly', '/guide/flights-from-israel/'), (r'ירח דבש|honeymoon', '/journeys/honeymoon/'), (r'בר מצווה|bar mitzvah|bat mitzvah', '/journeys/bar-mitzvah/'),
                      (r'ילדים|משפחות|family|kids|children', '/journeys/family/'), (r'כשר|kosher|שומרי מסורת', '/journeys/kosher-on-request/'), (r'נדידה|migration|crossing|calving|mara', '/journeys/migration/'), (r'צילום|photograph', '/journeys/photo-safari/'),
                      (r'בטיחות|safe', '/guide/safety/'), (r'\bpack(ing)?\b|what to pack|לארוז|ציוד', '/guide/packing/'), (r'קניה|kenya|רואנדה|rwanda|דרום אפריקה|south africa|botswana|מאוריציוס|mauritius|מלדיב|maldives', '/compare/destinations/'),
                      (r'זנזיבר|zanzibar|mnemba|מנמבה', '/destinations/zanzibar/'), (r'lodge|לודג|camp|four seasons|andbeyond|singita|lemala|chem chem|מלון|resort', '/lodges/'),
                      (r'סרנגטי|serengeti|balloon|כדור פורח', '/destinations/serengeti/'), (r'נגורונגורו|ngorongoro', '/destinations/ngorongoro/'), (r'טרנגירה|tarangire', '/destinations/tarangire/'), (r'קילימנג|kilimanjaro', '/destinations/kilimanjaro-add-on/'),
                      (r'פרטי|private', '/private-safari/'), (r'יוקרה|luxury', '/luxury-safari/'), (r'\b(7|8|10|12|14)\b.*(day|ימים)|itinerary|מסלול', '/journeys/'), (r'מאורגן', '/private-vs-group/')]:
        if re.search(pat, s): p = page; break
    # conversion potential (analyst judgement)
    conv = 'high' if intent == 'transactional' or re.search(r'פרטי|יוקרה|private|luxury|honeymoon|ירח דבש|בר מצווה|bar mitzvah|packages|from israel|מישראל', s) else 'medium' if intent in ('commercial', 'commercial-investigation') else 'low'
    if re.search(r'זול|בזול|cheap|budget|עצמאי|למטייל|backpack', s): conv = 'low (budget/self-drive intent – off-positioning)'
    # seasonality hint (qualitative, not measured)
    if re.search(r'חנוכה|hanukkah', s): sea = 'peaks before Hanukkah (Nov–Dec) – hypothesis'
    elif re.search(r'פסח|passover', s): sea = 'peaks Jan–Mar before Passover – hypothesis'
    elif re.search(r'בר מצווה|bar mitzvah', s): sea = 'booked 9–15 months ahead; summer travel – hypothesis'
    elif re.search(r'נדידה|migration|crossing|mara', s): sea = 'interest rises Mar–Jul ahead of Jul–Oct crossings – hypothesis'
    elif re.search(r'calving|המלטות', s): sea = 'interest Aug–Dec ahead of Jan–Mar – hypothesis'
    else: sea = 'MISSING (needs Keyword Planner 12-month trend)'
    comp = '; '.join(f"#{r['rank']} {r['domain']}" for r in serp.get(k, [])[:5]) or 'not sampled (SERP sample covers 6 HE keywords only)'
    return intent, p, conv, sea, comp
for lang, excl in (('he', EXCL_HE), ('en', EXCL_EN)):
    rows = [d for d in D if d['lang'] == lang and not re.search(excl, d['kw'].lower())]
    # rank: commercial/brand-relevant first, then by autocomplete rank
    def score(d):
        i, p, c, *_ = rules(d['kw'], lang)
        return ({'high': 0, 'medium': 1}.get(c, 2), d['rank'])
    rows.sort(key=score)
    top = [d for d in rows if score(d)[0] < 2]; low = [d for d in rows if score(d)[0] == 2]
    rows = (top[:150] + low[:50]) if len(low) >= 50 else rows[:200]
    rows = rows + [d for d in top[150:] + low[50:] if d not in rows][:200 - len(rows)]
    with open(f'keywords-{lang}.csv', 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['keyword', 'lang', 'evidence', 'autocomplete_seed', 'autocomplete_position', 'monthly_volume', 'seasonality', 'competition', 'cpc_ils', 'intent', 'landing_page', 'organic_competitors_sample', 'conversion_potential', 'data_status'])
        for d in rows:
            i, p, c, sea, comp = rules(d['kw'], lang)
            w.writerow([d['kw'], lang, f"Google Autocomplete gl={d['gl']} 2026-12-03", d['seed'], d['rank'], 'MISSING', sea, 'MISSING', 'MISSING', i, p, comp, c, 'volume/CPC/competition MISSING – Semrush 0 units, OpenSEO 4 credits; fill from Google Keyword Planner (free with an Ads account – needs owner approval to open)'])
    print(lang, len(rows))
