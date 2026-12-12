"""Menjalankan tests/index.html di Edge/Chrome headless dan mencetak hasilnya.

Pakai:  python tools/jalankan_tes.py [url]
Butuh server lokal berjalan (python tools/serve.py).
Keluar dengan kode 0 hanya jika semua tes lulus.
"""
import html
import re
import subprocess
import sys
import tempfile
from pathlib import Path

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000/tests/"
KANDIDAT = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
]


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    exe = next((k for k in KANDIDAT if Path(k).exists()), None)
    if not exe:
        print("Browser Edge/Chrome tidak ditemukan.")
        return 2
    with tempfile.TemporaryDirectory() as prof:
        out = subprocess.run(
            [exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}",
             "--virtual-time-budget=120000", "--dump-dom", URL],
            capture_output=True, text=True, encoding="utf-8", timeout=180,
        ).stdout
    teks = html.unescape(re.sub(r"<[^>]+>", "\n", out))
    baris = [b.strip() for b in teks.splitlines() if b.strip()]
    for b in baris:
        if b.startswith("✘") and "${" not in b:
            print(b)
    m = re.search(r'id="hasil-akhir" data-lulus="(\d+)" data-gagal="(\d+)"', out)
    m_l = m_g = None
    if m:
        m_l, m_g = re.match(r"(\d+)", m.group(1)), re.match(r"(\d+)", m.group(2))
    if not (m_l and m_g):
        print("Hasil tes tidak ditemukan di halaman (server mati atau halaman galat).")
        return 2
    print(f"LULUS: {m_l.group(1)} GAGAL: {m_g.group(1)}")
    return 0 if m_g.group(1) == "0" else 1


if __name__ == "__main__":
    sys.exit(main())
