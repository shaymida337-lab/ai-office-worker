#!/usr/bin/env python3
"""Draft lodge pages for properties under review (not yet in any journey).

Source of truth: the "drafts" list in assets/data/catalog-2027.json. Every fact there
comes from a document the supplier sent (fact sheet or rate sheet); prices are never
copied. Pages are built from an existing lodge page so the layout matches, and a
"Under review" block is written into lodges.html between <!--m:drafts--> markers.
Idempotent: re-running rewrites the same files.

Usage: python3 tools/draft_lodges.py
"""
import html
import json
import os
import re

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'lodge-baraza-zanzibar.html'

L = {
    'en': {
        'kicker': 'Lodge · draft', 'area': 'Area', 'op': 'Operator', 'meal': 'Meal basis (per rate sheet)',
        'stay': 'Accommodation (per rate sheet)', 'size': 'Size', 'rooms': 'Rooms and suites (per fact sheet)',
        'fac': 'Facilities (per fact sheet)', 'incl': 'Included in the full-board rate (per rate sheet)',
        'times': 'Check-in / check-out', 'dist': 'Getting there', 'status': 'Status',
        'levels': 'In levels', 'none': 'Not yet in any level or journey',
        'jh': 'Journeys that use it',
        'jp': 'None yet. This property is under review and does not appear in any NYIKARA journey or level. We will add it only once the details, availability and terms are confirmed with the supplier.',
        'src': 'Source', 'note': 'An independent property. Naming it implies no partnership. No prices or availability are shown. Photos will be added only with documented usage rights.',
        'ill': 'Illustration, not the property', 'desc': '{n}: location, accommodation and what the supplier has confirmed so far. A draft page; no prices.',
        'sec_h': 'Under review', 'sec_p': 'Properties whose suppliers have sent us their fact sheets or rate sheets. They are drafts: not yet in any journey, no prices, and no photos until usage rights are documented.',
        'open': 'Draft page', 'crumb': 'Breadcrumb', 'home': 'Home', 'lodges': 'Lodges',
    },
    'he': {
        'kicker': 'לודג׳ · טיוטה', 'area': 'אזור', 'op': 'מפעיל', 'meal': 'בסיס ארוחות (לפי המחירון)',
        'stay': 'סוגי לינה (לפי המחירון)', 'size': 'גודל', 'rooms': 'חדרים וסוויטות (לפי דף המידע)',
        'fac': 'מתקנים (לפי דף המידע)', 'incl': 'כלול בתעריף פנסיון מלא (לפי המחירון)',
        'times': 'צ׳ק־אין / צ׳ק־אאוט', 'dist': 'הגעה', 'status': 'סטטוס',
        'levels': 'ברמות', 'none': 'עדיין לא משויך לרמה או למסע',
        'jh': 'מסעות שבהם הוא מופיע',
        'jp': 'עדיין אין. הנכס בבדיקה ואינו מופיע באף מסע או רמה של NYIKARA. נוסיף אותו רק אחרי אישור הפרטים, הזמינות והתנאים מול הספק.',
        'src': 'מקור', 'note': 'נכס עצמאי. אזכורו אינו מעיד על שותפות. לא מוצגים מחירים או זמינות. תמונות יתווספו רק עם הרשאת שימוש מתועדת.',
        'ill': 'איור. לא תמונה של המקום', 'desc': '{n}: מיקום, סוגי לינה ומה שהספק אישר עד כה. עמוד טיוטה, ללא מחירים.',
        'sec_h': 'בבדיקה', 'sec_p': 'נכסים שהספקים שלחו לנו את דפי המידע או המחירונים שלהם. אלה טיוטות: עדיין לא בשום מסע, בלי מחירים, ובלי תמונות עד שהרשאת השימוש מתועדת.',
        'open': 'לעמוד הטיוטה', 'crumb': 'פירורי לחם', 'home': 'בית', 'lodges': 'לודג׳ים',
    },
}


def e(s):
    return html.escape(s, quote=True)


def spec(d, lang):
    t = L[lang]
    rows = [(t['area'], d['area'][lang]), (t['op'], d['operator'])]
    for key in ('size', 'meal', 'stay', 'rooms', 'fac', 'incl', 'times', 'dist', 'status'):
        if d.get(key):
            v = d[key][lang] if isinstance(d[key], dict) else d[key]
            if isinstance(v, list):
                v = '<ul class="list-clean">' + ''.join(f'<li>{e(x)}</li>' for x in v) + '</ul>'
            else:
                v = e(v)
            rows.append((t[key], v))
    rows.append((t['levels'], e(t['none'])))
    rows.append((t['src'], e(d['source'][lang])))
    return '<dl class="spec">' + ''.join(f'<dt>{a}</dt><dd>{b}</dd>' for a, b in rows) + '</dl>'


