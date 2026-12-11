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
import argparse, csv, hashlib, html, json, os, re, sqlite3, sys, time, urllib.parse, urllib.request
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
  mode TEXT DEFAULT 'manual',            -- manual | graph
  target_id TEXT, token_env TEXT,        -- graph only: page id + env var NAME holding token
  min_days_between INTEGER DEFAULT 7, active INTEGER DEFAULT 1, allow_links INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS posts(
  id INTEGER PRIMARY KEY, group_id INTEGER REFERENCES groups(id), content TEXT, content_hash TEXT,
  source TEXT, status TEXT,              -- pending | approved | published | failed | skipped
  created_at TEXT, published_at TEXT, external_id TEXT, error TEXT);
CREATE INDEX IF NOT EXISTS ix_posts_group ON posts(group_id, status);
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY, ts TEXT, event TEXT, detail TEXT);
"""

def now(): return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
def db():
    c = sqlite3.connect(DB_PATH); c.row_factory = sqlite3.Row; c.executescript(SCHEMA); return c
def log(c, ev, detail=""): c.execute("INSERT INTO log(ts,event,detail) VALUES(?,?,?)", (now(), ev, detail)); c.commit()

# ---------- repository ----------
def add_brand(c, name, description, website="", tone=""):
    c.execute("INSERT OR REPLACE INTO brands(id,name,description,website,tone) VALUES((SELECT id FROM brands WHERE name=?),?,?,?,?)",
              (name, name, description, website, tone)); c.commit()

def import_groups(c, path):
    n = 0
    with open(path, newline="", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            b = c.execute("SELECT id FROM brands WHERE name=?", (r["brand"],)).fetchone()
            if not b: raise SystemExit(f"unknown brand {r['brand']!r} (run init first)")
            c.execute("""INSERT INTO groups(brand_id,name,url,language,topic,rules,mode,target_id,token_env,min_days_between,allow_links)
              VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET name=excluded.name,language=excluded.language,
              topic=excluded.topic,rules=excluded.rules,mode=excluded.mode,target_id=excluded.target_id,token_env=excluded.token_env,
              min_days_between=excluded.min_days_between,allow_links=excluded.allow_links""",
              (b["id"], r["name"], r["url"], r.get("language") or "he", r.get("topic", ""), r.get("rules", ""),
               r.get("mode") or "manual", r.get("target_id") or None, r.get("token_env") or None,
               int(r.get("min_days_between") or 7), int(r.get("allow_links") or 1))); n += 1
    c.commit(); return n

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
    link = f"Include this link once: {b['website']}" if (g["allow_links"] and b["website"]) else "Do NOT include any link."
    return (f"Write ONE short Facebook group post in {lang} for the business '{b['name']}'.\n"
            f"Business: {b['description']}\nTone: {b['tone'] or 'friendly, honest, not salesy'}\n"
            f"Group: '{g['name']}', topic: {g['topic']}.\nGroup rules to respect: {g['rules'] or 'none stated'}.\n"
            f"{link}\nAngle #{variation}: give real value first; no spam, no ALL CAPS, no fake claims, max 90 words. "
            f"Output only the post text.")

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

def generate_for_group(c, g, tries=4):
    b = c.execute("SELECT * FROM brands WHERE id=?", (g["brand_id"],)).fetchone()
    why = cadence_reason(c, g)
    if why: return ("skip", why)
    last = ""
    for v in range(1, tries + 1):
        try: text = ollama_generate(build_prompt(b, g, v))
        except Exception as e: return ("error", f"ollama unavailable: {e}")  # no silent fake content
        if not text: continue
        dup = duplicate_reason(c, g["id"], text)
        if dup: last = dup; continue
        c.execute("INSERT INTO posts(group_id,content,content_hash,source,status,created_at) VALUES(?,?,?,?,?,?)",
                  (g["id"], text, chash(text), "ollama:" + OLLAMA_MODEL, "pending", now())); c.commit()
        return ("created", text)
    return ("skip", f"only duplicates produced ({last})")

# ---------- publishing ----------
def graph_publish(g, text):
    token = os.environ.get(g["token_env"] or "")
    if not token: raise RuntimeError(f"env var {g['token_env']!r} not set")
    data = urllib.parse.urlencode({"message": text, "access_token": token}).encode()
    with urllib.request.urlopen(urllib.request.Request(f"{GRAPH_BASE}/{g['target_id']}/feed", data=data, method="POST"), timeout=30) as r:
        return json.loads(r.read())["id"]

def publish_post(c, pid):
    p = c.execute("SELECT * FROM posts WHERE id=?", (pid,)).fetchone()
    g = c.execute("SELECT * FROM groups WHERE id=?", (p["group_id"],)).fetchone()
    if g["mode"] != "graph": raise RuntimeError("group is manual: post by hand then mark posted")
    if duplicate_reason_published(c, p): return
    try:
        ext = graph_publish(g, p["content"])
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

def run_tick(c):
    """Task Scheduler entry point: generate for due groups, auto-publish graph groups, leave manual ones queued."""
    out = []
    for g in c.execute("SELECT * FROM groups WHERE active=1").fetchall():
        st, info = generate_for_group(c, g)
        out.append((g["name"], st, info if st != "created" else info[:60]))
        if st == "created" and g["mode"] == "graph":
            publish_post(c, c.execute("SELECT MAX(id) i FROM posts WHERE group_id=?", (g["id"],)).fetchone()["i"])
    log(c, "tick", json.dumps(out, ensure_ascii=False)); return out

# ---------- local UI (127.0.0.1 only) ----------
PAGE = """<!doctype html><meta charset=utf-8><title>AUT8 Social</title><body dir=rtl style="font-family:sans-serif;max-width:860px;margin:20px auto">
<h2>תור אישור – AUT8 Social Publisher</h2>%s<h3>היסטוריה אחרונה</h3><table border=1 cellpadding=4 style="border-collapse:collapse">%s</table>
<script>function cp(i){navigator.clipboard.writeText(document.getElementById('t'+i).value);}</script>"""

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, body, code=200):
        self.send_response(code); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers(); self.wfile.write(body.encode())
    def do_GET(self):
        c = db(); items = ""
        for r in c.execute("SELECT p.id,p.content,g.name,g.url FROM posts p JOIN groups g ON g.id=p.group_id WHERE p.status='pending' AND g.mode='manual' ORDER BY p.id"):
            items += (f"<div style='border:1px solid #888;padding:8px;margin:8px 0'><b>{html.escape(r['name'])}</b> "
                      f"<a href='{html.escape(r['url'])}' target=_blank rel=noopener>פתח קבוצה</a>"
                      f"<textarea id=t{r['id']} rows=6 style='width:100%'>{html.escape(r['content'])}</textarea>"
                      f"<button onclick='cp({r['id']})'>העתק</button> "
                      f"<form method=post action=/posted style=display:inline><input type=hidden name=id value={r['id']}><button>פורסם ידנית ✔</button></form> "
                      f"<form method=post action=/skip style=display:inline><input type=hidden name=id value={r['id']}><button>דלג</button></form></div>")
        rows = "".join(f"<tr><td>{r['published_at'] or r['created_at']}<td>{html.escape(r['name'])}<td>{r['status']}<td>{html.escape((r['content'] or '')[:50])}<td>{html.escape(r['error'] or '')}"
                       for r in c.execute("SELECT p.*,g.name FROM posts p JOIN groups g ON g.id=p.group_id ORDER BY p.id DESC LIMIT 25"))
        self._send(PAGE % (items or "<p>אין פוסטים ממתינים.</p>", rows))
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); f = urllib.parse.parse_qs(self.rfile.read(n).decode())
        c = db(); pid = int(f["id"][0])
        (mark_posted if self.path == "/posted" else skip_post)(c, pid)
        self.send_response(303); self.send_header("Location", "/"); self.end_headers()

def serve(port=8765):
    print(f"UI: http://127.0.0.1:{port}"); ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()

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
    import webbrowser
    rows = c.execute("SELECT p.id,p.content,g.name,g.url FROM posts p JOIN groups g ON g.id=p.group_id WHERE p.status='pending' AND g.mode='manual' ORDER BY p.id").fetchall()
    for r in rows[:limit]:
        print(f"\n=== {r['name']} ===\n{r['content']}\n")
        ok = to_clipboard(r["content"]); print("text copied to clipboard - paste with Ctrl+V" if ok else "clipboard unavailable: copy text above manually")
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
    sp.add_parser("run"); s = sp.add_parser("serve"); s.add_argument("--port", type=int, default=8765)
    sp.add_parser("report"); sp.add_parser("probe"); sp.add_parser("assist")
    a = ap.parse_args(argv); c = db()
    if a.cmd == "init":
        add_brand(c, "NYIKARA", "NYIKARA brand - see website for details", "", "warm, professional")
        add_brand(c, "ברכה והצלחה שיפוצים", "חברת שיפוצים: שיפוצי דירות, אינסטלציה, צבע וגמר", "", "חם, מקצועי, לא מכירתי")
        print("brands initialised (edit descriptions/websites in the DB or re-run add_brand)")
    elif a.cmd == "import": print("groups imported:", import_groups(c, a.csv))
    elif a.cmd == "run":
        for row in run_tick(c): print(*row, sep=" | ")
    elif a.cmd == "serve": serve(a.port)
    elif a.cmd == "probe": probe(c)
    elif a.cmd == "assist": assist(c)
    elif a.cmd == "report":
        for r in c.execute("SELECT g.name,p.status,COUNT(*) n FROM posts p JOIN groups g ON g.id=p.group_id GROUP BY 1,2"): print(tuple(r))
if __name__ == "__main__": main()
