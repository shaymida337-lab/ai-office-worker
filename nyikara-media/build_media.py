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
}
HERO_PAGES = {'hero:home': 'index.html', 'hero:migration': 'great-migration.html', 'hero:calving': 'calving-season-8.html'}
LODGE_PAGES = {'lodge:four-seasons-serengeti': ('lodge-four-seasons-serengeti.html', 'Four Seasons Safari Lodge Serengeti'),
               'lodge:lemala-mpingo-ridge': ('lodge-lemala-mpingo-ridge.html', 'Lemala Mpingo Ridge')}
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
        tw = min(w, im.width)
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
    src_root = {'sbs': os.environ.get('SBS_DIR', ''), 'wildlux': os.environ.get('WILDLUX_DIR', '')}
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
        items.append(it)
    by_role = {}
    for it in items:
        by_role.setdefault(it['role'], []).append(it)
    gallery = sorted(by_role.get('gallery', []), key=lambda i: i.get('order', 99))
    video = (by_role.get('video:home') or [None])[0]
    if video:
        src = os.path.join(src_root[video['perm']], video['file'])
        for ext, args in (('mp4', ['-c:v', 'libx264', '-profile:v', 'high', '-crf', '31', '-preset', 'veryslow', '-movflags', '+faststart', '-pix_fmt', 'yuv420p']),
                          ('webm', ['-c:v', 'libvpx-vp9', '-crf', '44', '-b:v', '0', '-row-mt', '1'])):
            p = os.path.join(out_dir, f"{video['id']}.{ext}")
            if not os.path.exists(p):
                sh('ffmpeg', '-y', '-ss', '0', '-t', '12', '-i', src, '-an', '-vf', 'scale=960:-2,fps=25', *args, p)
        poster = os.path.join(out_dir, f"{video['id']}-poster.webp")
        if not os.path.exists(poster):
            sh('ffmpeg', '-y', '-ss', '1', '-i', src, '-frames:v', '1', '-vf', 'scale=1280:-2', poster)
    report = []
    for lang in LANGS:
        for fn in sorted(os.listdir(os.path.join(site, lang))):
            if not fn.endswith('.html'):
                continue
            p = os.path.join(site, lang, fn)
            t = orig = open(p, encoding='utf-8').read()
            used = False
            # 1. Heroes
            for role, page in HERO_PAGES.items():
                if fn == page and by_role.get(role):
                    it = by_role[role][0]
                    new = (f'<div class="scene photo">{picture(it, lang, "100vw", eager=True)}'
                           f'<span class="media-credit">{credit(it, lang, perms)}</span>{badge(it, lang)}</div>')
                    t, ok = put(t, 'hero', new, r'<div class="scene"><img src="\.\./assets/scenes/[a-z]+\.svg"[^>]*></div>')
                    used |= ok
            # 2. Home: video plate + balloon gallery section
            if fn == 'index.html' and video:
                cap = credit(video, lang, perms, 'video_credit')
                v = (f'<figure class="plate media-video"><video muted loop playsinline preload="none" data-inview '
                     f'poster="../assets/media/{video["id"]}-poster.webp" aria-label="{html.escape(video["alt_" + lang], quote=True)}">'
                     f'<source src="../assets/media/{video["id"]}.mp4" type="video/mp4">'
                     f'<source src="../assets/media/{video["id"]}.webm" type="video/webm"></video>'
                     f'<figcaption>{cap}</figcaption></figure>')
                t, ok = put(t, 'balloon-plate', v, r'<figure class="plate "><img src="\.\./assets/scenes/balloon\.svg"[^>]*><figcaption>[^<]*</figcaption></figure>')
                used |= ok
                if ok and gallery:
                    cells = ''.join(lb_link(g, lang, perms, 'balloon', picture(g, lang, '(max-width:700px) 50vw, 25vw') + badge(g, lang), 'lb tile') for g in gallery)
                    sec = (f'<section class="band paper2" aria-labelledby="balloon-gal"><div class="wrap">'
                           f'<div class="head-row"><h2 id="balloon-gal">{T["gallery_h"][lang]}</h2><p>{T["gallery_p"][lang]}</p></div>'
                           f'<div class="media-grid">{cells}</div></div></section>')
                    if '<!--m:balloon-gallery-->' in t:
                        t, _ = put(t, 'balloon-gallery', sec, r'$^')
                    else:
                        t = t.replace('<!--/m:balloon-plate-->', '<!--/m:balloon-plate-->', 1)
                        i = t.index('</section>', t.index('<!--/m:balloon-plate-->')) + len('</section>')
                        t = t[:i] + f'\n<!--m:balloon-gallery-->{sec}<!--/m:balloon-gallery-->' + t[i:]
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
                imgs = by_role.get(role)
                if not imgs:
                    continue
                if fn == page:
                    hero = imgs[-1] if role.endswith('mpingo-ridge') else imgs[0]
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
    n_img = sum(1 for i in items if i['type'] == 'image')
    print(json.dumps({'images': n_img, 'videos': int(bool(video)), 'pages_changed': len(report), 'pages': report}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--review', metavar='OUTDIR', help='build a local review copy that also includes pending media')
    a = ap.parse_args()
    if not os.environ.get('SBS_DIR') or not os.environ.get('WILDLUX_DIR'):
        sys.exit('Set SBS_DIR and WILDLUX_DIR to the folders holding the supplier originals.')
    if a.review:
        if os.path.exists(a.review):
            shutil.rmtree(a.review)
        shutil.copytree(SITE, a.review)
        build(a.review, {'approved', 'pending'}, True)
    else:
        build(SITE, {'approved'}, False)
