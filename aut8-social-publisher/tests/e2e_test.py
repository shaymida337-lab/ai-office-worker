"""Logic test against MOCK Ollama + MOCK Graph API. Proves tool behaviour, NOT that Facebook accepts posts."""
import json, os, re, sys, tempfile, threading, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
st = {"graph": [], "n": 0, "fixed": None}
class Mock(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(json.dumps({"models": [{"name": "mock"}]}).encode())
    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"]))
        if self.path == "/api/generate":
            st["n"] += 1; prompt = json.loads(body)["prompt"]; st["last_prompt"] = prompt
            out = json.dumps({"response": st["fixed"] or f"שלום! טיפ מספר {st['n']} לשיפוץ דירה: תכננו תקציב מראש ובדקו אינסטלציה לפני צבע וריצוף"})
        else:
            st["graph"].append((self.path, self.headers.get("Content-Type", ""), body)); out = json.dumps({"id": "PAGE_123_456"})
        self.send_response(200); self.end_headers(); self.wfile.write(out.encode())
srv = HTTPServer(("127.0.0.1", 0), Mock); threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_port}"
tmp = tempfile.mkdtemp()
os.environ.update(AUT8_SOCIAL_DB=tmp + "/t.db", OLLAMA_URL=base, FB_GRAPH_BASE=base, FB_PAGE_TOKEN_NYIKARA="tok-secret")
import publisher as P
c = P.db(); P.main(["init"]); P.main(["init"])  # idempotent
assert c.execute("SELECT COUNT(*) FROM brands").fetchone()[0] == 2
c.execute("UPDATE brands SET website='https://example.com/x', daily_limit=50"); c.commit(); P.main(["init"])
assert c.execute("SELECT website FROM brands WHERE id=1").fetchone()[0] == "https://example.com/x", "init must not overwrite edits"

# CSV import (file + text), brand separation, unknown brand reported
n, errs = P.import_groups(c, os.path.join(os.path.dirname(__file__), "..", "groups.sample.csv")); assert n == 3 and not errs, (n, errs)
n, errs = P.import_groups(c, "brand,name,url\nNOPE,x,https://f/1\nNYIKARA,קבוצה,https://f/2\n"); assert n == 1 and len(errs) == 1
assert {r[0] for r in c.execute("SELECT brand_id FROM groups")} == {1, 2}
print("CSV import + brand separation OK")

# Page auto-publish with image URL + UTM
P.add_media(c, 1, "image", url="https://example.com/a.jpg", title="pic")
c.execute("UPDATE groups SET active=0 WHERE mode='manual'"); c.commit()
r = P.run_tick(c, 1); assert r and r[0][1] == "created", r
row = c.execute("SELECT * FROM posts WHERE id=1").fetchone()
assert row["status"] == "published" and row["external_id"] == "PAGE_123_456", dict(row)
path, ct, body = st["graph"][0]; q = urllib.parse.parse_qs(body.decode())
assert path == "/YOUR_PAGE_ID/photos" and q["url"] == ["https://example.com/a.jpg"] and q["access_token"] == ["tok-secret"]
assert "utm_source=facebook" in q["caption"][0] and "utm_campaign=nyikara" in q["caption"][0] and "utm_content=p1" in q["caption"][0]
assert "http" not in st["last_prompt"].split("Do NOT")[0].split("Group rules")[1], "prompt must not ask for URL"
print("Graph publish w/ image + UTM OK")
assert P.run_tick(c, 1)[0][1] == "skip"; print("cadence OK")
g = c.execute("SELECT * FROM groups WHERE mode='graph'").fetchone()
assert P.duplicate_reason(c, g["id"], row["content"]) == "exact duplicate" and "near" in P.duplicate_reason(c, g["id"], row["content"] + " תודה")
c.execute("UPDATE posts SET published_at='2000-01-01T00:00:00Z'"); c.commit(); st["fixed"] = row["content"]
r = P.run_tick(c, 1); assert r[0][1] == "skip" and "duplicates" in r[0][2]; st["fixed"] = None
print("dedupe OK")
# daily limit
c.execute("UPDATE brands SET daily_limit=1 WHERE id=1"); c.commit(); r = P.run_tick(c, 1); assert "daily limit" in r[0][2], r
c.execute("UPDATE brands SET daily_limit=50"); c.commit(); print("daily limit OK")

