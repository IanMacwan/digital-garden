"""Local preview that behaves like GitHub Pages: clean urls work on reload and unknown urls show 404.html.

usage: python3 serve.py [port]
Rebuilds docs/ on every page load, so edits show up on refresh.
"""
import functools
import http.server
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "docs"


def build():
    subprocess.run([sys.executable, "-I", str(ROOT / "build.py")], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if not Path(self.path.split("?")[0]).suffix:  # a page, not an asset
            build()
        super().do_GET()

    def send_error(self, code, message=None, explain=None):
        page = SITE / "404.html"
        if code != 404 or not page.exists():
            return super().send_error(code, message, explain)
        body = page.read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    build()
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(SITE)))
    print(f"http://localhost:{port}  (ctrl+c to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
