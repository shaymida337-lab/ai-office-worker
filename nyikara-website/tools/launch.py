#!/usr/bin/env python3
"""Turn the NYIKARA preview build into an indexable production build.

Run ONLY after: the domain is registered and points to the host, /api/lead is
live and tested end to end, and legal pages are approved. Writes to OUT_DIR;
the source tree stays in preview mode.

  python3 tools/launch.py OUT_DIR --whatsapp 9725XXXXXXXX [--domain https://www.nyikara.com]
"""
import argparse, os, re, shutil, sys

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--whatsapp", required=True, help="international digits only, e.g. 9725XXXXXXXX")
ap.add_argument("--domain", default="https://www.nyikara.com")
a = ap.parse_args()
if not re.fullmatch(r"972\d{8,9}", a.whatsapp):
    sys.exit("WhatsApp number must be Israeli international format, digits only (972...)")
src = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if os.path.exists(a.out):
    sys.exit("OUT_DIR exists; choose an empty path")
shutil.copytree(src, a.out, ignore=shutil.ignore_patterns("tools", "docs", ".git"))

NOINDEX_KEEP = {"catalog-print.html", "404.html"}
ROOT_GATE = os.path.join(a.out, "index.html")  # replaced by a 301 to /he/
for dirpath, _, files in os.walk(a.out):
    for f in files:
        if not f.endswith(".html"):
            continue
        p = os.path.join(dirpath, f)
        if p == ROOT_GATE:
            continue
        s = open(p, encoding="utf8").read()
        if f not in NOINDEX_KEEP:
            s = s.replace('<meta name="robots" content="noindex, nofollow">', '<meta name="robots" content="index, follow, max-image-preview:large">')
        s = s.replace(' data-preview="1"', "")
        s = re.sub(r'<div class="draft-banner" role="note">.*?</div>', "", s, count=1, flags=re.S)
        s = s.replace('href="contact.html#whatsapp" data-wa',
                      f'href="https://wa.me/{a.whatsapp}" target="_blank" rel="noopener" data-wa data-track="whatsapp"')
        if a.domain != "https://www.nyikara.com":
            s = s.replace("https://www.nyikara.com", a.domain)
        open(p, "w", encoding="utf8").write(s)

open(os.path.join(a.out, "robots.txt"), "w").write(
    f"User-agent: *\nAllow: /\n\nSitemap: {a.domain}/sitemap.xml\n")
vj = os.path.join(a.out, "vercel.json")
s = open(vj).read()
s = s.replace('{"key": "X-Robots-Tag", "value": "noindex, nofollow"}, ', "")
s = s.replace('{"headers":', '{"redirects": [{"source": "/", "destination": "/he/", "permanent": true}], "headers":', 1)
open(vj, "w").write(s)
for extra in ("sitemap.xml", "llms.txt"):
    p = os.path.join(a.out, extra); t = open(p, encoding="utf8").read()
    if a.domain != "https://www.nyikara.com":
        open(p, "w", encoding="utf8").write(t.replace("https://www.nyikara.com", a.domain))

bad = []
for dirpath, _, files in os.walk(a.out):
    for f in files:
        if f.endswith(".html") and f not in NOINDEX_KEEP and os.path.join(dirpath, f) != ROOT_GATE:
            t = open(os.path.join(dirpath, f), encoding="utf8").read()
            if "noindex" in t or "data-preview" in t or 'class="draft-banner"' in t or "contact.html#whatsapp" in t:
                bad.append(os.path.join(dirpath, f))
if "noindex" in open(vj).read():
    bad.append(vj)
if bad:
    sys.exit("launch build still has preview markers: " + ", ".join(bad[:5]))
print("production build ready in", a.out)
