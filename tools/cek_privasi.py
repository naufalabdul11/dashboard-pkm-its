"""LOKAL: pastikan tidak ada data pribadi asli yang ikut ke repositori.

Pakai:  python -I tools/cek_privasi.py

Mengumpulkan dari seluruh file asli (local/config.json: folder_asli dan pdf_asli):
nama orang (kolom nama/ketua/dosen/pengusul), NRP/NIM/NIDN/NUPTK dan nomor HP (deret >= 8 digit), email,
dan judul proposal (>= 6 kata). Nama satu kata tidak diperiksa (terlalu banyak kata umum yang sama). Lalu mencarinya di setiap file yang dilacak git, termasuk teks di dalam
xlsx/pdf demo/. Hanya JUMLAH temuan per jenis yang dicetak, bukan datanya. Keluar 1 bila ada temuan.

Nama yang seluruh katanya berasal dari kosakata generator data sintetis (tools/buat_data_sintetis.py) dianggap
kebetulan sama, bukan kebocoran: generator tidak pernah membaca data asli. Jumlahnya tetap dilaporkan.
"""
import html
import json
import os
import re
import subprocess
import sys
import warnings
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import openpyxl
import pymupdf

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "tools"))
import buat_data_sintetis as sintetis  # noqa: E402

KATA = re.compile(r"[0-9a-z]+")
# kolom berisi nama ORANG ("Nama Anggota 1", "Dosen Pendamping"), bukan "Nama HMD", "Departemen Ketua", "NIM Ketua", dst.
KOLOM_ORANG = re.compile(r"\b(nama|ketua|anggota|dosen|pendamping|pembimbing|pengusul|reviewer|pengisi)\b", re.I)
KOLOM_BUKAN = re.compile(r"\b(hmd|tim|pt|perguruan|prodi|departemen|bidang|nim|nrp|nidn|nuptk|kode|kegiatan|judul|fakultas|lomba|"
                         r"file|sheet|jumlah|total|status|nilai|no|hp|telepon|email|jabatan)\b", re.I)


def kolom_nama(header):
    h = str(header).strip()
    return bool(KOLOM_ORANG.search(h)) and not (KOLOM_BUKAN.search(h) and not re.fullmatch(r"(?i)ketua tim", h))


KOLOM_JUDUL = re.compile(r"judul", re.I)


def norm(s):
    return KATA.findall(str(s).lower())


GELAR = set("dr drs dra ir prof s t si sc m mt st msc phd pd kom ak se sh mm ssi ssos spd mpd ds dipl eng rer nat mars mba ".split())
UMUM = set("nama ketua tim dosen pembimbing review reviewer mahasiswa isian identitas anggota pkm departemen universitas institut "
           "contoh data sudah belum submit disetujui diproses status bidang judul nilai catatan total jumlah lampiran daftar "
           "tidak ada harap melengkapi luaran biaya proposal google form tahapan pelaksanaan kegiatan".split())


def jalur(f):
    """Path Windows > 260 karakter perlu awalan \\?\\ supaya bisa dibuka."""
    t = str(Path(f).resolve())
    return "\\\\?\\" + t if len(t) >= 250 and sys.platform == "win32" and not t.startswith("\\\\?\\") else t


def kata_domain():
    """Kata nama departemen, prodi, fakultas, HMD, dan bidang (bukan nama orang)."""
    w = set(UMUM)
    for r in sintetis.data_js("rujukan"):
        for x in [r["departemen"], r["fakultas"], r["hmd"], *r.get("alias", [])]:
            w.update(norm(x))
    for k in sintetis.data_js("kodeNrp"):
        w.update(norm(k["prodi"]))
    for _, n, _, _ in sintetis.BIDANG:
        w.update(norm(n))
    return w


def calon_nama(teks, domain):
    kk = [w for w in norm(teks) if w not in GELAR and not w.isdigit()]
    if 2 <= len(kk) <= 5 and not any(w in domain for w in kk):
        return " ".join(kk)
    return None


