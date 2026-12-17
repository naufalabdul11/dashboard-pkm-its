"""Unduh logo perguruan tinggi papan atas dari Wikipedia/Wikimedia (sekali jalan), lalu bundel ke assets/logo-pt/.

Daftar PT (data publik pengumuman Kemdiktisaintek): 30 besar skema pendanaan, 20 besar skema insentif, dan semua PT
peraih medali di rekap awarding PIMNAS. Dibaca dari berkas lokal di local/config.json; hanya nama dan kode PT.

Pakai:  python -I tools/unduh_logo_pt.py
Hasil:  assets/logo-pt/<kodePT>.png (64x64), assets/logo-pt/SUMBER.md, js/data/logoPt.js
"""
import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import openpyxl
from PIL import Image

AKAR = Path(__file__).resolve().parent.parent
KELUAR = AKAR / "assets" / "logo-pt"
UA = {"User-Agent": "DashboardPKM-logo/1.0 (skrip bangun situs statis; sekali jalan)"}
CFG = json.loads((AKAR / "local" / "config.json").read_text(encoding="utf-8"))
SINGKAT = {"Institut Pertanian Bogor": "IPB University"}
# gambar utama halaman Wikipedia yang ternyata foto kampus, bukan logo (diperiksa manual): pakai lencana inisial
TOLAK = {"001010", "001012", "001032", "001059"}
# lisensi tidak tercantum di halaman berkas (kemungkinan unggahan lokal tidak bebas): tidak dibundel di repo publik
TOLAK_LISENSI = {"001008", "121015", "061026"}
TANPA_UNDUH = "--tanpa-unduh" in sys.argv  # bangun ulang SUMBER.md dan logoPt.js dari cache saja


def norm(s):
    return re.sub(r"\s+", " ", str(s or "")).strip()


def kode6(v):
    t = re.sub(r"\D", "", str(int(v)) if isinstance(v, float) else str(v or ""))
    return t.zfill(6) if t else ""


def daftar_pt():
    fase2 = Path(CFG["folder_asli"]) / "2. Fase 2 (Pendanaan)"
    R = list(openpyxl.load_workbook(fase2 / "Rekap Pendanaan.xlsx", read_only=True, data_only=True)["1. Rekap Semua Dikti"].iter_rows(values_only=True))
    h = [norm(c) for c in R[0]]
    dana = [(kode6(r[h.index("Kode PT")]), norm(r[h.index("Perguruan Tinggi")]), r[h.index("Judul")] or 0) for r in R[1:] if r and isinstance(r[0], (int, float))]
    R2 = list(openpyxl.load_workbook(fase2 / "Rekap Insentif.xlsx", read_only=True, data_only=True)["Sheet1"].iter_rows(values_only=True))
    ins = [(kode6(r[1]), norm(r[2]), r[5] or 0) for r in R2[3:] if r and isinstance(r[0], (int, float))]
    nama_ke_kode = {n.lower(): k for k, n, _ in dana + ins}
    pilih = {}
    for k, n, _ in sorted(dana, key=lambda x: -x[2])[:30] + sorted(ins, key=lambda x: -x[2])[:20]:
        pilih[k] = n
    aw = CFG["berkas_asli"].get("awarding38")
    if aw:
        ws = openpyxl.load_workbook(aw, data_only=True)["Awarding"]
        for r in ws.iter_rows(min_row=2, values_only=True):
            for v in r[3:6]:
                n = norm(v)
                if n and n.lower() in nama_ke_kode:
                    pilih[nama_ke_kode[n.lower()]] = n
    return pilih, nama_ke_kode


def ambil(url):
    """GET dengan sopan: jeda 2 detik, dan bila ditolak 429 tunggu sesuai Retry-After (maks. 5 kali)."""
    for coba in range(5):
        time.sleep(2)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or coba == 4:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 30))
    raise RuntimeError("gagal")


def api(wiki, **q):
    url = f"https://{wiki}.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"format": "json", "formatversion": 2, **q})
    return json.loads(ambil(url))


def cari_logo(nama):
    for wiki in ("id", "en"):
        for judul in (SINGKAT.get(nama, nama), nama):
            d = api(wiki, action="query", titles=judul, redirects=1, prop="pageimages", piprop="original|name")
            p = (d.get("query", {}).get("pages") or [{}])[0]
            if p.get("missing") or "original" not in p:
                continue
            berkas = p["pageimage"]
            ii = api(wiki, action="query", titles=f"File:{berkas}", prop="imageinfo", iiprop="url|extmetadata")
            info = ((ii.get("query", {}).get("pages") or [{}])[0].get("imageinfo") or [{}])[0]
            lis = norm(re.sub("<[^>]+>", "", (info.get("extmetadata", {}).get("LicenseShortName", {}) or {}).get("value", "")))
            return {"url": p["original"]["source"], "halaman": info.get("descriptionurl", ""), "lisensi": lis or "tidak tercantum", "wiki": wiki, "judul": p.get("title")}
    return None


