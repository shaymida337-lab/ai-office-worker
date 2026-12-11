#!/usr/bin/env python3
"""AUT8 Social Publisher (P0) - stdlib only, SQLite, local UI.

Compliance by design:
  * Facebook has NO API for posting into Groups (Groups API removed 2024).
    Groups are therefore always 'manual' = human approval queue; the tool prepares
    the text, opens the link, and records what the human posted.
  * Auto-publish ('graph') only for channels you own/admin via official Graph API
    (e.g. your own Page) with a token supplied through an environment variable.
  * No browser automation, no scraping, no limit evasion.
"""
import argparse, csv, hashlib, html, io, json, mimetypes, os, re, secrets, sqlite3, sys, threading, time, urllib.parse, urllib.request, webbrowser
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB_PATH = os.environ.get("AUT8_SOCIAL_DB", os.path.join(os.path.dirname(os.path.abspath(__file__)), "social.db"))
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", "")  # empty = auto-detect first installed model
ENGINE_DIR = os.environ.get("AUT8_ENGINE_DIR", r"C:\Users\shaym\AUT8-SEO-ENGINE")
GRAPH_BASE = os.environ.get("FB_GRAPH_BASE", "https://graph.facebook.com/v19.0")
SIMILARITY_BLOCK = float(os.environ.get("AUT8_SIMILARITY", "0.7"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS brands(id INTEGER PRIMARY KEY, name TEXT UNIQUE, description TEXT, website TEXT, tone TEXT);
CREATE TABLE IF NOT EXISTS groups(
  id INTEGER PRIMARY KEY, brand_id INTEGER REFERENCES brands(id), name TEXT, url TEXT UNIQUE,
  language TEXT DEFAULT 'he', topic TEXT, rules TEXT DEFAULT '',
  mode TEXT DEFAULT 'manual',            -- manual | graph (own Page via official API)
  target_id TEXT, token_env TEXT,        -- graph only: page id + env var NAME holding token
  min_days_between INTEGER DEFAULT 7, active INTEGER DEFAULT 1, allow_links INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS posts(
  id INTEGER PRIMARY KEY, group_id INTEGER REFERENCES groups(id), content TEXT, content_hash TEXT,
  source TEXT, status TEXT,              -- pending | approved | published | failed | skipped
  created_at TEXT, published_at TEXT, external_id TEXT, error TEXT);
CREATE INDEX IF NOT EXISTS ix_posts_group ON posts(group_id, status);
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY, ts TEXT, event TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS media(id INTEGER PRIMARY KEY, brand_id INTEGER REFERENCES brands(id), kind TEXT, url TEXT, path TEXT, title TEXT, used INTEGER DEFAULT 0);
"""
# additive migrations (safe on existing DBs)
MIGRATIONS = [("brands", "slug", "TEXT"), ("brands", "daily_limit", "INTEGER DEFAULT 10"),
              ("groups", "country", "TEXT DEFAULT ''"), ("groups", "permission", "TEXT DEFAULT 'member'"),
              ("posts", "link", "TEXT DEFAULT ''"), ("posts", "media_id", "INTEGER"),
              ("posts", "leads", "INTEGER DEFAULT 0"), ("posts", "visits", "INTEGER DEFAULT 0")]
PERMISSIONS = ("member", "moderator", "admin", "page")

def now(): return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
def db():
    c = sqlite3.connect(DB_PATH, timeout=30); c.row_factory = sqlite3.Row; c.executescript(SCHEMA)
    for t, col, typ in MIGRATIONS:
        if col not in [r["name"] for r in c.execute(f"PRAGMA table_info({t})")]: c.execute(f"ALTER TABLE {t} ADD COLUMN {col} {typ}")
    c.commit(); return c
def log(c, ev, detail=""): c.execute("INSERT INTO log(ts,event,detail) VALUES(?,?,?)", (now(), ev, detail)); c.commit()

# ---------- repository ----------
def slugify(t):
    t = re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-"); return t or "brand"
def add_brand(c, name, description, website="", tone="", slug=None):
    """Create only if missing: never overwrites settings edited in the dashboard."""
    c.execute("INSERT OR IGNORE INTO brands(name,description,website,tone,slug) VALUES(?,?,?,?,?)", (name, description, website, tone, slug or slugify(name)))
    c.execute("UPDATE brands SET slug=? WHERE name=? AND slug IS NULL", (slug or slugify(name), name)); c.commit()

def import_groups(c, src):
    """src: file path or CSV text. Unlimited rows. Returns (imported, errors). Unknown brand rows are reported, not guessed."""
    if not os.path.exists(src): text = src
    else:
        raw = open(src, "rb").read()
        try: text = raw.decode("utf-8-sig")
        except UnicodeDecodeError: text = raw.decode("cp1255")  # Hebrew Excel
    n, errs = 0, []
    for i, r in enumerate(csv.DictReader(io.StringIO(text)), 2):
        r = {(k or "").strip().lower(): (v or "").strip() for k, v in r.items()}
        b = c.execute("SELECT id FROM brands WHERE name=? OR slug=?", (r.get("brand", ""), r.get("brand", ""))).fetchone()
        if not b or not r.get("url"): errs.append(f"row {i}: unknown brand {r.get('brand')!r} or missing url"); continue
        perm = r.get("permission") or ("page" if r.get("mode") == "graph" else "member")
        if perm not in PERMISSIONS: errs.append(f"row {i}: permission {perm!r} -> member"); perm = "member"
        c.execute("""INSERT INTO groups(brand_id,name,url,language,country,permission,topic,rules,mode,target_id,token_env,min_days_between,allow_links)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET brand_id=excluded.brand_id,name=excluded.name,language=excluded.language,
          country=excluded.country,permission=excluded.permission,topic=excluded.topic,rules=excluded.rules,mode=excluded.mode,
          target_id=excluded.target_id,token_env=excluded.token_env,min_days_between=excluded.min_days_between,allow_links=excluded.allow_links""",
          (b["id"], r.get("name") or r["url"], r["url"], r.get("language") or "he", r.get("country", ""), perm, r.get("topic", ""),
           r.get("rules", ""), r.get("mode") or "manual", r.get("target_id") or None, r.get("token_env") or None,
           int(r.get("min_days_between") or 7), int(r.get("allow_links") or 1))); n += 1
    c.commit(); return n, errs

def add_media(c, brand_id, kind, url="", path="", title=""):
    if kind not in ("image", "video") or not (url or path): raise ValueError("kind image|video and url or path required")
    if path and not os.path.isfile(path): raise ValueError(f"file not found: {path}")
    c.execute("INSERT INTO media(brand_id,kind,url,path,title) VALUES(?,?,?,?,?)", (brand_id, kind, url or None, path or None, title)); c.commit()

def pick_media(c, brand_id):
    return c.execute("SELECT * FROM media WHERE brand_id=? ORDER BY used, id LIMIT 1", (brand_id,)).fetchone()

def utm_link(b, g, pid):
    if not b["website"] or not g["allow_links"]: return ""
    q = urllib.parse.urlencode({"utm_source": "facebook", "utm_medium": "page" if g["mode"] == "graph" else "group",
                                "utm_campaign": b["slug"] or slugify(b["name"]), "utm_content": f"p{pid}"})
    return b["website"] + ("&" if "?" in b["website"] else "?") + q

def full_text(p): return p["content"] + (("\n\n" + p["link"]) if p["link"] else "")

# ---------- dedupe ----------
def norm(t): return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", "", t.lower())).strip()
def chash(t): return hashlib.sha256(norm(t).encode()).hexdigest()
def jaccard(a, b):
    A, B = set(norm(a).split()), set(norm(b).split())
    return len(A & B) / len(A | B) if A | B else 0.0

def duplicate_reason(c, gid, text):
    """Exact or near duplicate of anything previously queued/published for this group."""
    h = chash(text)
    if c.execute("SELECT 1 FROM posts WHERE group_id=? AND content_hash=? AND status!='skipped'", (gid, h)).fetchone():
        return "exact duplicate"
    for r in c.execute("SELECT content FROM posts WHERE group_id=? AND status IN('pending','approved','published') ORDER BY id DESC LIMIT 30", (gid,)):
        s = jaccard(text, r["content"])
        if s >= SIMILARITY_BLOCK: return f"near duplicate (similarity {s:.2f})"
    return None

def cadence_reason(c, g):
    if c.execute("SELECT 1 FROM posts WHERE group_id=? AND status IN('pending','approved')", (g["id"],)).fetchone():
        return "already has an open post"
    r = c.execute("SELECT MAX(published_at) m FROM posts WHERE group_id=? AND status='published'", (g["id"],)).fetchone()
    if r["m"]:
        last = datetime.strptime(r["m"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - last < timedelta(days=g["min_days_between"]):
            return f"posted within last {g['min_days_between']} days"
    return None

# ---------- content generation (Ollama, local, free) ----------
def build_prompt(b, g, variation):
    lang = {"he": "Hebrew", "en": "English", "ru": "Russian", "ar": "Arabic"}.get(g["language"], g["language"])
    where = f" Audience country: {g['country']}." if g["country"] else ""
    return (f"Write ONE short Facebook group post in {lang} for the business '{b['name']}'.\n"
            f"Business: {b['description']}\nTone: {b['tone'] or 'friendly, honest, not salesy'}\n"
            f"Group: '{g['name']}', topic: {g['topic']}.{where}\nGroup rules to respect: {g['rules'] or 'none stated'}.\n"
            f"Do NOT include any URL (a link is added separately). Angle #{variation}: give real value first; no spam, no ALL CAPS, "
            f"no fake claims, no invented prices, max 90 words. Output only the post text.")

def ollama_model():
    global OLLAMA_MODEL
    if not OLLAMA_MODEL:
        with urllib.request.urlopen(OLLAMA_URL + "/api/tags", timeout=10) as r:
            ms = json.loads(r.read()).get("models", [])
        if not ms: raise RuntimeError("no Ollama models installed (ollama pull <model>)")
        OLLAMA_MODEL = ms[0]["name"]
    return OLLAMA_MODEL

def ollama_generate(prompt, timeout=300):
    ollama_model()
    req = urllib.request.Request(OLLAMA_URL + "/api/generate", method="POST", headers={"Content-Type": "application/json"},
                                 data=json.dumps({"model": OLLAMA_MODEL, "prompt": prompt, "stream": False}).encode())
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())["response"].strip()

def created_today(c, brand_id):
    return c.execute("SELECT COUNT(*) FROM posts p JOIN groups g ON g.id=p.group_id WHERE g.brand_id=? AND substr(p.created_at,1,10)=?",
                     (brand_id, now()[:10])).fetchone()[0]

def generate_for_group(c, g, tries=4):
    b = c.execute("SELECT * FROM brands WHERE id=?", (g["brand_id"],)).fetchone()
    why = cadence_reason(c, g)
    if why: return ("skip", why)
    if created_today(c, b["id"]) >= (b["daily_limit"] or 10): return ("skip", f"daily limit {b['daily_limit']} reached for {b['name']}")
    last = ""
    for v in range(1, tries + 1):
        try: text = ollama_generate(build_prompt(b, g, v))
        except Exception as e: return ("error", f"ollama unavailable: {e}")  # no silent fake content
        if not text: continue
        dup = duplicate_reason(c, g["id"], text)
        if dup: last = dup; continue
        m = pick_media(c, b["id"])
        cur = c.execute("INSERT INTO posts(group_id,content,content_hash,source,status,created_at,media_id) VALUES(?,?,?,?,?,?,?)",
                  (g["id"], text, chash(text), "ollama:" + OLLAMA_MODEL, "pending", now(), m["id"] if m else None))
        pid = cur.lastrowid
        c.execute("UPDATE posts SET link=? WHERE id=?", (utm_link(b, g, pid), pid))
        if m: c.execute("UPDATE media SET used=used+1 WHERE id=?", (m["id"],))
        c.commit()
        return ("created", text)
    return ("skip", f"only duplicates produced ({last})")

# ---------- publishing ----------
def _multipart(fields, fname, data):
    bd = "----aut8" + secrets.token_hex(8); out = b""
    for k, v in fields.items(): out += f'--{bd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    out += f'--{bd}\r\nContent-Disposition: form-data; name="source"; filename="{fname}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode() + data + f"\r\n--{bd}--\r\n".encode()
    return out, f"multipart/form-data; boundary={bd}"

def graph_publish(g, p, media=None):
    """Official Graph API publish to a Page we administer. Photo/video by URL, local photo by upload, else text(+link)."""
    token = os.environ.get(g["token_env"] or "")
    if not token: raise RuntimeError(f"env var {g['token_env']!r} not set")
    text, tid = full_text(p), g["target_id"]
    def post(path, fields):
        data = urllib.parse.urlencode({**fields, "access_token": token}).encode()
        with urllib.request.urlopen(urllib.request.Request(f"{GRAPH_BASE}/{tid}/{path}", data=data, method="POST"), timeout=60) as r:
            return json.loads(r.read())["id"]
    if media and media["kind"] == "image" and media["url"]: return post("photos", {"url": media["url"], "caption": text})
    if media and media["kind"] == "video" and media["url"]: return post("videos", {"file_url": media["url"], "description": text})
    if media and media["kind"] == "image" and media["path"]:
        body, ct = _multipart({"caption": text, "access_token": token}, os.path.basename(media["path"]), open(media["path"], "rb").read())
        req = urllib.request.Request(f"{GRAPH_BASE}/{tid}/photos", data=body, method="POST", headers={"Content-Type": ct})
        with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read())["id"]
    if media and media["kind"] == "video": raise RuntimeError("local video upload to Pages not supported: use a public video URL")
    return post("feed", {"message": text})

def publish_post(c, pid):
    p = c.execute("SELECT * FROM posts WHERE id=?", (pid,)).fetchone()
    g = c.execute("SELECT * FROM groups WHERE id=?", (p["group_id"],)).fetchone()
    if g["mode"] != "graph": raise RuntimeError("group is manual: post by hand then mark posted")
    if duplicate_reason_published(c, p): return
    try:
        m = c.execute("SELECT * FROM media WHERE id=?", (p["media_id"],)).fetchone() if p["media_id"] else None
        ext = graph_publish(g, p, m)
        c.execute("UPDATE posts SET status='published',published_at=?,external_id=? WHERE id=?", (now(), ext, pid))
        log(c, "published", f"post {pid} -> {ext}")
    except Exception as e:
        c.execute("UPDATE posts SET status='failed',error=? WHERE id=?", (str(e)[:500], pid)); log(c, "publish_failed", f"post {pid}: {e}")
    c.commit()

def duplicate_reason_published(c, p):
    return c.execute("SELECT 1 FROM posts WHERE group_id=? AND content_hash=? AND status='published' AND id!=?",
                     (p["group_id"], p["content_hash"], p["id"])).fetchone()

def mark_posted(c, pid, by_hand=True):
    c.execute("UPDATE posts SET status='published',published_at=?,external_id=? WHERE id=?", (now(), "manual" if by_hand else None, pid)); log(c, "marked_posted", str(pid)); c.commit()
def skip_post(c, pid):
    c.execute("UPDATE posts SET status='skipped' WHERE id=?", (pid,)); log(c, "skipped", str(pid)); c.commit()

def run_tick(c, brand_id=None):
    """Task Scheduler entry point: generate for due groups, auto-publish graph groups, leave manual ones queued."""
    out = []
    q, args = "SELECT * FROM groups WHERE active=1", ()
    if brand_id: q, args = q + " AND brand_id=?", (brand_id,)
    for g in c.execute(q + " ORDER BY id", args).fetchall():
        st, info = generate_for_group(c, g)
        out.append((g["name"], st, info if st != "created" else info[:60]))
        if st == "created" and g["mode"] == "graph":
            publish_post(c, c.execute("SELECT MAX(id) i FROM posts WHERE group_id=?", (g["id"],)).fetchone()["i"])
    log(c, "tick", json.dumps(out, ensure_ascii=False)); return out

# ---------- local UI: one screen, 127.0.0.1 only ----------
TOKEN = secrets.token_hex(16)   # per-run CSRF token: other websites cannot drive the local dashboard
E = html.escape
CSS = """body{font-family:Segoe UI,Arial,sans-serif;max-width:1000px;margin:16px auto;padding:0 12px;background:#f6f7f9}
.tabs a{display:inline-block;padding:8px 18px;border:1px solid #888;border-radius:6px 6px 0 0;text-decoration:none;color:#000;background:#e5e7eb;margin-left:4px}
.tabs a.on{background:#1a73e8;color:#fff}.card{background:#fff;border:1px solid #bbb;border-radius:8px;padding:12px;margin:10px 0}
.big{border:2px solid #1a73e8}textarea,input,select{font:inherit;padding:4px}textarea{width:100%;box-sizing:border-box}
button{font:inherit;padding:8px 14px;margin:3px;cursor:pointer}.go{background:#188038;color:#fff;border:0;border-radius:6px;font-size:1.1em}
.badge{display:inline-block;padding:1px 8px;border-radius:10px;background:#e0e7ff;font-size:.85em}.warn{color:#b3261e}
table{border-collapse:collapse;width:100%;background:#fff}td,th{border:1px solid #ccc;padding:4px;font-size:.9em}details{margin:8px 0}summary{cursor:pointer;font-weight:bold}"""
JS = """function cp(i){const t=document.getElementById('t'+i).value;navigator.clipboard.writeText(t);}
function cpopen(i,u){cp(i);window.open(u,'_blank','noopener');document.getElementById('hint'+i).style.display='block';}
async function cpimg(url){try{const r=await fetch(url);const b=await r.blob();await navigator.clipboard.write([new ClipboardItem({[b.type]:b})]);alert('התמונה הועתקה - הדבק עם Ctrl+V');}catch(e){alert('העתקת תמונה נכשלה (רק PNG). השתמש בקישור ההורדה.');}}
function readFile(inp,id){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>document.getElementById(id).value=r.result;r.readAsText(f,'utf-8');}"""

def form(action, body, brand, extra=""):
    return (f"<form method=post action='/{action}' style='display:inline' {extra}><input type=hidden name=_t value={TOKEN}>"
            f"<input type=hidden name=brand value={brand}>{body}</form>")

def media_html(c, mid):
    if not mid: return ""
    m = c.execute("SELECT * FROM media WHERE id=?", (mid,)).fetchone()
    if not m: return ""
    src = m["url"] or f"/media/{m['id']}"
    tag = (f"<img src='{E(src)}' style='max-width:320px;max-height:240px'>" if m["kind"] == "image"
           else f"<video src='{E(src)}' controls style='max-width:320px;max-height:240px'></video>")
    extra = f" <button type=button onclick=\"cpimg('{E(src)}')\">העתק תמונה</button>" if m["kind"] == "image" else ""
    return f"<div>{tag}<br><a href='{E(src)}' download>הורד {('תמונה' if m['kind']=='image' else 'סרטון')}</a>{extra} {E(m['title'] or '')}</div>"

def render_page(c, brand_id, msg=""):
    brands = c.execute("SELECT * FROM brands ORDER BY id").fetchall()
    if not brands: return "<meta charset=utf-8><body dir=rtl>אין מותגים. הרץ Setup.bat"
    b = next((x for x in brands if x["id"] == brand_id), brands[0]); bid = b["id"]
    tabs = "".join(f"<a class='{'on' if x['id']==bid else ''}' href='/?brand={x['id']}'>{E(x['name'])}</a>" for x in brands)
    pend = c.execute("SELECT p.*,g.name gname,g.url,g.language,g.country,g.permission,g.rules,g.topic FROM posts p JOIN groups g ON g.id=p.group_id "
                     "WHERE g.brand_id=? AND p.status='pending' AND g.mode='manual' ORDER BY p.id", (bid,)).fetchall()
    h = f"<!doctype html><meta charset=utf-8><title>AUT8 Social</title><style>{CSS}</style><body dir=rtl><script>{JS}</script>"
    h += f"<h2>AUT8 Social Publisher</h2><div class=tabs>{tabs}</div>"
    if msg: h += f"<div class=card>{E(msg)}</div>"
    # --- queue
    h += f"<div class=card><b>תור אישור: {len(pend)} ממתינים</b> " + form("generate", "<button>⚙ הכן תוכן עכשיו (Ollama)</button>", bid) + "</div>"
    if pend:
        p = pend[0]
        sched = " <span class=badge>אפשר לתזמן בפייסבוק עצמה (אדמין/מודרייטור)</span>" if p["permission"] in ("admin", "moderator") else ""
        h += (f"<div class='card big'><h3>{E(p['gname'])} <span class=badge>{E(p['language'])}</span> <span class=badge>{E(p['country'] or '-')}</span> "
              f"<span class=badge>{E(p['permission'])}</span>{sched}</h3>"
              f"<div class=warn>{('כללי קבוצה: ' + E(p['rules'])) if p['rules'] else ''}</div>"
              + form("edit", f"<input type=hidden name=id value={p['id']}><textarea id=t{p['id']} name=content rows=8>{E(full_text(p))}</textarea>"
                     "<button>💾 שמור עריכה</button>", bid)
              + media_html(c, p["media_id"]) +
              f"<p><button class=go onclick=\"cpopen({p['id']},'{E(p['url'])}')\">📋 העתק ופתח את הקבוצה</button> "
              + form("posted", f"<input type=hidden name=id value={p['id']}><button class=go>✔ פורסם – הבא</button>", bid)
              + form("skip", f"<input type=hidden name=id value={p['id']}><button>דלג</button>", bid) + "</p>"
              f"<div id=hint{p['id']} style='display:none'>הטקסט הועתק. בפייסבוק: הדבק (Ctrl+V), צרף מדיה אם יש, לחץ פרסם, וחזור ללחוץ \"פורסם\".</div></div>")
        if len(pend) > 1:
            h += "<details><summary>הבאים בתור</summary>" + "".join(f"<div>{E(x['gname'])} – {E(x['content'][:60])}</div>" for x in pend[1:]) + "</details>"
    # --- pages auto
    fails = c.execute("SELECT p.id,g.name,p.error FROM posts p JOIN groups g ON g.id=p.group_id WHERE g.brand_id=? AND g.mode='graph' AND p.status='failed'", (bid,)).fetchall()
    for f in fails:
        h += f"<div class='card warn'>פרסום אוטומטי נכשל בדף {E(f['name'])}: {E(f['error'])} " + form("retry", f"<input type=hidden name=id value={f['id']}><button>נסה שוב</button>", bid) + "</div>"
    # --- brand settings
    h += ("<details><summary>הגדרות מותג</summary><div class=card>" + form("brand",
          f"<p>תיאור עסק: <input name=description value='{E(b['description'] or '')}' size=70></p><p>אתר (ל-UTM): <input name=website value='{E(b['website'] or '')}' size=40> "
          f"טון: <input name=tone value='{E(b['tone'] or '')}'> מקסימום פוסטים ביום: <input name=daily_limit type=number value={b['daily_limit'] or 10} style='width:60px'></p><button>שמור</button>", bid) + "</div></details>")
    # --- groups
    gs = c.execute("SELECT g.*,(SELECT COUNT(*) FROM posts p WHERE p.group_id=g.id AND p.status='published') n FROM groups g WHERE brand_id=? ORDER BY id", (bid,)).fetchall()
    h += f"<details><summary>קבוצות ודפים ({len(gs)})</summary><div class=card><table><tr><th>שם<th>שפה<th>מדינה<th>הרשאה<th>מצב<th>פורסמו<th>ימים<th>פעיל"
    for g in gs:
        h += (f"<tr><td><a href='{E(g['url'])}' target=_blank rel=noopener>{E(g['name'])}</a><td>{E(g['language'])}<td>{E(g['country'] or '')}<td>{E(g['permission'])}<td>{g['mode']}<td>{g['n']}<td>{g['min_days_between']}<td>"
              + form("toggle", f"<input type=hidden name=id value={g['id']}><button>{'✔' if g['active'] else '✖'}</button>", bid))
    h += "</table>" + form("group_add",
         "<p><b>הוספה ידנית:</b> שם <input name=name> קישור <input name=url size=40> שפה <input name=language value=he size=3> מדינה <input name=country size=4> "
         "הרשאה <select name=permission><option>member<option>moderator<option>admin</select> נושא <input name=topic></p><p>כללי פרסום: <input name=rules size=70></p><button>הוסף קבוצה</button>", bid)
    h += "<hr>" + form("import_csv", "<p><b>ייבוא CSV</b> (עמודות: brand,name,url,language,country,permission,topic,rules,mode,target_id,token_env,min_days_between,allow_links)</p>"
         "<input type=file accept='.csv,text/csv' onchange=\"readFile(this,'csvbox')\"><br><textarea id=csvbox name=csv rows=4 placeholder='או הדבק כאן'></textarea><button>ייבא</button>", bid) + "</div></details>"
    # --- media
    ms = c.execute("SELECT * FROM media WHERE brand_id=? ORDER BY id DESC", (bid,)).fetchall()
    h += f"<details><summary>תמונות וסרטונים ({len(ms)})</summary><div class=card>" + "".join(f"<div>{m['kind']} · {E(m['title'] or '')} · {E(m['url'] or m['path'])} · שימושים {m['used']}</div>" for m in ms)
    h += form("media_add", "<p><select name=kind><option value=image>תמונה<option value=video>סרטון</select> כותרת <input name=title> קישור URL <input name=url size=30> או נתיב קובץ מקומי <input name=path size=30></p><button>הוסף</button>", bid) + "</div></details>"
    # --- history + measurement
    hist = c.execute("SELECT p.*,g.name gname FROM posts p JOIN groups g ON g.id=p.group_id WHERE g.brand_id=? ORDER BY p.id DESC LIMIT 40", (bid,)).fetchall()
    tot = c.execute("SELECT COUNT(*) n,COALESCE(SUM(visits),0) v,COALESCE(SUM(leads),0) l FROM posts p JOIN groups g ON g.id=p.group_id WHERE g.brand_id=? AND p.status='published'", (bid,)).fetchone()
    h += f"<div class=card><b>היסטוריה ומדידה</b> – פורסמו {tot['n']} · כניסות {tot['v']} · לידים {tot['l']}<table><tr><th>תאריך<th>קבוצה<th>סטטוס<th>טקסט<th>UTM<th>כניסות<th>לידים"
    for p in hist:
        lead = form("lead", f"<input type=hidden name=id value={p['id']}><button>+ליד</button>", bid) if p["status"] == "published" else ""
        h += (f"<tr><td>{E((p['published_at'] or p['created_at'])[:10])}<td>{E(p['gname'])}<td>{p['status']}<td>{E(p['content'][:45])}<td>p{p['id']}<td>{p['visits']}<td>{p['leads']} {lead}")
    h += "</table>" + form("visits", "<details><summary>ייבוא כניסות מ-Google Analytics (CSV: utm_content,sessions)</summary><input type=file accept='.csv' onchange=\"readFile(this,'vbox')\"><textarea id=vbox name=csv rows=3></textarea><button>ייבא</button></details>", bid) + "</div>"
    return h

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _ok_host(self):
        return self.headers.get("Host", "").split(":")[0] in ("127.0.0.1", "localhost")   # blocks DNS-rebinding
    def _send(self, body, code=200, ctype="text/html; charset=utf-8"):
        self.send_response(code); self.send_header("Content-Type", ctype); self.end_headers()
        self.wfile.write(body if isinstance(body, bytes) else body.encode())
    def do_GET(self):
        if not self._ok_host(): return self._send("bad host", 403)
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query); c = db()
        if u.path.startswith("/media/"):
            m = c.execute("SELECT * FROM media WHERE id=?", (u.path.split("/")[-1],)).fetchone()   # only registered files
            if not m or not m["path"] or not os.path.isfile(m["path"]): return self._send("not found", 404)
            return self._send(open(m["path"], "rb").read(), 200, mimetypes.guess_type(m["path"])[0] or "application/octet-stream")
        self._send(render_page(c, int(q.get("brand", [0])[0] or 0), q.get("msg", [""])[0]))
    def do_POST(self):
        if not self._ok_host(): return self._send("bad host", 403)
        n = int(self.headers.get("Content-Length", 0)); f = {k: v[0] for k, v in urllib.parse.parse_qs(self.rfile.read(n).decode(), keep_blank_values=True).items()}
        if f.get("_t") != TOKEN: return self._send("bad token", 403)
        c = db(); bid = int(f.get("brand") or 0); msg = ""; act = self.path.strip("/")
        try:
            if act == "posted": mark_posted(c, int(f["id"]))
            elif act == "skip": skip_post(c, int(f["id"]))
            elif act == "edit":
                p = c.execute("SELECT * FROM posts WHERE id=?", (int(f["id"]),)).fetchone()
                body = f["content"].replace(p["link"], "").strip() if p["link"] else f["content"].strip()
                c.execute("UPDATE posts SET content=?,content_hash=? WHERE id=?", (body, chash(body), p["id"])); c.commit(); msg = "נשמר"
            elif act == "generate":
                r = run_tick(c, bid); msg = "; ".join(f"{a}: {b} {i[:50]}" for a, b, i in r if b != "skip") or "אין קבוצות שמגיע להן פוסט כרגע"
            elif act == "retry": c.execute("UPDATE posts SET status='pending' WHERE id=?", (int(f["id"]),)); c.commit(); publish_post(c, int(f["id"]))
            elif act == "brand":
                c.execute("UPDATE brands SET description=?,website=?,tone=?,daily_limit=? WHERE id=?", (f["description"], f["website"].strip(), f["tone"], int(f["daily_limit"] or 10), bid)); c.commit(); msg = "נשמר"
            elif act == "toggle": c.execute("UPDATE groups SET active=1-active WHERE id=?", (int(f["id"]),)); c.commit()
            elif act == "group_add":
                if not f["url"].strip(): raise ValueError("חסר קישור")
                c.execute("INSERT OR IGNORE INTO groups(brand_id,name,url,language,country,permission,topic,rules) VALUES(?,?,?,?,?,?,?,?)",
                          (bid, f["name"] or f["url"], f["url"].strip(), f["language"] or "he", f["country"], f["permission"], f["topic"], f["rules"])); c.commit(); msg = "נוספה"
            elif act == "import_csv":
                k, errs = import_groups(c, f["csv"]); msg = f"יובאו {k}" + (" · שגיאות: " + " | ".join(errs[:5]) if errs else "")
            elif act == "media_add": add_media(c, bid, f["kind"], f["url"].strip(), f["path"].strip().strip('"'), f["title"]); msg = "נוסף"
            elif act == "lead": c.execute("UPDATE posts SET leads=leads+1 WHERE id=?", (int(f["id"]),)); c.commit()
            elif act == "visits":
                k = 0
                for r in csv.DictReader(io.StringIO(f["csv"])):
                    m = re.fullmatch(r"p(\d+)", (r.get("utm_content") or "").strip())
                    if m: c.execute("UPDATE posts SET visits=? WHERE id=?", (int(float(r.get("sessions") or 0)), int(m.group(1)))); k += 1
                c.commit(); msg = f"עודכנו {k} פוסטים"
            else: return self._send("unknown", 404)
        except Exception as e: msg = f"שגיאה: {e}"
        self.send_response(303); self.send_header("Location", f"/?brand={bid}&msg={urllib.parse.quote(msg)}"); self.end_headers()

def serve(port=8765, open_browser=False):
    srv = ThreadingHTTPServer(("127.0.0.1", port), H); url = f"http://127.0.0.1:{port}"
    print("Dashboard:", url, "(Ctrl+C to stop)")
    if open_browser: threading.Timer(1, lambda: webbrowser.open(url)).start()
    srv.serve_forever()

# ---------- real-world assist + feasibility (runs on the user's own PC / browser / account) ----------
def to_clipboard(text):
    if sys.platform == "win32":
        import subprocess, tempfile
        fd, p = tempfile.mkstemp(suffix=".txt"); os.write(fd, text.encode("utf-8")); os.close(fd)
        subprocess.run(["powershell", "-NoProfile", "-Command", f"Get-Content -Raw -Encoding UTF8 '{p}' | Set-Clipboard"], check=True)
        os.remove(p); return True
    try:
        import tkinter; r = tkinter.Tk(); r.withdraw(); r.clipboard_clear(); r.clipboard_append(text); r.update(); return True
    except Exception: return False

def assist(c, limit=None, ask=input):
    """For each pending manual post: put text on clipboard, open the group in the user's own logged-in browser.
    The HUMAN presses Post (Facebook offers no authorized automated route for groups). Result is recorded."""
    rows = c.execute("SELECT p.id,p.content,p.link,g.name,g.url FROM posts p JOIN groups g ON g.id=p.group_id WHERE p.status='pending' AND g.mode='manual' ORDER BY p.id").fetchall()
    for r in rows[:limit]:
        txt = r["content"] + (("\n\n" + r["link"]) if r["link"] else "")
        print(f"\n=== {r['name']} ===\n{txt}\n")
        ok = to_clipboard(txt); print("text copied to clipboard - paste with Ctrl+V" if ok else "clipboard unavailable: copy text above manually")
        webbrowser.open(r["url"])
        a = ask("After you pressed Post in the browser:  [y]=posted  [n]=skip  [q]=quit > ").strip().lower()
        if a == "y": mark_posted(c, r["id"])
        elif a == "n": skip_post(c, r["id"])
        elif a == "q": break

def probe(c):
    """Feasibility report: what actually exists on THIS machine. Nothing is posted."""
    res = {}
    res["engine_dir_exists"] = os.path.isdir(ENGINE_DIR)
    if res["engine_dir_exists"]: res["engine_dir_top"] = sorted(os.listdir(ENGINE_DIR))[:40]
    try: res["ollama_model"] = ollama_model()
    except Exception as e: res["ollama_error"] = str(e)
    res["platform"] = sys.platform
    res["graph_groups_with_token"] = [g["name"] for g in c.execute("SELECT * FROM groups WHERE mode='graph'") if os.environ.get(g["token_env"] or "")]
    res["groups_total"] = c.execute("SELECT COUNT(*) FROM groups").fetchone()[0]
    res["note"] = "Facebook Groups have no posting API: groups = assisted manual posting. Auto only via Graph API for Pages you administer."
    print(json.dumps(res, ensure_ascii=False, indent=2)); return res

# ---------- CLI ----------
def main(argv=None):
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("init"); i = sp.add_parser("import"); i.add_argument("csv")
    sp.add_parser("run"); s = sp.add_parser("serve"); s.add_argument("--port", type=int, default=8765); s.add_argument("--open", action="store_true")
    sp.add_parser("report"); sp.add_parser("probe"); sp.add_parser("assist")
    a = ap.parse_args(argv); c = db()
    if a.cmd == "init":
        add_brand(c, "NYIKARA", "NYIKARA brand - see website for details", "", "warm, professional", "nyikara")
        add_brand(c, "ברכה והצלחה שיפוצים", "חברת שיפוצים: שיפוצי דירות, אינסטלציה, צבע וגמר", "", "חם, מקצועי, לא מכירתי", "bracha-vehatzlacha")
        print("brands initialised (edit descriptions/websites in the DB or re-run add_brand)")
    elif a.cmd == "import":
        n, errs = import_groups(c, a.csv); print("groups imported:", n); [print("  !", e) for e in errs]
    elif a.cmd == "run":
        for row in run_tick(c): print(*row, sep=" | ")
    elif a.cmd == "serve": serve(a.port, a.open)
    elif a.cmd == "probe": probe(c)
    elif a.cmd == "assist": assist(c)
    elif a.cmd == "report":
        for r in c.execute("SELECT g.name,p.status,COUNT(*) n FROM posts p JOIN groups g ON g.id=p.group_id GROUP BY 1,2"): print(tuple(r))
if __name__ == "__main__": main()
