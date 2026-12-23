"""Check the real loopback launcher without opening a browser or microphone."""
from http.client import HTTPConnection
from pathlib import Path
import subprocess
import json
import re
import sys
from urllib.parse import urlsplit

script = Path(__file__).resolve().parents[1] / "serve.py"
with subprocess.Popen([sys.executable, str(script), "--port", "0"],
                      stdout=subprocess.PIPE, text=True) as server:
    try:
        address = urlsplit(server.stdout.readline().split()[-1])
        assert address.hostname == "127.0.0.1"

        def request(resource, expected=200, headers=None):
            conn = HTTPConnection(address.hostname, address.port, timeout=5)
            try:
                conn.request("GET", resource, headers=headers or {})
                response = conn.getresponse()
                assert response.status == expected, (resource, response.status)
                return response.read()
            finally:
                conn.close()

        page = request("/PLAY.html")
        assert request("/") == page
        assets = re.findall(r'(?:href|src)="([\w/.-]+\.(?:css|js))"', page.decode())
        assert "core/start.js" in assets
        for asset in assets:
            assert request("/" + asset) == (script.parent / asset).read_bytes()
        for private in ["/.git/config", "/README.md", "/serve.py", "/../PLAY.html"]:
            request(private, 404)
        request("/", 403, {"Host": "example.invalid"})
        request("/_music", 403)
        request("/_music", 403, {"Host": "example.invalid", "X-OpenSynthRack": "library"})
        folders = json.loads(request("/_music", headers={"X-OpenSynthRack": "library"}))
        assert all("../" not in item["path"] and not item["path"].endswith(".js") for item in folders)
        print("Local studio and", len(assets), "assets passed")
    finally:
        server.terminate()
