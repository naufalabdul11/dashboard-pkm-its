"""LOKAL: pastikan tidak ada data pribadi asli yang ikut ke repositori.

Pakai:  python -I tools/cek_privasi.py

Mengumpulkan dari seluruh file asli (local/config.json: folder_asli dan pdf_asli):
nama orang (kolom nama/ketua/dosen/pengusul), NRP/NIM/NIDN/NUPTK dan nomor HP (deret >= 8 digit), email,
dan judul proposal (>= 6 kata). Lalu mencarinya di setiap file yang dilacak git, termasuk teks di dalam
xlsx/pdf demo/. Hanya JUMLAH temuan per jenis yang dicetak, bukan datanya. Keluar 1 bila ada temuan.

Nama yang seluruh katanya berasal dari kosakata generator data sintetis (tools/buat_data_sintetis.py) dianggap
kebetulan sama, bukan kebocoran: generator tidak pernah membaca data asli. Jumlahnya tetap dilaporkan.
"""
import json
import re
import subprocess
import sys
import warnings
from pathlib import Path

import openpyxl
import pymupdf

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "tools"))
import buat_data_sintetis as sintetis  # noqa: E402

KATA = re.compile(r"[0-9a-z]+")
# kolom berisi nama ORANG (bukan "Nama HMD", "Departemen Ketua", "NIM Ketua", dst.)
KOLOM_NAMA = re.compile(r"^(nama( lengkap| ketua( tim)?| anggota| dosen( pembimbing)?| reviewer| pengisi| mahasiswa)?|ketua( tim)?|pengusul|"
                        r"dosen pembimbing|pembimbing( utama)?|reviewer|anggota)$", re.I)
KOLOM_JUDUL = re.compile(r"judul", re.I)


def norm(s):
    return KATA.findall(str(s).lower())


GELAR = set("dr drs dra ir prof s t si sc m mt st msc phd pd kom ak se sh mm ssi ssos spd mpd ds dipl eng rer nat mars mba ".split())
UMUM = set("nama ketua tim dosen pembimbing review reviewer mahasiswa isian identitas anggota pkm departemen universitas institut "
           "contoh data sudah belum submit disetujui diproses status bidang judul nilai catatan total jumlah lampiran daftar".split())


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


def kumpulkan_asli(cfg):
    domain = kata_domain()
    nama, angka, email, judul = set(), set(), set(), set()
    berkas = sorted(Path(cfg["folder_asli"]).rglob("*.xlsx"))
    for f in berkas:
        try:
            wb = openpyxl.load_workbook(f, read_only=True, data_only=True)
        except Exception:
            continue
        for ws in wb.worksheets:
            baris = list(ws.iter_rows(values_only=True))
            kol_nama, kol_judul = set(), set()
            for r in baris[:4]:
                for i, c in enumerate(r or ()):
                    if isinstance(c, str) and KOLOM_NAMA.match(c.strip()):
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
    for p in cfg.get("pdf_asli", {}).values():
        if Path(p).exists():
            with pymupdf.open(p) as d:
                for hal in d:
                    t = hal.get_text()
                    angka.update(re.findall(r"\d{10,}", t))
                    email.update(x.lower() for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t))
    return nama, angka, email, judul, len(berkas)


def teks_repo():
    """(nama file, teks) untuk setiap file yang dilacak git; xlsx/pdf diekstrak teksnya."""
    daftar = subprocess.run(["git", "ls-files", "-z"], cwd=AKAR, capture_output=True, text=True, check=True).stdout.split("\0")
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
            continue  # gambar = tangkapan layar data contoh; data-contoh.js = base64 dari berkas demo/ yang diperiksa sendiri
        else:
            yield nama, f.read_text(encoding="utf-8", errors="replace")


# Pengecualian eksplisit (bukan data pribadi pihak lain):
# - total dana ITS skema pendanaan 2025 (angka agregat dari pengumuman publik);
# - nama penulis sendiri (LICENSE / identitas commit), diambil dari `git config user.name`.
IZIN_ANGKA = {"320060000"}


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
    temuan = {"nama": 0, "angka": 0, "email": 0, "judul": 0}
    kebetulan = 0
    per_file = {}
    for f, t in teks_repo():
        kata = norm(t)
        ngram = {" ".join(kata[i:i + n]) for n in range(2, 7) for i in range(len(kata) - n + 1)}
        # nominal uang bulat (kelipatan 100.000) dan angka nol bukan data pribadi
        digit = {x for x in re.findall(r"\d{8,}", t) if int(x) % 100_000}
        em = {x.lower() for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t)}
        hit_nama = (nama & ngram) - izin_nama
        sintetis_saja = {x for x in hit_nama if all(w in kosakata for w in x.split())}
        kebetulan += len(sintetis_saja)
        hasil = {"nama": len(hit_nama - sintetis_saja), "angka": len((digit & angka) - IZIN_ANGKA), "email": len(em & email), "judul": len(judul & ngram)}
        for k, v in hasil.items():
            temuan[k] += v
        if any(hasil.values()):
            per_file[f] = hasil
    print(f"temuan di repositori: {temuan}")
    print(f"nama sintetis yang kebetulan sama dengan nama asli (bukan kebocoran): {kebetulan}")
    for f, h in per_file.items():
        print(f"  {f}: {h}")
    return 1 if any(temuan.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
