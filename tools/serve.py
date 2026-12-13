"""Server pengembangan lokal untuk Dashboard PKM ITS.

Melayani folder repo di http://127.0.0.1:8000 (hanya dari laptop ini).
Jika local/config.json ada, /_asli/<path> dipetakan ke folder data asli dan
/_asli_berkas/<kunci> (alias lama: /_asli_pdf/<kunci>) ke berkas yang terdaftar di berkas_asli / pdf_asli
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
HOST_SAH = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}  # tolak Host lain (cegah DNS rebinding)


def folder_asli():
    if not CONFIG.exists():
        return None
    data = json.loads(CONFIG.read_text(encoding="utf-8"))
    p = data.get("folder_asli")
    return Path(p) if p else None


class Server(http.server.ThreadingHTTPServer):
    # Antrean bawaan (5) terlalu kecil: browser memuat puluhan modul JS sekaligus,
    # dan Windows menolak koneksi yang tidak muat di antrean (ERR_CONNECTION_REFUSED).
    request_queue_size = 128
    daemon_threads = True


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _host_sah(self):
        if (self.headers.get("Host") or "").lower() in HOST_SAH:
            return True
        self.send_error(403, "Host tidak diizinkan")
        return False

    def do_GET(self):
        if self._host_sah():
            super().do_GET()

    def do_HEAD(self):
        if self._host_sah():
            super().do_HEAD()

    def translate_path(self, path):
        path = urllib.parse.unquote(urllib.parse.urlsplit(path).path)
        for awal in ("/_asli_berkas/", "/_asli_pdf/"):
            if path.startswith(awal):
                # hanya berkas yang terdaftar di local/config.json (berkas_asli + pdf_asli), bukan seluruh folder
                cfg = json.loads(CONFIG.read_text(encoding="utf-8")) if CONFIG.exists() else {}
                daftar = {**cfg.get("pdf_asli", {}), **cfg.get("berkas_asli", {})}
                return daftar.get(path[len(awal):]) or str(ROOT / "__tidak_ada__")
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
    with Server((HOST, PORT), Handler) as srv:
        print(f"Dashboard PKM ITS: http://{HOST}:{PORT}/  (Ctrl+C untuk berhenti)")
        srv.serve_forever()
