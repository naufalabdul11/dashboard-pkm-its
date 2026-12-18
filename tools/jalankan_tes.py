"""Menjalankan tests/index.html di Edge/Chrome headless dan mencetak hasilnya.

Pakai:  python tools/jalankan_tes.py [url]
        python tools/jalankan_tes.py --cetak   (ringkasan cetak harus tepat 1 halaman A4)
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


def cek_cetak(exe):
    """Cetak ringkasan ke PDF untuk tiap skenario; harus tepat 1 halaman A4.

    Edge headless mencetak sebelum data async (PDF contoh) selesai dimuat, jadi HTML ringkasan diambil dulu
    lewat --dump-dom (menghormati --virtual-time-budget), lalu dicetak sebagai halaman statis.
    """
    import pymupdf
    gagal = 0
    for sk in ["lengkap", "tim", "contoh"]:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
            # Skenario "contoh" memuat berkas contoh dan pdf.js lewat jaringan; bila DOM diambil sebelum siap, ulangi (maks. 3x).
            m = None
            for _ in range(3):
                dom = subprocess.run([exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--virtual-time-budget=600000",
                                      "--dump-dom", f"http://127.0.0.1:8000/tests/cetak.html?skenario={sk}"],
                                     capture_output=True, text=True, encoding="utf-8", timeout=180).stdout
                m = re.search(r'<section id="cetak">.*?</section>', dom, re.S)
                if m:
                    break
            if not m:
                print(f"✘ cetak {sk}: ringkasan tidak terbentuk"); gagal += 1; continue
            statis = Path(prof) / "cetak.html"
            statis.write_text('<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">'
                              '<link rel="stylesheet" href="http://127.0.0.1:8000/css/app.css"></head><body>'
                              + m.group(0) + "</body></html>", encoding="utf-8")
            pdf = Path(prof) / "cetak.pdf"
            subprocess.run([exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--no-pdf-header-footer",
                            f"--print-to-pdf={pdf}", statis.as_uri()], capture_output=True, timeout=180)
            if not pdf.exists():
                print(f"✘ cetak {sk}: PDF tidak terbentuk"); gagal += 1; continue
            with pymupdf.open(pdf) as d:
                n, teks = d.page_count, d[0].get_text()
            ok = n == 1 and "Ringkasan Data PKM ITS" in teks
            print(f"{'✓' if ok else '✘'} cetak {sk}: {n} halaman")
            gagal += not ok
    print(f"LULUS: {3 - gagal} GAGAL: {gagal}")
    return 0 if gagal == 0 else 1


def pilih_browser():
    """Browser pertama yang benar-benar menghasilkan DOM secara headless. Edge yang sedang menunggu pembaruan
    keluar seketika tanpa keluaran; saat itu Chrome dipakai."""
    for k in KANDIDAT:
        if not Path(k).exists():
            continue
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
            try:
                out = subprocess.run([k, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--dump-dom",
                                      "data:text/html,<p>siap</p>"], capture_output=True, text=True, encoding="utf-8", timeout=60).stdout
            except subprocess.TimeoutExpired:
                continue
        if "siap" in out:
            return k
    return None


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    exe = pilih_browser()
    if not exe:
        print("Browser Edge/Chrome yang bisa berjalan tanpa jendela (headless) tidak ditemukan.")
        return 2
    if URL == "--cetak":
        return cek_cetak(exe)
    for _ in range(2):  # muatan pertama setelah berkas berubah kadang belum selesai: ulangi sekali
      with tempfile.TemporaryDirectory() as prof:
        out = subprocess.run(
            [exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}",
             "--virtual-time-budget=3000000", "--dump-dom", URL],
            capture_output=True, text=True, encoding="utf-8", timeout=480,
        ).stdout
      if 'id="hasil-akhir"' in out:
        break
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
