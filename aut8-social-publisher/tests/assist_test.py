import os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ["AUT8_SOCIAL_DB"] = tempfile.mkdtemp() + "/a.db"
import publisher as P, webbrowser
webbrowser.open = lambda u: print("would open", u)
c = P.db(); P.main(["init"])
c.execute("INSERT INTO groups(brand_id,name,url,mode) VALUES(1,'g','https://facebook.com/groups/x','manual')")
c.execute("INSERT INTO posts(group_id,content,content_hash,status,created_at) VALUES(1,'שלום','h','pending','t')"); c.commit()
P.assist(c, ask=lambda m: "y"); assert c.execute("SELECT status FROM posts").fetchone()[0] == "published"
P.OLLAMA_URL = "http://127.0.0.1:1"; r = P.probe(c); assert "ollama_error" in r and not r["engine_dir_exists"]; print("OK")
