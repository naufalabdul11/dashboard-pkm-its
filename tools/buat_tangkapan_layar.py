"""Tangkapan layar halaman dashboard dengan DATA CONTOH (sintetis) untuk README dan panduan.

Pakai:  python tools/buat_tangkapan_layar.py   (server lokal harus berjalan: python tools/serve.py)
"""
import subprocess
import sys
import tempfile
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "tools"))
from jalankan_tes import pilih_browser  # noqa: E402

HALAMAN = ["ringkasan", "liga", "review", "simbelmawa", "pendanaan", "awarding", "penghargaan", "perbandingan"]


def main():
    exe = pilih_browser()
    keluar = AKAR / "docs" / "gambar"
    keluar.mkdir(parents=True, exist_ok=True)
    for h in HALAMAN:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
            subprocess.run([exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--virtual-time-budget=120000",
                            "--window-size=1280,900", "--hide-scrollbars", f"--screenshot={keluar / (h + '.png')}",
                            f"http://127.0.0.1:8000/?contoh=1#{h}"], capture_output=True, timeout=180)
        print(h, (keluar / f"{h}.png").stat().st_size)
    for nama in ("publik", "nasional"):
        tangkap_publik(exe, keluar, nama)


def tangkap_publik(exe, keluar, nama):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
        subprocess.run([exe, "--headless=new", "--disable-gpu", f"--user-data-dir={prof}", "--virtual-time-budget=120000",
                        "--window-size=1280,900", "--hide-scrollbars", f"--screenshot={keluar / (nama + '.png')}",
                        f"http://127.0.0.1:8000/{nama}.html"], capture_output=True, timeout=180)
    print(nama, (keluar / f"{nama}.png").stat().st_size)


if __name__ == "__main__":
    main()
