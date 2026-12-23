"""Unduh logo perguruan tinggi papan atas (sekali jalan), lalu bundel ke assets/logo-pt/.

Daftar PT dari data/nasional.js (data publik pengumuman Kemdiktisaintek): 40 besar gabungan 2020–2026 ditambah PT di grafik 2025.
Sumber berurutan: gambar halaman Wikipedia → logo Wikidata (P154, berkas Commons) → situs resmi kampus (<img> logo / apple-touch-icon).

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

from PIL import Image, ImageDraw

AKAR = Path(__file__).resolve().parent.parent
KELUAR = AKAR / "assets" / "logo-pt"
UA = {"User-Agent": "DashboardPKM-logo/1.0 (skrip bangun situs statis; sekali jalan)"}
SINGKAT = {"Institut Pertanian Bogor": "IPB University"}
# gambar utama halaman Wikipedia yang ternyata foto kampus, bukan logo (diperiksa manual): pakai lencana inisial
TOLAK = {"001010", "001012", "001032", "001059"}
# lisensi tidak tercantum di halaman berkas (kemungkinan unggahan lokal tidak bebas): tidak dibundel di repo publik
TOLAK_LISENSI = {"001008", "121015", "061026"}
# hasil pemeriksaan visual lembar kontak: kode -> alasan (dilewati, memakai lencana inisial)
TOLAK_MANUAL = {
    "001018": "gambar situs berupa foto kampus", "041062": "gambar situs berupa foto kampus",
    "001027": "gambar situs bukan logo", "005020": "logo situs tidak terbaca pada ukuran kecil",
    "051007": "logo situs milik Kementerian Kesehatan, bukan PT", "061026": "gambar situs lencana akreditasi, bukan logo",
    "121015": "logo situs milik PT lain", "005012": "gambar situs lencana BLU, bukan logo",
    "051013": "logo situs hanya tulisan, tidak terbaca pada ukuran kecil",
}
# situs resmi bila Wikidata tidak mencantumkan P856
SITUS = {"001001": "https://ugm.ac.id/", "001002": "https://www.ui.ac.id/", "002003": "https://www.ipb.ac.id/"}
# logo yang dipilih manual setelah pemeriksaan visual: kode -> (url, keterangan sumber | lisensi)
URL_LOGO = {
    # gambar halaman Wikipedia yang tidak berlisensi bebas (disembunyikan API tanpa pilicense=any); dipakai sebagai penanda PT
    "051013": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_UAD.png?width=256",
               "[File:Logo_UAD.png](https://id.wikipedia.org/wiki/File:Logo_UAD.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "005023": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Politeknik_Negeri_Malang.png?width=256",
               "[File:Logo_Politeknik_Negeri_Malang.png](https://id.wikipedia.org/wiki/File:Logo_Politeknik_Negeri_Malang.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "001029": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Universitas_Halu_Oleo.png?width=256",
               "[File:Logo_Universitas_Halu_Oleo.png](https://id.wikipedia.org/wiki/File:Logo_Universitas_Halu_Oleo.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "061019": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Ump-logo.png?width=256",
               "[File:Ump-logo.png](https://id.wikipedia.org/wiki/File:Ump-logo.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "061026": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo-Universitas-Muhammadiyah-Semarang.png?width=256",
               "[File:Logo-Universitas-Muhammadiyah-Semarang.png](https://id.wikipedia.org/wiki/File:Logo-Universitas-Muhammadiyah-Semarang.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "005020": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Polipangkep.png?width=256",
               "[File:Logo_Polipangkep.png](https://id.wikipedia.org/wiki/File:Logo_Polipangkep.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "001018": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Emblem_of_Cenderawasih_University.svg?width=256",
               "[File:Emblem_of_Cenderawasih_University.svg](https://id.wikipedia.org/wiki/File:Emblem_of_Cenderawasih_University.svg) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "111033": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Emblem_of_Universitas_Muhammadiyah_sampit.png?width=256",
               "[File:Emblem_of_Universitas_Muhammadiyah_sampit.png](https://id.wikipedia.org/wiki/File:Emblem_of_Universitas_Muhammadiyah_sampit.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "001012": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_unsrat.png?width=256",
               "[File:Logo_unsrat.png](https://id.wikipedia.org/wiki/File:Logo_unsrat.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "005012": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Politeknik_UPG.png?width=256",
               "[File:Logo_Politeknik_UPG.png](https://id.wikipedia.org/wiki/File:Logo_Politeknik_UPG.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "121015": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Universitas_Halmahera.png?width=256",
               "[File:Universitas_Halmahera.png](https://id.wikipedia.org/wiki/File:Universitas_Halmahera.png) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "061008": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_resmi_UMS.svg?width=256",
               "[File:Logo_resmi_UMS.svg](https://id.wikipedia.org/wiki/File:Logo_resmi_UMS.svg) | merek milik kampus (lisensi: lihat halaman berkas)", (11, 0, 99, 92)),
    "051001": ("https://id.wikipedia.org/wiki/Special:Redirect/file/UII_LOGO.svg?width=256",
               "[File:UII_LOGO.svg](https://id.wikipedia.org/wiki/File:UII_LOGO.svg) | merek milik kampus (lisensi: lihat halaman berkas)", "kiri"),
    "005004": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Politeknik_Negeri_Bandung.svg?width=256",
               "[File:Logo_Politeknik_Negeri_Bandung.svg](https://id.wikipedia.org/wiki/File:Logo_Politeknik_Negeri_Bandung.svg) | merek milik kampus (lisensi: lihat halaman berkas)"),
    "001007": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Lambang_Universitas_Padjadjaran.svg?width=256",
               "[File:Lambang Universitas Padjadjaran.svg](https://id.wikipedia.org/wiki/File:Lambang_Universitas_Padjadjaran.svg) | merek milik kampus (fair use)"),
    "001034": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Almamater_UPI.svg?width=256",
               "[File:Logo Almamater UPI.svg](https://id.wikipedia.org/wiki/File:Logo_Almamater_UPI.svg) | merek milik kampus (fair use)"),
    "001036": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Universitas_Negeri_Makassar.png?width=256",
               "[File:Logo Universitas Negeri Makassar.png](https://id.wikipedia.org/wiki/File:Logo_Universitas_Negeri_Makassar.png) | merek milik kampus (fair use)"),
    "071024": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_UMM.svg?width=256",
               "[File:Logo UMM.svg](https://id.wikipedia.org/wiki/File:Logo_UMM.svg) | merek milik kampus (CC0 menurut halaman berkas)"),
    "001010": ("https://en.wikipedia.org/wiki/Special:Redirect/file/Lambung_Mangkurat_University_emblem.png?width=256",
               "[File:Lambung Mangkurat University emblem.png](https://en.wikipedia.org/wiki/File:Lambung_Mangkurat_University_emblem.png) | merek milik kampus (fair use)"),
    "005018": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_PENS.png?width=256",
               "[File:Logo PENS.png](https://id.wikipedia.org/wiki/File:Logo_PENS.png) | merek milik kampus (lihat halaman berkas)"),
    "051007": ("https://id.wikipedia.org/wiki/Special:Redirect/file/UMY_Logo.png?width=256",
               "[File:UMY Logo.png](https://id.wikipedia.org/wiki/File:UMY_Logo.png) | merek milik kampus (CC BY 3.0 menurut halaman berkas)"),
    "091069": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Logo_Unimbone.png?width=256",
               "[File:Logo Unimbone.png](https://id.wikipedia.org/wiki/File:Logo_Unimbone.png) | merek milik kampus (CC0 menurut halaman berkas)"),
    "001022": ("https://id.wikipedia.org/wiki/Special:Redirect/file/Lambang_Universitas_Tanjungpura.png?width=256",
               "[File:Lambang Universitas Tanjungpura.png](https://id.wikipedia.org/wiki/File:Lambang_Universitas_Tanjungpura.png) | merek milik kampus (lihat halaman berkas)"),
    "001024": ("https://upr.ac.id/wp-content/uploads/2023/05/Logo-Header-3.png",
               "situs resmi [upr.ac.id](https://upr.ac.id) | logo resmi kampus (merek milik kampus)", "kiri"),
    "001061": ("https://www.upnvj.ac.id/id/files/thumb/de546d9109d385b22e7cdc3eda9f90be/310/80.html",
               "situs resmi [www.upnvj.ac.id](https://www.upnvj.ac.id) | logo resmi kampus (merek milik kampus)", "kiri"),
    "001023": ("https://upload.wikimedia.org/wikipedia/commons/6/69/Logo-UNSOED.png",
               "[File:Logo-UNSOED.png](https://commons.wikimedia.org/wiki/File:Logo-UNSOED.png) | CC BY-SA 4.0"),
    "001001": ("https://commons.wikimedia.org/wiki/Special:Redirect/file/Universitas_Gadjah_Mada_emblem.svg?width=256",
               "[File:Universitas Gadjah Mada emblem.svg](https://commons.wikimedia.org/wiki/File:Universitas_Gadjah_Mada_emblem.svg) | lambang kampus (lisensi: lihat halaman berkas)"),
    "002002": ("https://en.wikipedia.org/wiki/Special:Redirect/file/Sepuluh_Nopember_Institute_of_Technology_Logo.png?width=256",
               "[File:Sepuluh Nopember Institute of Technology Logo.png](https://en.wikipedia.org/wiki/File:Sepuluh_Nopember_Institute_of_Technology_Logo.png) | lambang kampus (lisensi: lihat halaman berkas)"),
    "001002": ("https://upload.wikimedia.org/wikipedia/id/thumb/0/0f/Makara_of_Universitas_Indonesia.svg/330px-Makara_of_Universitas_Indonesia.svg.png",
               "[Berkas:Makara of Universitas Indonesia.svg](https://id.wikipedia.org/wiki/Berkas:Makara_of_Universitas_Indonesia.svg) | DU-PemerintahIndonesia"),
    "001027": ("https://uns.ac.id/id/wp-content/uploads/2023/06/cropped-logo-uns-biru-1-300x300.png",
               "situs resmi [uns.ac.id](https://uns.ac.id/id/) | logo resmi kampus (merek milik kampus)"),
}
TANPA_UNDUH = "--tanpa-unduh" in sys.argv
ULANG = {k for a in sys.argv if a.startswith("--ulang=") for k in a[8:].split(",")}  # kode PT yang diunduh ulang walau sudah ada
MANUAL = AKAR / "local" / "logo-pt"  # folder logo manual (gitignored)  # bangun ulang SUMBER.md dan logoPt.js dari cache saja


def norm(s):
    return re.sub(r"\s+", " ", str(s or "")).strip()


def kode6(v):
    t = re.sub(r"\D", "", str(int(v)) if isinstance(v, float) else str(v or ""))
    return t.zfill(6) if t else ""


def baca_nasional():
    t = (AKAR / "data" / "nasional.js").read_text(encoding="utf-8")
    return json.loads(t[t.index("= ") + 2:t.rindex(";")])


def daftar_pt(n_teratas=40):
    """40 besar gabungan 2020–2026 (pendanaan + insentif + 3×PIMNAS + 5×skor medali), ditambah PT yang tampil di grafik 2025
    (30 besar pendanaan, 20 besar insentif, semua peraih medali)."""
    d = baca_nasional()
    nama = {k: v["nama"] for k, v in d["pt"].items()}
    skor = {}
    for th in d["tahun"].values():
        for j, w in (("pendanaan", 1), ("insentif", 1), ("pimnas", 3)):
            for k, v in (th.get(j) or {}).items():
                if k in nama:
                    skor[k] = skor.get(k, 0) + w * v["total"]
        for k, v in (th.get("medali") or {}).items():
            if k in nama:
                skor[k] = skor.get(k, 0) + 5 * v["skor"]
    pilih = {k: nama[k] for k in sorted(skor, key=lambda k: -skor[k])[:n_teratas]}
    t25 = d["tahun"].get("2025", {})
    for j, n in (("pendanaan", 30), ("insentif", 20)):
        for k in sorted(t25.get(j) or {}, key=lambda k: -t25[j][k]["total"])[:n]:
            if k in nama:
                pilih[k] = nama[k]
    for k in URL_LOGO:
        if k in nama:
            pilih[k] = nama[k]
    for k in (t25.get("medali") or {}):
        if k in nama:
            pilih[k] = nama[k]
    nama_ke_kode = {}
    for k, v in d["pt"].items():
        for n in [v["nama"], *v.get("alias", [])]:
            nama_ke_kode[norm(n)] = k
    return pilih, nama_ke_kode, sorted(skor, key=lambda k: -skor[k])[:n_teratas]


def ambil(url):
    if url.startswith("file:"):
        return Path(urllib.request.url2pathname(urllib.parse.urlparse(url).path)).read_bytes()
    return ambil_web(url)


def ambil_web(url):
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
            d = api(wiki, action="query", titles=judul, redirects=1, prop="pageimages", piprop="original|name", pilicense="any")  # termasuk logo yang tidak berlisensi bebas
            p = (d.get("query", {}).get("pages") or [{}])[0]
            if p.get("missing") or "original" not in p:
                continue
            berkas = p["pageimage"]
            ii = api(wiki, action="query", titles=f"File:{berkas}", prop="imageinfo", iiprop="url|extmetadata")
            info = ((ii.get("query", {}).get("pages") or [{}])[0].get("imageinfo") or [{}])[0]
            lis = norm(re.sub("<[^>]+>", "", (info.get("extmetadata", {}).get("LicenseShortName", {}) or {}).get("value", "")))
            return {"url": p["original"]["source"], "halaman": info.get("descriptionurl", ""), "lisensi": lis or "tidak tercantum", "wiki": wiki, "judul": p.get("title")}
    return None


def wikidata(nama):
    """Item Wikidata dari halaman Wikipedia PT: logo (P154) dan situs resmi (P856)."""
    for wiki in ("id", "en"):
        for judul in (SINGKAT.get(nama, nama), nama):
            d = api(wiki, action="query", titles=judul, redirects=1, prop="pageprops", ppprop="wikibase_item")
            p = (d.get("query", {}).get("pages") or [{}])[0]
            q = (p.get("pageprops") or {}).get("wikibase_item")
            if not q:
                continue
            e = json.loads(ambil(f"https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids={q}"))["entities"][q]["claims"]
            nilai = lambda pid: [c["mainsnak"].get("datavalue", {}).get("value") for c in e.get(pid, []) if c["mainsnak"].get("datavalue")]
            return {"logo": nilai("P154"), "situs": nilai("P856"), "q": q}
    return {"logo": [], "situs": [], "q": None}


def logo_commons(berkas):
    """URL PNG (render Wikimedia) dan lisensi untuk berkas Commons."""
    d = json.loads(ambil("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "query", "format": "json", "formatversion": 2, "titles": f"File:{berkas}", "prop": "imageinfo",
         "iiprop": "url|extmetadata", "iiurlwidth": 256})))
    info = ((d.get("query", {}).get("pages") or [{}])[0].get("imageinfo") or [{}])[0]
    lis = norm(re.sub("<[^>]+>", "", (info.get("extmetadata", {}).get("LicenseShortName", {}) or {}).get("value", "")))
    return {"url": info.get("thumburl") or info.get("url"), "halaman": info.get("descriptionurl", ""), "lisensi": lis or "tidak tercantum", "judul": f"File:{berkas}"}


POLA_LOGO = re.compile(r"""<(?:img|link)\b[^>]*>""", re.I)


def logo_situs(situs):
    """Logo dari situs resmi kampus: <img> ber-'logo' (src/class/alt/id) di halaman utama, lalu apple-touch-icon. SVG dilewati."""
    html = ambil(situs).decode("utf-8", "ignore")
    calon = []
    for tag in POLA_LOGO.findall(html):
        src = re.search(r"""(?:src|href)\s*=\s*["']([^"']+)""", tag, re.I)
        if not src:
            continue
        u = urllib.parse.urljoin(situs, src.group(1).strip())
        if u.lower().split("?")[0].endswith(".svg") or u.startswith("data:"):
            continue
        t = tag.lower()
        if t.startswith("<img") and "logo" in t:
            calon.append((0, u))
        elif t.startswith("<link") and "apple-touch-icon" in t:
            calon.append((1, u))
    return [u for _, u in sorted(calon)]


def lambang_kiri(im):
    """Kotak gugus gambar paling kiri: kolom terisi (alfa > 40 dan tidak putih) sampai celah kosong >= 3% lebar."""
    w, h = im.size
    px = im.load()
    isi = [any(px[x, y][3] > 40 and sum(px[x, y][:3]) < 720 for y in range(h)) for x in range(w)]
    x0 = next((x for x in range(w) if isi[x]), 0)
    celah, x1 = 0, w
    for x in range(x0, w):
        celah = 0 if isi[x] else celah + 1
        if celah >= max(3, w * 0.03):
            x1 = x - celah + 1
            break
    ys = [y for y in range(h) if any(px[x, y][3] > 40 and sum(px[x, y][:3]) < 720 for x in range(x0, x1))]
    return (x0, min(ys, default=0), x1, max(ys, default=h - 1) + 1)


def hapus_latar(im):
    """Latar polos terang (mis. dari JPG) dibuat transparan: hanya yang tersambung ke tepi gambar, putih di dalam lambang tetap."""
    w, h = im.size
    sudut = [im.getpixel(p) for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))]
    if min(s[3] for s in sudut) < 250 or min(min(s[:3]) for s in sudut) < 235:
        return im  # sudah transparan, atau latarnya memang berwarna
    tepi = Image.new("RGB", (w + 2, h + 2), sudut[0][:3])  # bingkai 1 piksel menyambungkan semua sisi latar
    tepi.paste(im.convert("RGB"), (1, 1))
    tanda = (255, 0, 255)
    ImageDraw.floodfill(tepi, (0, 0), tanda, thresh=60)
    alfa = Image.new("L", (w, h), 255)
    alfa.putdata([0 if p == tanda else 255 for p in tepi.crop((1, 1, w + 1, h + 1)).getdata()])
    hasil = im.copy()
    hasil.putalpha(alfa)
    return hasil


