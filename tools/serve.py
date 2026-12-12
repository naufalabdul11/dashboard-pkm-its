"""Server pengembangan lokal untuk Dashboard PKM ITS.

Melayani folder repo di http://127.0.0.1:8000 (hanya dari laptop ini).
Jika local/config.json ada, /_asli/<path> dipetakan ke folder data asli
(hanya untuk tes rekonsiliasi lokal; folder itu tidak pernah masuk repo).

Jalankan:  python tools/serve.py
"""
import http.server
import json
import os
import posixpath
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "local" / "config.json"
HOST, PORT = "127.0.0.1", 8000


def folder_asli():
    if not CONFIG.exists():
        return None
    data = json.loads(CONFIG.read_text(encoding="utf-8"))
    p = data.get("folder_asli")
    return Path(p) if p else None


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        path = urllib.parse.unquote(urllib.parse.urlsplit(path).path)
        if path.startswith("/_asli/") or path == "/_asli":
            base = folder_asli()
            if base is None:
                return str(ROOT / "__tidak_ada__")
            rel = posixpath.normpath(path[len("/_asli"):]).lstrip("/")
            target = (base / rel).resolve()
            if base.resolve() not in target.parents and target != base.resolve():
                return str(ROOT / "__tidak_ada__")
            return str(target)
        return super().translate_path(path)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    os.chdir(ROOT)
    with http.server.ThreadingHTTPServer((HOST, PORT), Handler) as srv:
        print(f"Dashboard PKM ITS: http://{HOST}:{PORT}/  (Ctrl+C untuk berhenti)")
        srv.serve_forever()
