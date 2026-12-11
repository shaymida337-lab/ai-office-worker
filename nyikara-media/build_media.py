#!/usr/bin/env python3
"""Build NYIKARA site media from nyikara-media/manifest.json.

Default (approved build): converts only items whose permission status is
"approved" into nyikara-website/assets/media and places them in the pages.

--review OUTDIR: copies the site to OUTDIR and also builds items whose
permission is "pending", each marked with a visible "pending permission"
badge. The review build is for local screenshots only and must never be
deployed.

Originals are never copied into the site. Derivatives are AVIF + WebP,
EXIF/GPS stripped.
"""
import argparse, html, json, os, re, shutil, subprocess, sys
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(os.path.dirname(HERE), 'nyikara-website')
LANGS = ('en', 'he')
T = {
    'credit': {'en': 'Photo: {c}', 'he': 'צילום: {c}'},
    'video_credit': {'en': 'Video: {c}', 'he': 'וידאו: {c}'},
    'gallery_h': {'en': 'The balloon morning, in photos', 'he': 'בוקר בכדור הפורח, בתמונות'},
    'gallery_p': {'en': 'From the pre-flight briefing to the bush breakfast. Photos supplied by the balloon operator, Serengeti Balloon Safaris.',
                  'he': 'מתדריך הבטיחות ועד ארוחת הבוקר בשטח. התמונות באדיבות מפעיל הטיסות, Serengeti Balloon Safaris.'},
    'more': {'en': '+{n} photos', 'he': '+{n} תמונות'},
    'open': {'en': 'Open photo: {a}', 'he': 'פתיחת התמונה: {a}'},
    'lodge_gal_h': {'en': 'Inside the lodge', 'he': 'מבפנים'},
    'lodge_gal_p': {'en': 'Photos supplied to NYIKARA. Room categories are not identified from photos.',
                    'he': 'תמונות שסופקו ל־NYIKARA. סוג החדר אינו מזוהה מהתמונות.'},
    'pending': {'en': 'Pending permission. Review only', 'he': 'ממתין לאישור שימוש. לבדיקה בלבד'},
    'home_gal_h': {'en': 'The Serengeti from above', 'he': 'הסרנגטי מלמעלה'},
    'home_gal_p': {'en': 'Cheetah, zebra, flamingos and elephants, photographed at dawn from the air. Photos supplied by Serengeti Balloon Safaris.',
                   'he': 'צ׳יטה, זברות, פלמינגו ופילים, מצולמים מהאוויר עם שחר. התמונות באדיבות Serengeti Balloon Safaris.'},
    'disc_h': {'en': 'Safari, lodges and the sea', 'he': 'ספארי, לודג׳ים וים'},
    'disc_p': {'en': 'Wildlife, the migration, the places you stay and the Indian Ocean: the parts of a journey we plan for you.',
               'he': 'חיות בר, הנדידה, המקומות שבהם תלונו והאוקיינוס ההודי: החלקים של המסע שאנחנו מתכננים עבורכם.'},
    'ill': {'en': 'Illustration', 'he': 'איור'},
    'jg_h': {'en': 'The Serengeti on this journey', 'he': 'הסרנגטי במסע הזה'},
    'jg_p': {'en': 'Every route crosses the Serengeti. Wildlife photographed from the air at dawn, supplied by Serengeti Balloon Safaris. Lodge and Zanzibar photos will appear once their usage rights are confirmed.',
             'he': 'כל מסלול עובר בסרנגטי. חיות הבר מצולמות מהאוויר עם שחר, באדיבות Serengeti Balloon Safaris. תמונות הלודג׳ים וזנזיבר יתווספו אחרי אישור זכויות השימוש.'},
    'tg_h': {'en': 'The Serengeti, in photos', 'he': 'הסרנגטי בתמונות'},
    'tg_p': {'en': 'Herds, predators and the plains, photographed from the air at dawn. Photos supplied by Serengeti Balloon Safaris.',
             'he': 'עדרים, טורפים ומישורים, מצולמים מהאוויר עם שחר. התמונות באדיבות Serengeti Balloon Safaris.'},
    'pause': {'en': 'Pause the slideshow', 'he': 'עצירת המצגת'},
    'play': {'en': 'Play the slideshow', 'he': 'הפעלת המצגת'},
    'slide': {'en': 'Photo {n} of {t}', 'he': 'תמונה {n} מתוך {t}'},
}
# Home "discover" tiles. A tile shows a photo only if its media id is built (approved); otherwise the site's own illustration.
DISCOVER = [
    ('private-safari.html', 'sbs-zebra-above', 'savanna', {'en': 'Safari & wildlife', 'he': 'ספארי וחיות בר'},
     {'en': 'Big cats, elephants and the great herds, with a vehicle and guide of your own.', 'he': 'חתולים גדולים, פילים והעדרים הגדולים, ברכב ועם מדריך משלכם.'}),
    ('great-migration.html', None, 'migration', {'en': 'The Great Migration', 'he': 'הנדידה הגדולה'},
     {'en': 'Where the herds are, month by month, from the calving plains to the Mara River.', 'he': 'איפה העדרים בכל חודש, ממישורי ההמלטה ועד נהר המארה.'}),
    ('lodges.html', None, 'lodge', {'en': 'Luxury lodges & camps', 'he': 'לודג׳ים ומחנות יוקרה'},
     {'en': 'Lodges and tented camps chosen for location, character and service.', 'he': 'לודג׳ים ומחנות אוהלים שנבחרו לפי מיקום, אופי ושירות.'}),
    ('safari-zanzibar.html', None, 'zanzibar', {'en': 'Zanzibar & the beaches', 'he': 'זנזיבר והחופים'},
     {'en': 'White sand and the Indian Ocean after the safari, one short flight away.', 'he': 'חול לבן והאוקיינוס ההודי אחרי הספארי, טיסה קצרה אחת משם.'}),
    ('travel-guide.html', None, 'crater', {'en': 'Ngorongoro Crater', 'he': 'מכתש נגורונגורו'},
     {'en': 'A day on the floor of the caldera, one of the richest wildlife areas in Africa.', 'he': 'יום על קרקעית הקלדרה, מאזורי חיות הבר העשירים באפריקה.'}),
    ('#balloon-gal', 'sbs-elephants', 'balloon', {'en': 'A balloon over the Serengeti', 'he': 'כדור פורח מעל הסרנגטי'},
     {'en': 'A dawn flight over the plains, with breakfast in the bush after landing.', 'he': 'טיסת זריחה מעל המישורים, עם ארוחת בוקר בשטח אחרי הנחיתה.'}),
]
HERO_PAGES = {'hero:home': 'index.html', 'hero:migration': 'great-migration.html', 'hero:calving': 'calving-season-8.html'}
# role -> (page, name as written inside <bdi> in the HTML, name as used in catalog-2027.json)
LODGE_PAGES = {'lodge:four-seasons-serengeti': ('lodge-four-seasons-serengeti.html', 'Four Seasons Safari Lodge Serengeti'),
               'lodge:lemala-mpingo-ridge': ('lodge-lemala-mpingo-ridge.html', 'Lemala Mpingo Ridge'),
               'lodge:toa-hotel-spa': ('lodge-toa-hotel-spa.html', 'TOA Hotel &amp; Spa')}
