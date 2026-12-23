"""Optional loopback-only launcher for audio input. Requires Python 3.8+."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import json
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


def music_files():
    """A fixed data-only inbox. Never map arbitrary request paths to disk."""
    library = ROOT / "Music"
    if not library.is_dir() or library.is_symlink() or library.resolve().parent != ROOT:
        return {}
    entries = {}
    for entry in library.rglob("*"):
        if len(entries) >= 1024:
            break
        name = entry.relative_to(library).as_posix()
        if not re.search(r"(?:^|/)album\.json$|\.(?:opensynthrack\.json|stillwell\.json|png|jpe?g|webp)$", name, re.I):
            continue
        if any(part.startswith(".") for part in name.split("/")):
            continue
        if library.resolve() in entry.resolve().parents and entry.is_file() and not entry.is_symlink():
            entries[name] = entry
    return entries


class Studio(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") not in self.server.allowed_hosts:
            return self.send_error(403)
        route = urlsplit(self.path).path
        if route == "/_music":
            # A single snapshot keeps names and content paired while the folder changes.
            if self.headers.get("X-OpenSynthRack") != "library":
                return self.send_error(403)
            import base64
            items, total = [], 0
            for name, entry in music_files().items():
                try:
                    size = entry.stat().st_size
                    if size > 20000000 or total + size > 134217728:
                        items.append(dict(path=name, error="Size limit"))
                        continue
                    total += size
                    with entry.open("rb") as stream:
                        data = stream.read(size)
                    if name.lower().endswith(".json"):
                        items.append(dict(path=name, size=size, text=data.decode("utf-8-sig")))
                    elif size <= 4194304:
                        items.append(dict(path=name, size=size, art=base64.b64encode(data).decode("ascii")))
                except (OSError, UnicodeError):
                    items.append(dict(path=name, error="Unavailable file"))
            data = json.dumps(items).encode()
            mime = "application/json"
        else:
            asset = FILES.get(route)
            if asset is None:
                return self.send_error(404)
            data = asset.read_bytes()
            mime = TYPES[asset.suffix]
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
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