# Dashboard over real HTTP (to our server; Ollama mocked)
c.execute("UPDATE groups SET active=1 WHERE mode='manual'"); c.execute("UPDATE posts SET published_at='2000-01-01T00:00:00Z'"); c.commit()
f = tempfile.NamedTemporaryFile(suffix=".png", delete=False); f.write(b"\x89PNG\r\n"); f.close()
P.add_media(c, 2, "image", path=f.name, title="local")
srvui = P.ThreadingHTTPServer(("127.0.0.1", 0), P.H); threading.Thread(target=srvui.serve_forever, daemon=True).start()
u = f"http://127.0.0.1:{srvui.server_port}"
def post(path, **kw):
    kw.setdefault("_t", P.TOKEN)
    class NR(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k): return None
    try: urllib.request.build_opener(NR).open(urllib.request.Request(u + path, data=urllib.parse.urlencode(kw).encode(), method="POST")); return 200
    except urllib.error.HTTPError as e: return e.code
assert post("/generate", brand=2, _t="wrong") == 403; print("CSRF token enforced OK")
try: urllib.request.urlopen(urllib.request.Request(u, headers={"Host": "evil.com"})); assert 0
except urllib.error.HTTPError as e: assert e.code == 403
print("Host check OK")
assert post("/generate", brand=2) == 303
pend = c.execute("SELECT p.*,g.name FROM posts p JOIN groups g ON g.id=p.group_id WHERE g.brand_id=2 AND p.status='pending'").fetchall()
assert pend, "no pending posts for brand 2"
page = urllib.request.urlopen(u + "/?brand=2").read().decode()
assert "העתק ופתח את הקבוצה" in page and "/media/" in page and "bracha" not in page.split("תור אישור")[0] and "NYIKARA" in page
assert pend[0]["name"] in page; print("single-screen UI renders queue + media + brand tabs OK")
assert urllib.request.urlopen(u + "/media/1").status == 200 if c.execute("SELECT 1 FROM media WHERE id=1 AND path IS NOT NULL").fetchone() else True
assert urllib.request.urlopen(u + "/media/2").read().startswith(b"\x89PNG")
try: urllib.request.urlopen(u + "/media/1"); assert 0, "url-only media must not serve files"
except urllib.error.HTTPError as e: assert e.code == 404
first = pend[0]["id"]; assert post("/posted", brand=2, id=first) == 303
assert c.execute("SELECT status FROM posts WHERE id=?", (first,)).fetchone()[0] == "published"
nxt = urllib.request.urlopen(u + "/?brand=2").read().decode()
if len(pend) > 1: assert pend[1]["name"] in nxt; print("advance to next group OK")
assert post("/edit", brand=2, id=pend[-1]["id"], content="טקסט ערוך ידנית לגמרי שונה לחלוטין") == 303
assert c.execute("SELECT content FROM posts WHERE id=?", (pend[-1]["id"],)).fetchone()[0].startswith("טקסט ערוך")
assert post("/lead", brand=2, id=first) == 303 and post("/visits", brand=2, csv=f"utm_content,sessions\np{first},17\n") == 303
r = c.execute("SELECT leads,visits FROM posts WHERE id=?", (first,)).fetchone(); assert tuple(r) == (1, 17); print("leads + visits (UTM join) OK")
assert post("/import_csv", brand=2, csv="brand,name,url,permission\nNYIKARA,UI group,https://f/ui,admin\n") == 303
assert c.execute("SELECT permission FROM groups WHERE url='https://f/ui'").fetchone()[0] == "admin"; print("UI CSV import OK")
# Ollama down -> honest
P.OLLAMA_URL = "http://127.0.0.1:1"; P.OLLAMA_MODEL = ""; c.execute("UPDATE posts SET status='skipped' WHERE status='pending'"); c.execute("UPDATE posts SET published_at='2000-01-01T00:00:00Z'"); c.commit()
assert all(x[1] == "error" for x in P.run_tick(c)); print("ollama-down honest OK")
print("ALL PASS")
