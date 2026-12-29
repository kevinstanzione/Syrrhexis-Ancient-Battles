# Lab server: repo files, with per-variant overlays at /v/<name>/..., results POSTed to /save/<file>
import http.server, os, re, sys, urllib.parse
LAB=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.join(LAB,"base")
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version="HTTP/1.0"
    def log_message(self,*a): pass
    def translate_path(self,path):
        p=urllib.parse.unquote(path.split("?")[0].split("#")[0]); root=REPO
        m=re.match(r"^/v/([\w-]+)/(.*)$",p)
        if ".." in p: return os.path.join(LAB,"nope")
        if p.startswith("/lab/"): return os.path.join(LAB,*p[5:].split("/"))
        if m:
            rel=m.group(2).split("/"); o=os.path.join(LAB,"variants",m.group(1),*rel)
            f=os.path.join(LAB,"variants","_fast",*rel)
            return o if os.path.isfile(o) else f if os.path.isfile(f) and m.group(1)!="plain" else os.path.join(REPO,*rel)
        return os.path.join(REPO,*p.strip("/").split("/"))
    def do_GET(self):
        p=self.path.split("?")[0]
        if p.endswith("/table/lab.html"):
            h=open(os.path.join(REPO,"table","index.html"),encoding="utf-8").read().replace("</body>",'<script src="/lab/drill.js"></script><script src="/lab/worker.js"></script></body>').encode()
            self.send_response(200); self.send_header("Content-Type","text/html; charset=utf-8"); self.send_header("Content-Length",str(len(h))); self.end_headers(); self.wfile.write(h); return
        super().do_GET()
    def end_headers(self): self.send_header("Cache-Control","no-store"); super().end_headers()
    def do_POST(self):
        n=self.path.split("/")[-1]
        if not re.match(r"^[\w.-]+$",n): self.send_error(400); return
        b=self.rfile.read(int(self.headers["Content-Length"]))
        with LK:
            with open(os.path.join(LAB,"out",n),"ab") as f: f.write(b+b"\n")
        self.send_response(200); self.send_header("Content-Length","0"); self.end_headers()
S=http.server.ThreadingHTTPServer
S.request_queue_size=256
import threading
LK=threading.Lock()
S(("127.0.0.1",8799),H).serve_forever()