def baca_asli(tugas):
    """Satu berkas asli -> (kepala, nama, angka, email, judul), atau None bila tidak terbaca. Dijalankan di proses terpisah."""
    f, domain = Path(tugas[0]), tugas[1]
    warnings.filterwarnings("ignore")
    kepala, nama, angka, email, judul = set(), set(), set(), set(), set()
    try:
        if f.suffix.lower() == ".csv":
            import csv
            with open(jalur(f), encoding="utf-8-sig", errors="replace", newline="") as h:
                lembar = [list(csv.reader(h))]
        else:
            # ekspor SIM menulis dimensi sheet yang salah: reset_dimensions membuat mode hemat memori membaca semua baris
            wb = openpyxl.load_workbook(jalur(f), read_only=True, data_only=True)
            for ws in wb.worksheets:
                ws.reset_dimensions()
            lembar = [list(ws.iter_rows(values_only=True)) for ws in wb.worksheets]
            # alamat tautan (hyperlink) tidak ikut terbaca di mode hemat memori, padahal bisa memuat nomor HP atau email
            with zipfile.ZipFile(jalur(f)) as z:
                for n in z.namelist():
                    if re.fullmatch(r"xl/worksheets/_rels/.+\.rels", n):
                        t = html.unescape(z.read(n).decode("utf-8", "replace"))
                        angka.update(re.findall(r"\d{8,}", t))
                        email.update(x.lower() for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t))
    except Exception:
        return None
    for baris in lembar:
        for r in baris[:1]:  # teks baris judul kolom (mis. pertanyaan Google Form) bukan data pribadi
            for c in r or ():
                if isinstance(c, str):
                    kepala.add(" ".join(norm(c)[:6]))
                    kepala.add(" ".join(norm(c)))
        kol_nama, kol_judul = set(), set()
        for r in baris[:10]:  # sama dengan batas pencarian header di aplikasi
            for i, c in enumerate(r or ()):
                if isinstance(c, str) and kolom_nama(c):
                    kol_nama.add(i)
                if isinstance(c, str) and KOLOM_JUDUL.search(c):
                    kol_judul.add(i)
        for r in baris:
            for i, c in enumerate(r or ()):
                if c is None:
                    continue
                if isinstance(c, (int, float)) and c == int(c) and abs(c) >= 10_000_000:
                    angka.add(str(int(c)))
                    continue
                s = str(c)
                angka.update(re.findall(r"\d{8,}", s))
                email.update(x.lower() for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", s))
                k = norm(s)
                if i in kol_nama:
                    for bagian in re.split(r"[\n;/]| - ", s):
                        n = calon_nama(bagian.split(",")[0], domain)
                        if n:
                            nama.add(n)
                if i in kol_judul and len(k) >= 6:
                    judul.add(" ".join(k[:6]))
    return kepala, nama, angka, email, judul


def kumpulkan_asli(cfg):
    domain = kata_domain()
    kepala = set()
    nama, angka, email, judul = set(), set(), set(), set()
    akar = Path(cfg["folder_asli"])
    berkas = sorted(list(akar.rglob("*.xlsx")) + list(akar.rglob("*.xlsm")) + list(akar.rglob("*.csv")))
    # ekspor asli lain yang terdaftar untuk rekonsiliasi lokal (mis. unduhan SIM terbaru di Downloads)
    for kunci, v in cfg.get("berkas_asli", {}).items():
        if not str(v).lower().endswith((".xlsx", ".csv")):
            continue
        if os.path.exists(jalur(v)):
            berkas.append(Path(v))
        else:
            print(f"PERINGATAN: berkas_asli '{kunci}' tidak ditemukan dan TIDAK ikut diperiksa.")
    tak_terbaca = [f.name for f in akar.rglob("*") if f.suffix.lower() in (".xls", ".xlsb", ".ods")]
    # berkas terbesar lebih dulu supaya beban antarproses merata; 6 proses agar memori laptop tetap longgar
    urut = sorted(berkas, key=lambda f: -os.stat(jalur(f)).st_size)
    with ProcessPoolExecutor(6) as ex:
        for f, h in zip(urut, ex.map(baca_asli, [(str(f), domain) for f in urut])):
            if h is None:
                tak_terbaca.append(f.name)
                continue
            for kumpulan, baru in zip((kepala, nama, angka, email, judul), h):
                kumpulan |= baru
    for p in cfg.get("pdf_asli", {}).values():
        if Path(p).exists():
            with pymupdf.open(p) as d:
                for hal in d:
                    t = hal.get_text()
                    angka.update(re.findall(r"\d{10,}", t))
                    email.update(x.lower() for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t))
    nama -= kepala
    judul -= kepala
    if tak_terbaca:
        print(f"PERINGATAN: {len(tak_terbaca)} berkas asli tidak bisa dibaca dan TIDAK ikut diperiksa.")
    return nama, angka, email, judul, len(berkas) - len([x for x in tak_terbaca if x.endswith((".xlsx", ".xlsm", ".csv"))])


