"""Beri penanda versi (?v=...) pada semua berkas JS/CSS supaya browser tidak mencampur berkas lama dan baru setelah situs diperbarui.

Pakai:  python -I tools/versi_aset.py         -> perbarui index.html, nasional.html, publik.html (jalankan sebelum mengunggah perubahan kode)
        python -I tools/versi_aset.py --cek   -> keluar 1 bila penandanya belum diperbarui
GitHub Pages menyuruh browser menyimpan berkas 10 menit. Import map memetakan tiap modul ke alamat berisi hash isinya.
data/statistik.js sengaja tidak dipetakan: pengurus menggantinya langsung di GitHub.
"""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
HALAMAN = {"index.html": "js/main.js", "nasional.html": "js/nasional.js", "publik.html": "js/publik.js"}
TANPA_VERSI = {"data/statistik.js"}


def versi(nama):
    return hashlib.sha256((AKAR / nama).read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:10]


def peta():
    berkas = sorted(p.relative_to(AKAR).as_posix() for f in ("js", "data", "demo") for p in (AKAR / f).rglob("*.js"))
    return {f"./{b}": f"./{b}?v={versi(b)}" for b in berkas if b not in TANPA_VERSI}


def perbarui(teks, masuk, isi_peta):
    isi = json.dumps({"imports": isi_peta}, separators=(",", ":"))
    kunci = "'sha256-" + base64.b64encode(hashlib.sha256(isi.encode()).digest()).decode() + "'"
    teks = re.sub(r'<script type="importmap">.*?</script>\n', "", teks, flags=re.S)
    teks = re.sub(r"script-src 'self'( 'sha256-[^']+')?", lambda _: f"script-src 'self' {kunci}", teks)
    # import map harus mendahului modulepreload dan modul pertama
    teks, n = re.subn(r'(<meta name="referrer"[^>]*>\n)', lambda m: m[1] + f'<script type="importmap">{isi}</script>\n', teks)
    assert n == 1, "meta referrer tidak ditemukan"
    for b in ("css/app.css", "js/muat.js", masuk):
        teks, n = re.subn(rf'(href|src)="{re.escape(b)}(\?v=\w+)?"', lambda m: f'{m[1]}="{b}?v={versi(b)}"', teks)
        assert n == 1, f"{b} harus dipakai tepat sekali"
    return teks


def main():
    cek, basi, isi_peta = "--cek" in sys.argv, [], peta()
    for h, masuk in HALAMAN.items():
        lama = (AKAR / h).read_text(encoding="utf-8")
        baru = perbarui(lama, masuk, isi_peta)
        if lama != baru:
            basi.append(h)
            if not cek:
                (AKAR / h).write_text(baru, encoding="utf-8", newline="\n")
    print(("BELUM DIPERBARUI: " if cek else "diperbarui: ") + ", ".join(basi) if basi else "penanda versi sudah sesuai")
    return 1 if cek and basi else 0


if __name__ == "__main__":
    sys.exit(main())
