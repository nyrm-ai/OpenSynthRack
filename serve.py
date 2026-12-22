"""Optional loopback-only launcher for audio input. Requires Python 3.8+."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from urllib.parse import urlsplit
import webbrowser


ROOT = Path(__file__).resolve().parent
STUDIO = ROOT / "PLAY.html"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css"}
# Only expose the studio and the resources it actually loads.
FILES = {"/": STUDIO, "/PLAY.html": STUDIO}
for name in re.findall(r'(?:href|src)="([\w/.-]+\.(?:css|js))"', STUDIO.read_text(encoding="utf8")):
    asset = (ROOT / name).resolve(strict=True)
    if ROOT in asset.parents:
        FILES["/" + name] = asset


class Studio(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") not in self.server.allowed_hosts:
            return self.send_error(403)
        asset = FILES.get(urlsplit(self.path).path)
        if asset is None:
            return self.send_error(404)
        data = asset.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", TYPES[asset.suffix] + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    do_HEAD = do_GET


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--open", action="store_true", help="open the default browser")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Studio) as server:
        port = server.server_port
        server.allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        url = f"http://127.0.0.1:{port}/PLAY.html"
        print(f"OpenSynthRack is ready at {url}\nPress Ctrl+C to stop.", flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