def unduh_png(url, tujuan):
    data = ambil(url)
    if url.lower().endswith(".svg"):
        raise ValueError("SVG (tidak diubah)")
    im = Image.open(io.BytesIO(data)).convert("RGBA")
    im.thumbnail((64, 64), Image.LANCZOS)
    kanvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    kanvas.paste(im, ((64 - im.width) // 2, (64 - im.height) // 2), im)
    kanvas.save(tujuan, optimize=True)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    KELUAR.mkdir(parents=True, exist_ok=True)
    pilih, nama_ke_kode = daftar_pt()
    print(f"{len(pilih)} PT dicari")
    berhasil, gagal, sumber = {}, [], []
    cache_f = KELUAR / "indeks.json"
    cache = json.loads(cache_f.read_text(encoding="utf-8")) if cache_f.exists() else {}
    for kode, nama in sorted(pilih.items(), key=lambda x: x[1]):
        if kode in TOLAK or kode in TOLAK_LISENSI:
            (KELUAR / f"{kode}.png").unlink(missing_ok=True)
            gagal.append((nama, "gambar halaman bukan logo" if kode in TOLAK else "lisensi tidak tercantum di halaman berkas"))
            continue
        if kode in cache and (KELUAR / f"{kode}.png").exists():  # sudah terunduh: lanjutkan dari jalan sebelumnya
            berhasil[kode] = nama
            sumber.append(cache[kode])
            continue
        if TANPA_UNDUH:
            gagal.append((nama, "logo tidak ditemukan di Wikipedia"))
            continue
        try:
            info = cari_logo(nama)
            if not info:
                gagal.append((nama, "tidak ada gambar halaman")); continue
            url = info["url"]
            if url.lower().endswith(".svg"):  # pakai versi PNG yang dirender Wikimedia
                b = url.rsplit("/", 1)[1]
                url = url.replace("/commons/", "/commons/thumb/").replace(f"/{info['wiki']}/", f"/{info['wiki']}/thumb/") + f"/256px-{b}.png"
            unduh_png(url, KELUAR / f"{kode}.png")
            berhasil[kode] = nama
            sumber.append(f"| {nama} | `{kode}.png` | [{info['judul']}]({info['halaman']}) | {info['lisensi']} |")
            cache[kode] = sumber[-1]
            cache_f.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
        except Exception as e:  # noqa: BLE001
            gagal.append((nama, str(e)[:80]))
    (KELUAR / "SUMBER.md").write_text(
        "# Sumber logo perguruan tinggi\n\nDiunduh dari Wikipedia/Wikimedia Commons dengan `tools/unduh_logo_pt.py`, diubah ke PNG 64×64.\n"
        "Logo adalah merek milik perguruan tinggi masing-masing dan dipakai hanya untuk menandai perguruan tinggi di grafik.\n"
        "Untuk berkas berlisensi CC BY-SA, penulis dan syarat lisensi tercantum di halaman berkas yang ditautkan; versi 64×64 di sini adalah turunan dengan lisensi yang sama.\n"
        "Berkas berstatus \"DU-PemerintahIndonesia\" adalah lambang lembaga pemerintah menurut halaman berkasnya.\n\n"
        "| Perguruan tinggi | Berkas | Sumber | Lisensi (menurut halaman berkas) |\n|---|---|---|---|\n" + "\n".join(sumber) + "\n\n"
        + ("PT tanpa logo (memakai lencana inisial):\n\n" + "\n".join(f"- {n} ({a})" for n, a in gagal) + "\n" if gagal else ""), encoding="utf-8", newline="\n")
    alias = {n.lower(): k for n, k in nama_ke_kode.items() if k in berhasil}
    (AKAR / "js" / "data" / "logoPt.js").write_text(
        "// DIBUAT OTOMATIS oleh tools/unduh_logo_pt.py. Kode PT -> berkas logo, dan nama PT (huruf kecil) -> kode PT.\n"
        f"export const LOGO_PT = {json.dumps({k: f'assets/logo-pt/{k}.png' for k in sorted(berhasil)}, ensure_ascii=False, indent=0)};\n"
        f"export const NAMA_KE_KODE = {json.dumps(dict(sorted(alias.items())), ensure_ascii=False, indent=0)};\n", encoding="utf-8", newline="\n")
    print(f"berhasil {len(berhasil)}, gagal {len(gagal)}")
    for n, a in gagal:
        print("  gagal:", n, "-", a)


if __name__ == "__main__":
    main()