def unduh_png(url, tujuan, potong=None):
    data = ambil(url)
    if url.lower().endswith(".svg"):
        raise ValueError("SVG (tidak diubah)")
    im = Image.open(io.BytesIO(data)).convert("RGBA")
    if potong == "kiri":  # logo lebar "lambang + tulisan": ambil gugus gambar paling kiri (sampai kolom kosong pertama)
        im = im.crop(lambang_kiri(im))
    elif potong:  # (kiri, atas, kanan, bawah) dalam piksel: ambil lambang saja dari logo lebar
        im = im.crop(potong)
    im = hapus_latar(im)
    im = im.crop(im.getbbox())
    im.thumbnail((64, 64), Image.LANCZOS)
    kanvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    kanvas.paste(im, ((64 - im.width) // 2, (64 - im.height) // 2), im)
    kanvas.save(tujuan, optimize=True)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    KELUAR.mkdir(parents=True, exist_ok=True)
    pilih, nama_ke_kode, teratas = daftar_pt()
    print(f"{len(pilih)} PT dicari")
    berhasil, gagal, sumber = {}, [], []
    cache_f = KELUAR / "indeks.json"
    cache = json.loads(cache_f.read_text(encoding="utf-8")) if cache_f.exists() else {}
    for kode, nama in sorted(pilih.items(), key=lambda x: x[1]):
        manual = MANUAL / f"{kode}.png"
        if manual.exists():  # logo yang disimpan pengurus sendiri dari situs resmi kampus (local/logo-pt/<kode>.png, tidak masuk repo)
            unduh_png(manual.resolve().as_uri(), KELUAR / f"{kode}.png")
            berhasil[kode] = nama
            sumber.append(f"| {nama} | `{kode}.png` | disimpan manual dari situs resmi kampus | logo resmi kampus (merek milik kampus) |")
            continue
        if kode in URL_LOGO and cache.get(f"url:{kode}") != URL_LOGO[kode][0]:  # logo pilihan manual (diunduh juga dengan --tanpa-unduh)
            url, asal, *potong = URL_LOGO[kode]
            try:
                unduh_png(url, KELUAR / f"{kode}.png", potong[0] if potong else None)
                berhasil[kode] = nama
                sumber.append(f"| {nama} | `{kode}.png` | {asal} |")
                cache[kode] = sumber[-1]
                cache[f"url:{kode}"] = url
                cache_f.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
                continue
            except Exception as e:  # noqa: BLE001
                print("  manual gagal:", nama, str(e)[:60])
        if kode in cache and (KELUAR / f"{kode}.png").exists() and kode not in ULANG and (kode not in TOLAK_MANUAL or kode in URL_LOGO):  # sudah terunduh: lanjutkan dari jalan sebelumnya
            berhasil[kode] = nama
            sumber.append(cache[kode])
            continue
        if kode in TOLAK_MANUAL and kode not in URL_LOGO:
            (KELUAR / f"{kode}.png").unlink(missing_ok=True)
            gagal.append((nama, TOLAK_MANUAL[kode]))
            continue
        if TANPA_UNDUH and kode not in ULANG:
            gagal.append((nama, "tidak ada logo di Wikipedia/Wikidata maupun situs resmi yang bisa diambil"))
            continue
        alasan, wd = [], {}
        for cara in ("wikipedia", "wikidata", "situs"):
            try:
                if cara == "wikipedia":
                    if kode in TOLAK or kode in TOLAK_LISENSI:
                        continue  # gambar halaman Wikipedia bukan logo / lisensi tidak jelas
                    info = cari_logo(nama)
                    if not info:
                        alasan.append("wikipedia: tidak ada gambar"); continue
                    url = info["url"]
                    if url.lower().endswith(".svg"):  # pakai versi PNG yang dirender Wikimedia
                        b = url.rsplit("/", 1)[1]
                        url = url.replace("/commons/", "/commons/thumb/").replace(f"/{info['wiki']}/", f"/{info['wiki']}/thumb/") + f"/256px-{b}.png"
                    asal = f"[{info['judul']}]({info['halaman']}) | {info['lisensi']}"
                    urls = [url]
                elif cara == "wikidata":
                    wd = wikidata(nama)
                    kandidat = [logo_commons(b) for b in wd["logo"][:1]]
                    urls = [k["url"] for k in kandidat if k["url"]]
                    if not urls:
                        alasan.append("wikidata: tanpa P154"); continue
                    asal = f"[{kandidat[0]['judul']}]({kandidat[0]['halaman']}) (Wikidata {wd['q']}) | {kandidat[0]['lisensi']}"
                else:
                    situs = SITUS.get(kode) or (wd.get("situs") or [None])[0]
                    if not situs:
                        alasan.append("situs resmi tidak diketahui"); continue
                    urls = logo_situs(situs)[:3]
                    if not urls:
                        alasan.append(f"{situs}: tidak ada <img> logo"); continue
                    asal = f"situs resmi [{urllib.parse.urlparse(situs).netloc}]({situs}) | logo resmi kampus (merek milik kampus)"
                for u in urls:
                    try:
                        unduh_png(u, KELUAR / f"{kode}.png")
                        break
                    except Exception as e:  # noqa: BLE001
                        alasan.append(f"{cara}: {str(e)[:40]}")
                else:
                    continue
                berhasil[kode] = nama
                sumber.append(f"| {nama} | `{kode}.png` | {asal} |")
                cache[kode] = sumber[-1]
                cache_f.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
                break
            except Exception as e:  # noqa: BLE001
                alasan.append(f"{cara}: {str(e)[:60]}")
        else:
            gagal.append((nama, "; ".join(alasan)))
    (KELUAR / "SUMBER.md").write_text(
        "# Sumber logo perguruan tinggi\n\nDiunduh dari Wikipedia/Wikimedia Commons dengan `tools/unduh_logo_pt.py`, diubah ke PNG 64×64.\n"
        "Logo adalah merek milik perguruan tinggi masing-masing dan dipakai hanya untuk menandai perguruan tinggi di grafik; sebagian tidak berlisensi bebas. Perguruan tinggi yang keberatan logonya dipakai dapat meminta penghapusan.\n"
        "Untuk berkas berlisensi CC BY-SA, penulis dan syarat lisensi tercantum di halaman berkas yang ditautkan; versi 64×64 di sini adalah turunan dengan lisensi yang sama.\n"
        "Berkas berstatus \"DU-PemerintahIndonesia\" adalah lambang lembaga pemerintah menurut halaman berkasnya.\n\n"
        "| Perguruan tinggi | Berkas | Sumber | Lisensi (menurut halaman berkas) |\n|---|---|---|---|\n" + "\n".join(sumber) + "\n\n"
        + ("PT tanpa logo (memakai lencana inisial):\n\n" + "\n".join(f"- {n} ({a})" for n, a in gagal) + "\n" if gagal else ""), encoding="utf-8", newline="\n")
    alias = {n.lower(): k for n, k in nama_ke_kode.items() if k in berhasil}
    (AKAR / "js" / "data" / "logoPt.js").write_text(
        "// DIBUAT OTOMATIS oleh tools/unduh_logo_pt.py. Kode PT -> berkas logo, dan nama PT (huruf kecil) -> kode PT.\n"
        f"export const LOGO_PT = {json.dumps({k: f'assets/logo-pt/{k}.png' for k in sorted(berhasil)}, ensure_ascii=False, indent=0)};\n"
        f"export const NAMA_KE_KODE = {json.dumps(dict(sorted(alias.items())), ensure_ascii=False, indent=0)};\n", encoding="utf-8", newline="\n")
    print(f"berhasil {len(berhasil)}, gagal {len(gagal)}; 40 teratas berlogo: {sum(k in berhasil for k in teratas)}/{len(teratas)}")
    lembar_kontak(sorted(berhasil), pilih)
    for n, a in gagal:
        print("  gagal:", n, "-", a)


def lembar_kontak(kode, nama):
    """Lembar kontak untuk pemeriksaan visual (di luar repo: folder .superpowers/)."""
    from PIL import ImageDraw
    kol = 8
    im = Image.new("RGB", (kol * 150, ((len(kode) + kol - 1) // kol) * 110), "white")
    dr = ImageDraw.Draw(im)
    for i, k in enumerate(kode):
        x, y = (i % kol) * 150, (i // kol) * 110
        lg = Image.open(KELUAR / f"{k}.png").convert("RGBA")
        im.paste(lg, (x + 43, y + 6), lg)
        dr.text((x + 4, y + 74), k, fill="black")
        dr.text((x + 4, y + 88), nama.get(k, "")[:24], fill="black")
    tujuan = AKAR / ".superpowers" / "logo-kontak.png"
    tujuan.parent.mkdir(exist_ok=True)
    im.save(tujuan)
    print("lembar kontak:", tujuan)


if __name__ == "__main__":
    main()