# role -> (page, marker key, pattern of the illustration plate it replaces)
VIDEO_PAGES = {'video:home': ('index.html', 'balloon-plate', r'<figure class="plate "><img src="\.\./assets/scenes/balloon\.svg"[^>]*><figcaption>[^<]*</figcaption></figure>'),
               'video:migration': ('great-migration.html', 'migration-plate', r'<figure class="plate "><img src="\.\./assets/scenes/migration\.svg"[^>]*><figcaption>[^<]*</figcaption></figure>')}
BALLOON_DAY = re.compile(r'(<li class="day"><div class="when">\d+</div><div><p>[^<]*(?:alloon|כדור פורח)[^<]*</p>)(?:<!--m:day-->.*?<!--/m:day-->)?(</div></li>)', re.S)


def sh(*a):
    subprocess.run(a, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def derive(src, out_dir, mid, widths):
    """Write AVIF + WebP at each width not larger than the source. Returns (widths, w, h)."""
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    done = []
    for w in widths:
        if w > im.width and done:
            continue
        tw = min(w, im.width, round(max(widths) * im.width / im.height))  # portrait: cap the long edge too
        th = round(im.height * tw / im.width)
        r = im.resize((tw, th), Image.LANCZOS)
        for ext, kw in (('avif', dict(quality=55, speed=6)), ('webp', dict(quality=80, method=6))):
            p = os.path.join(out_dir, f'{mid}-{tw}.{ext}')
            if not os.path.exists(p):
                r.save(p, ext.upper(), **kw)  # new file: no EXIF carried over
        done.append(tw)
    return sorted(set(done)), im.width, im.height


def picture(item, lang, sizes, eager=False, cls=''):
    base = '../assets/media/'
    ws = item['_w']
    alt = html.escape(item['alt_' + lang], quote=True)
    srcset = lambda ext: ', '.join(f"{base}{item['id']}-{w}.{ext} {w}w" for w in ws)
    mid = min(ws, key=lambda w: abs(w - 1280))
    h = round(item['_h'] * mid / item['_wd'])
    focus = f' style="object-position:{item["focus"]}"' if item.get('focus') else ''
    load = 'fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"'
    return (f'<picture{cls}><source type="image/avif" srcset="{srcset("avif")}" sizes="{sizes}">'
            f'<source type="image/webp" srcset="{srcset("webp")}" sizes="{sizes}">'
            f'<img src="{base}{item["id"]}-{mid}.webp" alt="{alt}" width="{mid}" height="{h}" {load}{focus}></picture>')


def deferred(pic):
    """A <picture> whose files load only when the slideshow asks for them."""
    return pic.replace(' srcset="', ' data-srcset="').replace('<img src="', '<img data-src="').replace(' loading="lazy"', '')


def slideshow(slides, lang, perms):
    figs, dots = [], []
    for n, (it, cap) in enumerate(slides):
        pic = picture(it, lang, '100vw', eager=(n == 0))
        figs.append(f'<figure class="slide{" is-on" if n == 0 else ""}" data-cap="{html.escape(cap[lang], quote=True)}">'
                    f'{pic if n == 0 else deferred(pic)}{badge(it, lang)}</figure>')
        lab = html.escape(T['slide'][lang].format(n=n + 1, t=len(slides)), quote=True)
        dots.append(f'<button type="button" class="dot" aria-label="{lab}"{" aria-current=\"true\"" if n == 0 else ""}></button>')
    ctl = (f'<div class="slide-ctl"><span class="media-credit">{credit(slides[0][0], lang, perms)}</span>'
           f'<span class="slide-cap">{html.escape(slides[0][1][lang])}</span><span class="dots">{"".join(dots)}</span>'
           f'<button type="button" class="slide-pause" aria-pressed="false" data-l-pause="{T["pause"][lang]}" data-l-play="{T["play"][lang]}" aria-label="{T["pause"][lang]}"></button></div>')
    return f'<div class="scene photo slides" data-slides>{"".join(figs)}</div>{ctl}'


def credit(item, lang, perms, kind='credit'):
    c = perms[item['perm']].get('credit')
    return T[kind][lang].format(c=c) if c else ''


def badge(item, lang):
    return f'<span class="media-pending">{T["pending"][lang]}</span>' if item['_status'] != 'approved' else ''


def big(item):
    return f"../assets/media/{item['id']}-{max(item['_w'])}.webp"


def lb_link(item, lang, perms, group, inner, cls='lb'):
    cap = html.escape(item['alt_' + lang] + (' · ' + credit(item, lang, perms) if credit(item, lang, perms) else ''), quote=True)
    label = html.escape(T['open'][lang].format(a=item['alt_' + lang]), quote=True)
    return f'<a class="{cls}" href="{big(item)}" data-lb="{group}" data-cap="{cap}" aria-label="{label}">{inner}</a>'


def put(t, key, new, first_pattern):
    """Replace marker region KEY, or on first run the first_pattern match."""
    block = f'<!--m:{key}-->{new}<!--/m:{key}-->'
    mk = re.compile(rf'<!--m:{re.escape(key)}-->.*?<!--/m:{re.escape(key)}-->', re.S)
    if mk.search(t):
        return mk.sub(lambda m: block, t, count=1), True
    m = re.search(first_pattern, t, re.S)
    if not m:
        return t, False
    return t[:m.start()] + block + t[m.end():], True


def ensure_assets(t):
    if 'lightbox.js' not in t:
        t = t.replace('<script src="../assets/js/site.js" defer></script>',
                      '<script src="../assets/js/site.js" defer></script><script src="../assets/js/lightbox.js" defer></script>', 1)
    return t


def build(site, statuses, review):
    man = json.load(open(os.path.join(HERE, 'manifest.json'), encoding='utf-8'))
    perms = man['permissions']
    src_root = {'sbs': os.environ.get('SBS_DIR', ''), 'wildlux': os.environ.get('WILDLUX_DIR', ''), 'toa': os.environ.get('TOA_DIR', '')}
    made = set()
    out_dir = os.path.join(site, 'assets', 'media')
    os.makedirs(out_dir, exist_ok=True)
    items = []
    for it in man['items']:
        st = it.get('status') or perms[it['perm']]['status']  # item-level override, e.g. one property approves
        if not it.get('use') or st not in statuses:
            continue
        it['_status'] = st
        if it['type'] == 'image':
            widths = [960, 1600, 2400] if it['role'].startswith('hero') else [640, 1280, 1920]
            src = os.path.join(src_root[it['perm']], it['file'])
            it['_w'], it['_wd'], it['_h'] = derive(src, out_dir, it['id'], widths)
            made.update(f"{it['id']}-{w}.{x}" for w in it['_w'] for x in ('avif', 'webp'))
        items.append(it)
    by_role = {}
    for it in items:
        by_role.setdefault(it['role'], []).append(it)
    gallery = sorted(by_role.get('gallery', []), key=lambda i: i.get('order', 99))
    home_gal = sorted((i for i in items if 'home_order' in i and i['type'] == 'image'), key=lambda i: i['home_order']) or gallery
    by_id = {i['id']: i for i in items}
    videos = {}
    for role in VIDEO_PAGES:
        video = (by_role.get(role) or [None])[0]
        if not video:
            continue
        videos[role] = video
        src = os.path.join(src_root[video['perm']], video['file'])
        start, length = video.get('clip', [0, 12])
        for ext, args in (('mp4', ['-c:v', 'libx264', '-profile:v', 'high', '-crf', '31', '-preset', 'veryslow', '-movflags', '+faststart', '-pix_fmt', 'yuv420p']),
                          ('webm', ['-c:v', 'libvpx-vp9', '-crf', '44', '-b:v', '0', '-row-mt', '1'])):
            p = os.path.join(out_dir, f"{video['id']}.{ext}")
            if not os.path.exists(p):
                sh('ffmpeg', '-y', '-ss', str(start), '-t', str(length), '-i', src, '-an', '-vf', 'scale=960:-2,fps=25', *args, p)
            made.add(f"{video['id']}.{ext}")
        poster = os.path.join(out_dir, f"{video['id']}-poster.webp")
        if not os.path.exists(poster):
            sh('ffmpeg', '-y', '-ss', str(start + 1), '-i', src, '-frames:v', '1', '-vf', 'scale=1280:-2', poster)
        made.add(f"{video['id']}-poster.webp")
    video = videos.get('video:home')
    report = []
    for lang in LANGS:
        for fn in sorted(os.listdir(os.path.join(site, lang))):
            if not fn.endswith('.html'):
                continue
            p = os.path.join(site, lang, fn)
            t = orig = open(p, encoding='utf-8').read()
            used = False
            # 1. Heroes: home slideshow, role heroes, then the page -> photo map
            slides = [(by_id[i], cap) for i, cap in man.get('home_slides', []) if i in by_id]
            if fn == 'index.html' and len(slides) > 1:
                t, ok = put(t, 'hero', slideshow(slides, lang, perms), r'<div class="scene"><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*></div>')
                used |= ok
            ph = man.get('page_heroes', {}).get(fn)
            if ph and ph[0] in by_id:
                it = dict(by_id[ph[0]])
                if ph[1]:
                    it['focus'] = ph[1]
                new = (f'<div class="scene photo">{picture(it, lang, "100vw", eager=True)}'
                       f'<span class="media-credit">{credit(it, lang, perms)}</span>{badge(it, lang)}</div>')
                t, ok = put(t, 'hero', new, r'<div class="scene"><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*></div>')
                used |= ok
            for role, page in HERO_PAGES.items():
                if fn == page and by_role.get(role) and not (fn == 'index.html' and len(slides) > 1):
                    it = by_role[role][0]
                    new = (f'<div class="scene photo">{picture(it, lang, "100vw", eager=True)}'
                           f'<span class="media-credit">{credit(it, lang, perms)}</span>{badge(it, lang)}</div>')
                    t, ok = put(t, 'hero', new, r'<div class="scene"><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*></div>')
                    used |= ok
            # 2. Video plates (home, migration page); on home also the wildlife-led gallery
            for role, (page, key, pat) in VIDEO_PAGES.items():
                v_it = videos.get(role)
                if fn != page or not v_it:
                    continue
                cap = credit(v_it, lang, perms, 'video_credit')
                v = (f'<figure class="plate media-video"><video muted loop playsinline preload="none" data-inview '
                     f'poster="../assets/media/{v_it["id"]}-poster.webp" aria-label="{html.escape(v_it["alt_" + lang], quote=True)}">'
                     f'<source src="../assets/media/{v_it["id"]}.mp4" type="video/mp4">'
                     f'<source src="../assets/media/{v_it["id"]}.webm" type="video/webm"></video>'
                     f'<figcaption>{cap}{badge(v_it, lang)}</figcaption></figure>')
                t, ok = put(t, key, v, pat)
                used |= ok
            if fn == 'index.html' and home_gal and '<!--/m:balloon-plate-->' in t:
                cells = ''.join(lb_link(g, lang, perms, 'home', picture(g, lang, '(max-width:860px) 78vw, ' + ('50vw' if n == 0 else '25vw')) + badge(g, lang), 'lb tile') for n, g in enumerate(home_gal))
                sec = (f'<section class="band paper2" aria-labelledby="balloon-gal"><div class="wrap">'
                       f'<div class="head-row"><h2 id="balloon-gal">{T["home_gal_h"][lang]}</h2><p>{T["home_gal_p"][lang]}</p></div>'
                       f'<div class="media-grid">{cells}</div></div></section>')
                if '<!--m:balloon-gallery-->' in t:
                    t, _ = put(t, 'balloon-gallery', sec, r'$^')
                else:
                    i = t.index('</section>', t.index('<!--/m:balloon-plate-->')) + len('</section>')
                    t = t[:i] + f'\n<!--m:balloon-gallery-->{sec}<!--/m:balloon-gallery-->' + t[i:]
                used = True
            # 2b. Home: "discover" strip right after the intro band
            if fn == 'index.html':
                tiles = []
                for href, mid, scene, h, p_ in DISCOVER:
                    it = by_id.get(mid) if mid else None
                    if it:
                        fig = f'<figure class="plate">{picture(it, lang, "(max-width:520px) 100vw, (max-width:900px) 50vw, 33vw")}{badge(it, lang)}<figcaption>{credit(it, lang, perms)}</figcaption></figure>'
                    else:
                        fig = f'<figure class="plate "><img src="../assets/scenes/{scene}.svg" alt="" loading="lazy" width="1600" height="900"><figcaption>{T["ill"][lang]}</figcaption></figure>'
                    tiles.append(f'<a href="{href}">{fig}<h3>{h[lang]}</h3><p class="muted small">{p_[lang]}</p></a>')
                sec = (f'<section class="band paper2" aria-labelledby="discover-h"><div class="wrap"><div class="head-row"><h2 id="discover-h">{T["disc_h"][lang]}</h2>'
                       f'<p>{T["disc_p"][lang]}</p></div><div class="discover">{"".join(tiles)}</div></div></section>')
                if '<!--m:discover-->' in t:
                    t, _ = put(t, 'discover', sec, r'$^')
                else:
                    i = t.index('</section>', t.index('<section class="band">', t.index('<!--/m:hero-->'))) + len('</section>')
                    t = t[:i] + f'\n<!--m:discover-->{sec}<!--/m:discover-->' + t[i:]
                used = True
            # 2c. Page galleries (journeys and safari topic pages)
            pgal = man.get('page_galleries', {}).get(fn)
            if pgal:
                imgs = [by_id[i] for i in pgal['set'] if i in by_id]
                if len(imgs) >= 4:
                    k = 'jg' if pgal['kind'] == 'journey' else 'tg'
                    cells = ''.join(lb_link(g, lang, perms, 'serengeti', picture(g, lang, '(max-width:860px) 78vw, ' + ('50vw' if n == 0 else '25vw')) + badge(g, lang), 'lb tile') for n, g in enumerate(imgs))
                    sec = (f'<section class="band paper2" aria-labelledby="sg-h"><div class="wrap"><div class="head-row"><h2 id="sg-h">{T[k + "_h"][lang]}</h2>'
                           f'<p>{T[k + "_p"][lang]}</p></div><div class="media-grid">{cells}</div></div></section>')
                    if '<!--m:page-gallery-->' in t:
                        t, _ = put(t, 'page-gallery', sec, r'$^')
                    else:
                        if '<li class="day">' in t:
                            i = t.index('</section>', t.index('<li class="day">')) + len('</section>')
                        elif '<section class="band green">' in t:
                            i = t.rindex('<section class="band green">')
                        else:
                            i = t.index('</main>')
                        t = t[:i] + f'\n<!--m:page-gallery-->{sec}<!--/m:page-gallery-->\n' + t[i:]
                    used = True
            # 3. Itinerary balloon days: thumbnail strip opening the gallery
            if gallery and BALLOON_DAY.search(t):
                show = 4
                def strip(m):
                    cells = []
                    for i, g in enumerate(gallery):
                        inner = picture(g, lang, '160px') + badge(g, lang)
                        if i == show - 1 and len(gallery) > show:
                            inner += f'<span class="more">{T["more"][lang].format(n=len(gallery) - show + 1)}</span>'
                        cells.append(lb_link(g, lang, perms, 'balloon', inner, 'lb' + (' hide' if i >= show else '')))
                    c = credit(gallery[0], lang, perms)
                    return m.group(1) + f'<!--m:day--><div class="day-media">{"".join(cells)}</div><p class="media-note">{c}</p><!--/m:day-->' + m.group(2)
                t = BALLOON_DAY.sub(strip, t, count=1)
                used = True
            # 4. Lodge pages and lodge cards
            for role, (page, name) in LODGE_PAGES.items():
                imgs = sorted(by_role.get(role) or [], key=lambda i: i.get('order', 99))
                if not imgs:
                    continue
                if fn == page:
                    hero = next((i for i in imgs if i.get('lead')), imgs[0])
                    t, ok = put(t, 'hero', f'<div class="scene photo">{picture(hero, lang, "100vw", eager=True)}{badge(hero, lang)}</div>',
                                r'<div class="scene"><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*></div>')
                    used |= ok
                    cells = ''.join(lb_link(g, lang, perms, 'lodge', picture(g, lang, '(max-width:700px) 50vw, 33vw') + badge(g, lang), 'lb tile') for g in imgs)
                    plate = (f'{lb_link(imgs[1], lang, perms, "lodge-plate", picture(imgs[1], lang, "(max-width:860px) 100vw, 50vw"), "lb plate")}')
                    t, ok = put(t, 'lodge-plate', plate, r'<figure class="plate "><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*><figcaption>[^<]*</figcaption></figure>')
                    sec = (f'<section class="band" aria-labelledby="lodge-gal"><div class="wrap"><div class="head-row"><h2 id="lodge-gal">{T["lodge_gal_h"][lang]}</h2>'
                           f'<p>{T["lodge_gal_p"][lang]}</p></div><div class="media-grid three">{cells}</div></div></section>')
                    if '<!--m:lodge-gallery-->' in t:
                        t, _ = put(t, 'lodge-gallery', sec, r'$^')
                    elif ok:
                        i = t.index('</section>', t.index('<!--/m:lodge-plate-->')) + len('</section>')
                        t = t[:i] + f'\n<!--m:lodge-gallery-->{sec}<!--/m:lodge-gallery-->' + t[i:]
                    used = True
                card = re.compile(r'(?:<!--m:card-' + role[6:] + r'-->.*?<!--/m:card-' + role[6:] + r'-->|<figure class="plate "><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*><figcaption>[^<]*</figcaption></figure>)(?=<div style="padding-top:14px"><span class="tag">[^<]*</span><h3[^>]*><bdi>' + re.escape(name) + '</bdi>)', re.S)
                if card.search(t):
                    c = imgs[0]
                    t = card.sub(lambda m: f'<!--m:card-{role[6:]}--><figure class="plate">{picture(c, lang, "(max-width:700px) 80vw, 30vw")}{badge(c, lang)}</figure><!--/m:card-{role[6:]}-->', t)
                    used = True
            if used:
                t = ensure_assets(t)
            if t != orig:
                open(p, 'w', encoding='utf-8').write(t)
                report.append(f'{lang}/{fn}')
    # Planner (booking flow) thumbnails: only lodges with built media, keyed by the catalog name.
    lm = {}
    for role, (page, name) in LODGE_PAGES.items():
        imgs = sorted(by_role.get(role) or [], key=lambda i: i.get('order', 99))
        if imgs:
            c = next((i for i in imgs if i.get('lead')), imgs[0])
            lm[html.unescape(name)] = {'src': f"{c['id']}-{min(c['_w'])}.webp", 'alt_en': c['alt_en'], 'alt_he': c['alt_he'], 'status': c['_status']}
    jp = os.path.join(site, 'assets', 'data', 'lodge-media.json')
    new = json.dumps(lm, ensure_ascii=False, indent=1, sort_keys=True) + '\n'
    if not os.path.exists(jp) or open(jp, encoding='utf-8').read() != new:
        open(jp, 'w', encoding='utf-8').write(new)
    # Remove derivatives no longer produced (e.g. an image that changed role and size set).
    stale = sorted(f for f in os.listdir(out_dir) if f not in made)
    for f in stale:
        os.remove(os.path.join(out_dir, f))
    n_img = sum(1 for i in items if i['type'] == 'image')
    print(json.dumps({'images': n_img, 'videos': len(videos), 'pages_changed': len(report), 'pages': report, 'removed_stale': stale}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--review', metavar='OUTDIR', help='build a local review copy that also includes pending media')
    a = ap.parse_args()
    if not os.environ.get('SBS_DIR'):
        sys.exit('Set SBS_DIR (and WILDLUX_DIR / TOA_DIR for a review build) to the folders holding the supplier originals.')
    if a.review:
        if os.path.exists(a.review):
            shutil.rmtree(a.review)
        shutil.copytree(SITE, a.review)
        build(a.review, {'approved', 'pending'}, True)
    else:
        build(SITE, {'approved'}, False)
