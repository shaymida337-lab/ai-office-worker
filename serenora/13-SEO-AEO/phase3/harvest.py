# Harvest Google Autocomplete suggestions (public endpoint, no key, no cost) as evidence of real search demand.
# Autocomplete proves a query is searched; it does NOT give volume. Volume/CPC remain MISSING.
import json, time, urllib.parse, urllib.request, sys
HE = ['ספארי טנזניה','ספארי בטנזניה','ספארי יוקרה','ספארי פרטי','ספארי באפריקה','טיול לטנזניה','טנזניה זנזיבר','זנזיבר','טיול לזנזיבר','ירח דבש זנזיבר','ירח דבש באפריקה','ירח דבש ספארי','טיול בר מצווה באפריקה','בר מצווה טנזניה','טיול משפחות אפריקה','ספארי עם ילדים','הנדידה הגדולה','סרנגטי','נגורונגורו','טרנגירה','קילימנג\'רו','טנזניה מחיר','ספארי מחיר','כמה עולה ספארי','מתי לטוס לטנזניה','טנזניה עונה','חיסונים לטנזניה','ויזה לטנזניה','טיסות לטנזניה','טיסה ישירה לזנזיבר','מלון בזנזיבר','לודג\' בסרנגטי','ספארי צילום','ספארי כשר','טנזניה או קניה','קניה ספארי','רואנדה גורילות','מאוריציוס או זנזיבר','ספארי בדרום אפריקה','מלדיביים ירח דבש','טיול מאורגן לטנזניה','טיול פרטי לטנזניה','ספארי כדור פורח','טנזניה בטיחות','טנזניה מזג אוויר']
EN = ['tanzania safari','luxury tanzania safari','private safari tanzania','tanzania safari and zanzibar','tanzania honeymoon','zanzibar honeymoon','serengeti safari','serengeti lodge','ngorongoro crater','great migration tanzania','mara river crossing','calving season serengeti','tanzania family safari','tanzania safari cost','luxury safari cost','best time to visit tanzania','tanzania safari itinerary','10 day tanzania safari','7 day tanzania safari','14 day tanzania','tanzania safari from israel','zanzibar luxury resort','zanzibar beach resort','serengeti balloon safari','tanzania photography safari','tanzania vs kenya safari','tanzania safari packages','tarangire national park','chem chem','four seasons serengeti','andbeyond ngorongoro','lemala camp','singita grumeti','mnemba island','bar mitzvah safari','kosher safari','tanzania visa','tanzania safari tips','what to pack for safari','is tanzania safe']
def get(q, hl, gl):
    u = 'https://suggestqueries.google.com/complete/search?client=firefox&hl=%s&gl=%s&q=%s' % (hl, gl, urllib.parse.quote(q))
    try:
        with urllib.request.urlopen(u, timeout=10) as r: return json.loads(r.read().decode('utf-8', 'replace'))[1]
    except Exception as e: return []
out = {}
for lang, seeds, hl, gl in (('he', HE, 'he', 'il'), ('en', EN, 'en', 'us')):
    for s in seeds:
        for q in (s, s + ' '):
            for i, sug in enumerate(get(q, hl, gl)):
                k = (lang, sug.strip())
                if k not in out: out[k] = {'lang': lang, 'kw': sug.strip(), 'seed': s, 'rank': i + 1, 'gl': gl}
            time.sleep(0.3)
json.dump(list(out.values()), open('raw/autocomplete-2026-12-03.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), sum(1 for k in out if k[0]=='he'), sum(1 for k in out if k[0]=='en'))