def berkas_demo_sama():
    """data-contoh.js harus berisi base64 yang identik dengan berkas di demo/ (yang diperiksa langsung)."""
    import base64
    t = (AKAR / "demo" / "data-contoh.js").read_text(encoding="utf-8")
    berkas = json.loads(t[t.index("["):t.rindex("]") + 1])
    return all(base64.b64decode(b["base64"]) == (AKAR / "demo" / b["nama"]).read_bytes() for b in berkas)


def teks_repo():
    """(nama file, teks) untuk setiap file yang dilacak git; xlsx/pdf diekstrak teksnya."""
    # file yang dilacak git DAN file baru yang belum di-add (kecuali yang diabaikan .gitignore)
    daftar = subprocess.run(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=AKAR,
                            capture_output=True, text=True, check=True).stdout.split("\0")
    for nama in filter(None, daftar):
        f = AKAR / nama
        if not f.exists():
            continue
        if f.suffix == ".xlsx":
            wb = openpyxl.load_workbook(f, read_only=True, data_only=True)
            yield nama, "\n".join(" | ".join("" if c is None else str(int(c) if isinstance(c, float) and c == int(c) else c) for c in r)
                                  for ws in wb.worksheets for r in ws.iter_rows(values_only=True))
        elif f.suffix == ".pdf":
            with pymupdf.open(f) as d:
                yield nama, "\n".join(h.get_text() for h in d)
        elif f.suffix in (".png", ".jpg", ".ico") or nama.endswith("data-contoh.js"):
            continue  # gambar = tangkapan layar data contoh; data-contoh.js diverifikasi sama dengan demo/ (berkas_demo_sama)
        else:
            yield nama, f.read_text(encoding="utf-8", errors="replace")


# Pengecualian eksplisit (bukan data pribadi pihak lain):
# - total dana ITS skema pendanaan 2025 (angka agregat dari pengumuman publik);
# - nama penulis sendiri (LICENSE / identitas commit), diambil dari `git config user.name`.
IZIN_ANGKA = {"320060000"}


BERKAS_LEMBAGA = ("data/nasional.js", "data/sumber/", "assets/logo-pt/", "js/data/logoPt.js", "tools/unduh_logo_pt.py", "tools/spek_nasional.py")


