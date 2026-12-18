"""Bangun data/statistik.js (DATA CONTOH) dari data contoh sintetis, untuk demo halaman publik.

Pakai:  python -I tools/buat_statistik_contoh.py   (server lokal harus berjalan)
Pengurus KSN menggantinya dengan berkas dari tombol "Terbitkan statistik" di halaman Database.
"""
import html
import re
import subprocess
import sys
import tempfile
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "tools"))
from jalankan_tes import pilih_browser  # noqa: E402


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    exe = pilih_browser()
    if not exe:
        print("Browser headless (Edge/Chrome) tidak ditemukan.")
        return 2
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
        dom = subprocess.run([exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--virtual-time-budget=600000",
                              "--dump-dom", "http://127.0.0.1:8000/tests/statistik-contoh.html"],
                             capture_output=True, text=True, encoding="utf-8", timeout=300).stdout
    m = re.search(r'<pre id="keluaran">(.*?)</pre>', dom, re.S)
    teks = html.unescape(m.group(1)) if m else ""
    if "export const STATISTIK" not in teks:
        print("gagal:", teks[:300] or "halaman tidak selesai")
        return 1
    (AKAR / "data" / "statistik.js").write_text(teks, encoding="utf-8", newline="\n")
    print("data/statistik.js ditulis,", len(teks), "byte")
    return 0


if __name__ == "__main__":
    sys.exit(main())