def page(base, d, lang):
    t = L[lang]
    slug, name, scene = d['slug'], d['name'], d['scene']
    n = e(name)
    desc = e(t['desc'].format(n=name))
    p = base
    p = re.sub(r'<title>.*?</title>', f'<title>{n} · NYIKARA</title>', p, count=1)
    p = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m.group(1) + desc, p)
    p = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + n, p)
    p = p.replace(BASE, slug + '.html')
    p = p.replace('data-page="lodge-baraza-zanzibar"', f'data-page="{slug}"')
    p = p.replace('"name":"Baraza Resort & Spa"', '"name":' + json.dumps(name, ensure_ascii=False))
    p = p.replace('<li aria-current="page">Baraza Resort &amp; Spa</li>', f'<li><a href="lodges.html">{t["lodges"]}</a></li><li aria-current="page">{n}</li>')
    p = re.sub(r'<p class="kicker">[^<]*</p>\s*<h1><bdi>[^<]*</bdi></h1>\s*<p class="lede">[^<]*</p>',
               f'<p class="kicker">{t["kicker"]}</p>\n  <h1><bdi>{n}</bdi></h1>\n  <p class="lede">{e(d["lede"][lang])}</p>', p, count=1)
    p = re.sub(r'scenes/[a-z]+\.svg', f'scenes/{scene}.svg', p)
    p = re.sub(r'<dl class="spec">.*?</dl>\s*<p class="small muted">[^<]*</p>', spec(d, lang), p, count=1, flags=re.S)
    p = re.sub(r'<section class="band paper2"><div class="wrap"><h2>[^<]*</h2><ul class="list-clean ticks">.*?</ul>\s*<p class="small muted">[^<]*</p></div></section>',
               f'<section class="band paper2"><div class="wrap"><h2>{t["jh"]}</h2><p>{t["jp"]}</p>\n<p class="small muted">{t["note"]}</p></div></section>',
               p, count=1, flags=re.S)
    assert n in p and t['jp'] in p, slug
    return p


def card(d, lang):
    t = L[lang]
    return (f'<article><figure class="plate "><img src="../assets/scenes/{d["scene"]}.svg" alt="" loading="lazy" width="1600" height="900">'
            f'<figcaption>{t["ill"]}</figcaption></figure><div style="padding-top:14px"><span class="tag">{e(d["tag"][lang])}</span>'
            f'<h3 style="margin-top:10px"><bdi>{e(d["name"])}</bdi></h3><p class="muted small">{e(d["lede"][lang])}</p>'
            f'<p class="small"><a href="{d["slug"]}.html">{t["open"]}</a></p></div></article>')


def main():
    cat = json.load(open(os.path.join(SITE, 'assets/data/catalog-2027.json'), encoding='utf-8'))
    drafts = cat['drafts']['properties']
    for lang in ('en', 'he'):
        base = open(os.path.join(SITE, lang, BASE), encoding='utf-8').read()
        # Start from the untouched base layout (no media markers from the media build).
        base = re.sub(r'<!--m:[a-z-]+-->|<!--/m:[a-z-]+-->', '', base)
        for d in drafts:
            out = os.path.join(SITE, lang, d['slug'] + '.html')
            new = page(base, d, lang)
            if os.path.exists(out):
                old = open(out, encoding='utf-8').read()
                if '<!--m:' in old:  # media already placed by build_media.py: keep the file, it is rebuilt there
                    continue
            open(out, 'w', encoding='utf-8').write(new)
        lp = os.path.join(SITE, lang, 'lodges.html')
        t = open(lp, encoding='utf-8').read()
        sec = (f'<section class="band" aria-labelledby="drafts-h"><div class="wrap"><div class="head-row"><h2 id="drafts-h">{L[lang]["sec_h"]}</h2>'
               f'<p>{L[lang]["sec_p"]}</p></div><div class="draft-grid">' + ''.join(card(d, lang) for d in drafts) + '</div></div></section>')
        block = f'<!--m:drafts-->{sec}<!--/m:drafts-->'
        if '<!--m:drafts-->' in t:
            t = re.sub(r'<!--m:drafts-->.*?<!--/m:drafts-->', lambda m: block, t, count=1, flags=re.S)
        else:
            i = t.index('<section class="band paper2"><div class="wrap"><h2>')
            t = t[:i] + block + '\n' + t[i:]
        open(lp, 'w', encoding='utf-8').write(t)
    print(len(drafts), 'draft properties')


if __name__ == '__main__':
    main()