def nama_lembaga():
    """Potongan 2–6 kata dari nama PT resmi di data/nasional.js (data publik): bukan nama orang."""
    f = AKAR / "data" / "nasional.js"
    if not f.exists():
        return set()
    t = f.read_text(encoding="utf-8")
    d = json.loads(t[t.index("= ") + 2:t.rindex(";")])
    hasil = set()
    for v in d["pt"].values():
        for n in [v["nama"], *v.get("alias", [])]:
            k = norm(n)
            hasil |= {" ".join(k[i:i + m]) for m in range(2, 7) for i in range(len(k) - m + 1)}
    for th in d["tahun"].values():  # PT tanpa kode: kuncinya "NAMA:<nama resmi>"
        for j in ("pendanaan", "insentif", "pimnas"):
            for kode in (th.get(j) or {}):
                if kode.startswith("NAMA:") and re.match(r"(Universitas|Institut|Politeknik|Sekolah Tinggi|Akademi|STIKES|STKIP|IKIP|AMIK)\b", kode[5:]):
                    k = norm(kode[5:])
                    hasil |= {" ".join(k[i:i + m]) for m in range(2, 7) for i in range(len(k) - m + 1)}
    return hasil


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    penulis = subprocess.run(["git", "config", "user.name"], cwd=AKAR, capture_output=True, text=True).stdout.strip()
    kp = norm(penulis)
    izin_nama = {" ".join(kp[i:j]) for i in range(len(kp)) for j in range(i + 2, len(kp) + 1)}  # nama penulis dan potongannya
    warnings.filterwarnings("ignore")
    cfg = json.loads((AKAR / "local" / "config.json").read_text(encoding="utf-8"))
    nama, angka, email, judul, n_berkas = kumpulkan_asli(cfg)
    print(f"data asli: {n_berkas} xlsx + {len(cfg.get('pdf_asli', {}))} pdf -> {len(nama)} nama, {len(angka)} angka >= 8 digit, "
          f"{len(email)} email, {len(judul)} judul")
    kosakata = {w.lower() for w in sintetis.DEPAN + sintetis.BELAKANG}
    izin_pt = nama_lembaga()  # nama orang yang menjadi bagian nama perguruan tinggi (Universitas Ahmad Dahlan, dst.)
    temuan = {"nama": 0, "angka": 0, "email": 0, "judul": 0}
    kebetulan = 0
    per_file = {}
    for f, t in teks_repo():
        kata = norm(t)
        ngram = {" ".join(kata[i:i + n]) for n in range(2, 7) for i in range(len(kata) - n + 1)}
        # nominal uang bulat (kelipatan 100.000) dan angka nol bukan data pribadi
        digit = {x for x in re.findall(r"\d{8,}", t) if int(x) % 100_000}
        em = {x.lower() for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t)}
        # potongan alamat web ("en wikipedia org") bukan nama orang
        # nama lembaga hanya dimaafkan di berkas data nasional dan logo PT, bukan di seluruh repo
        izin_berkas = izin_pt if any(str(f).replace("\\", "/").startswith(p) for p in BERKAS_LEMBAGA) else set()
        hit_nama = {x for x in (nama & ngram) - izin_nama - izin_berkas if not set(x.split()) & {'org', 'com', 'www', 'http', 'https', 'wikipedia', 'wp', 'ac'}}
        sintetis_saja = {x for x in hit_nama if all(w in kosakata for w in x.split())}
        kebetulan += len(sintetis_saja)
        hasil = {"nama": len(hit_nama - sintetis_saja), "angka": len((digit & angka) - IZIN_ANGKA), "email": len(em & email), "judul": len(judul & ngram)}
        for k, v in hasil.items():
            temuan[k] += v
        if any(hasil.values()):
            per_file[f] = hasil
    if not berkas_demo_sama():
        print("✘ demo/data-contoh.js tidak sama dengan berkas di demo/ — jalankan ulang tools/buat_data_sintetis.py")
        temuan["demo"] = 1
    print(f"temuan di repositori: {temuan}")
    print(f"nama sintetis yang kebetulan sama dengan nama asli (bukan kebocoran): {kebetulan}")
    for f, h in per_file.items():
        print(f"  {f}: {h}")
    return 1 if any(temuan.values()) else 0


def _uji():
    """Uji mandiri tanpa data asli: python tools/cek_privasi.py --uji"""
    ya = ["Nama", "Nama Ketua", "Nama Anggota 1", "Anggota 2", "Dosen Pendamping", "Nama Dosen Pendamping", "Ketua Tim", "Pengusul", "Reviewer 1"]
    tidak = ["Nama HMD", "Departemen Ketua", "NIM Ketua", "Nama Tim", "Perguruan Tinggi", "Nama Prodi", "Judul", "NIDN Dosen", "Kode PT"]
    salah = [h for h in ya if not kolom_nama(h)] + [h for h in tidak if kolom_nama(h)]
    assert not salah, f"kolom_nama keliru untuk: {salah}"
    assert berkas_demo_sama(), "isi data-contoh.js tidak sama dengan berkas demo/"
    print("uji mandiri lulus")


if __name__ == "__main__":
    if "--uji" in sys.argv:
        _uji()
        sys.exit(0)
    sys.exit(main())
