import json, os, sys, tempfile, threading, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
state = {"graph": [], "n": 0, "fixed": None}
class Mock(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(json.dumps({'models':[{'name':'mock'}]}).encode())
    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"])).decode()
        if self.path == "/api/generate":
            state["n"] += 1
            txt = state["fixed"] or f"שלום! טיפ מספר {state['n']} לשיפוץ דירה: תכננו תקציב מראש ובדקו אינסטלציה לפני צבע וריצוף"
            out = json.dumps({"response": txt})
        else:
            f = urllib.parse.parse_qs(body); state["graph"].append((self.path, f)); out = json.dumps({"id": "PAGE_123_456"})
        self.send_response(200); self.end_headers(); self.wfile.write(out.encode())
srv = HTTPServer(("127.0.0.1", 0), Mock); threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_port}"
tmp = tempfile.mkdtemp()
os.environ.update(AUT8_SOCIAL_DB=tmp + "/t.db", OLLAMA_URL=base, FB_GRAPH_BASE=base, FB_PAGE_TOKEN_NYIKARA="tok-secret")
import publisher as P
c = P.db(); P.main(["init"]); P.main(["import", os.path.join(os.path.dirname(__file__), "..", "groups.sample.csv")])

# Phase 1: one group where posting is allowed (graph/page) -> auto publish
c.execute("UPDATE groups SET active=0 WHERE mode='manual'"); c.commit()
r = P.run_tick(c); print("tick1", r)
row = c.execute("SELECT * FROM posts").fetchone()
assert row["status"] == "published" and row["external_id"] == "PAGE_123_456", dict(row)
assert state["graph"][0][0] == "/YOUR_PAGE_ID/feed" and state["graph"][0][1]["access_token"] == ["tok-secret"]
r = P.run_tick(c); assert r[0][1] == "skip" and "within last" in r[0][2], r; print("cadence block OK")

# Dedup: exact + near duplicate rejected
g = c.execute("SELECT * FROM groups WHERE mode='graph'").fetchone()
assert P.duplicate_reason(c, g["id"], row["content"]) == "exact duplicate"
assert "near" in P.duplicate_reason(c, g["id"], row["content"] + " תודה")
print("dedupe OK")
# Dup-only generator -> no post created
c.execute("UPDATE posts SET published_at='2000-01-01T00:00:00Z'"); c.commit(); state["fixed"] = row["content"]
r = P.run_tick(c); assert r[0][1] == "skip" and "duplicates" in r[0][2], r; state["fixed"] = None
assert c.execute("SELECT COUNT(*) FROM posts").fetchone()[0] == 1; print("dup-only generation blocked OK")

# Phase 2: expand to 5 groups (1 graph + 4 manual -> approval queue)
for i in range(2, 6):
    c.execute("INSERT INTO groups(brand_id,name,url,language,topic,mode,min_days_between) VALUES(2,?,?,?,?,'manual',7)", (f"קבוצה {i}", f"https://facebook.com/groups/g{i}", "he", "שיפוצים"))
c.execute("UPDATE groups SET active=1"); c.execute("UPDATE groups SET url='https://facebook.com/groups/g1x' WHERE id=1"); c.commit()
c.execute("UPDATE posts SET published_at='2000-01-01T00:00:00Z'"); c.commit()
r = P.run_tick(c); print(*r, sep="\n")
pend = c.execute("SELECT * FROM posts WHERE status='pending'").fetchall()
assert len(pend) == 5 - 0 or len(pend) >= 4, len(pend)
contents = [p["content"] for p in c.execute("SELECT content FROM posts")]
assert len(set(P.norm(x) for x in contents)) == len(contents); print("all unique across 5 groups OK")
assert not any(p["status"] == "published" and p["group_id"] != g["id"] for p in c.execute("SELECT * FROM posts")), "manual group auto-published!"
# manual: UI approve flow
srvui = P.ThreadingHTTPServer(("127.0.0.1", 0), P.H); threading.Thread(target=srvui.serve_forever, daemon=True).start()
u = f"http://127.0.0.1:{srvui.server_port}"
page = urllib.request.urlopen(u).read().decode(); assert "פתח קבוצה" in page and "פורסם ידנית" in page
pid = pend[0]["id"]
urllib.request.urlopen(urllib.request.Request(u + "/posted", data=f"id={pid}".encode(), method="POST")).read()
assert c.execute("SELECT status FROM posts WHERE id=?", (pid,)).fetchone()[0] == "published"
try: P.publish_post(c, pid); assert False
except RuntimeError: pass
print("UI queue + mark-posted OK"); P.main(["report"])
# Ollama down -> no fake content
P.OLLAMA_URL = "http://127.0.0.1:1"; c.execute("UPDATE posts SET status='skipped'"); c.commit()
r = P.run_tick(c); assert all(x[1] == "error" for x in r); print("ollama-down handled honestly OK")
print("ALL PASS")
