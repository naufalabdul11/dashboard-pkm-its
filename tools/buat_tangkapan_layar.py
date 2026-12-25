"""Tangkapan layar halaman dashboard dengan DATA CONTOH (sintetis) untuk README dan panduan.

Pakai:  python tools/buat_tangkapan_layar.py   (server lokal harus berjalan: python tools/serve.py)
"""
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "tools"))
from jalankan_tes import pilih_browser  # noqa: E402

HALAMAN = ["ringkasan", "liga", "review", "simbelmawa", "pendanaan", "awarding", "penghargaan", "perbandingan"]


def tangkap(exe, keluar, nama, alamat, ukuran="1280,900"):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
        subprocess.run([exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--virtual-time-budget=120000",
                        f"--window-size={ukuran}", "--hide-scrollbars", f"--screenshot={keluar / (nama + '.png')}",
                        f"http://127.0.0.1:8000/{alamat}"], capture_output=True, timeout=180)
    return nama, (keluar / f"{nama}.png").stat().st_size


def main():
    exe = pilih_browser()
    keluar = AKAR / "docs" / "gambar"
    keluar.mkdir(parents=True, exist_ok=True)
    tugas = [(h, f"?contoh=1#{h}") for h in HALAMAN] + [(n, f"{n}.html") for n in ("publik", "nasional")]
    with ThreadPoolExecutor(3) as ex:  # tiga browser sekaligus: cepat tanpa membebani laptop
        for nama, ukuran in ex.map(lambda t: tangkap(exe, keluar, *t), tugas):
            print(nama, ukuran, flush=True)
    # gambar pratinjau tautan (WhatsApp, LinkedIn): memakai nasional.png yang baru diambil
    print(*tangkap(exe, AKAR / "assets", "pratinjau", "tools/pratinjau.html", "1200,630"))


if __name__ == "__main__":
    main()
