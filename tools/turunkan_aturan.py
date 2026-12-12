"""Menghitung angka acuan 2025 dari data asli (LOKAL SAJA) dengan aturan di docs/aturan-2025.md.

Membaca folder data asli dari local/config.json dan menulis local/acuan.json
(hanya ID tim dan angka; tanpa nama, NRP, atau judul).

Pakai:  python -I tools/turunkan_aturan.py
"""
import collections
import json
import re
import sys
import warnings
from pathlib import Path

import openpyxl

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "local" / "config.json").read_text(encoding="utf-8"))
FASE1 = Path(CFG["folder_asli"]) / "1. Fase 1 (Liga PKM ITS)"
BERKAS_DAFTAR = FASE1 / "Rekap Pendaftar Liga PKM 2025.xlsx"
BERKAS_REVIEW = FASE1 / "RANKING LIGA.xlsx"

# --- aturan (harus identik dengan js/core) -------------------------------------
# \w di JS hanya ASCII; \s di keduanya mencakup spasi Unicode.
RE_UJI = re.compile(r"\s*test[A-Za-z0-9_]*(\s+[A-Za-z0-9_]+){0,2}\s*", re.IGNORECASE)

# port persis dari js/core/bidang.js
BIDANG_KUNCI = [("RE", "riset eksakta"), ("RSH", "riset sosial humaniora"), ("K", "kewirausahaan"),
                ("PM", "pengabdian"), ("PI", "penerapan"), ("KC", "karsa cipta"), ("KI", "karya inovatif"),
                ("VGK", "video gagasan"), ("GFT", "gagasan futuristik"), ("AI", "artikel ilmiah")]
KODE = {k for k, _ in BIDANG_KUNCI}


def norm_teks(s):
    return re.sub(r"\s+", " ", str(s if s is not None else "")).strip()


def norm_judul(s):
    return norm_teks(s).lower()


def norm_bidang(nama):
    t = norm_teks(nama)
    if not t:
        return None
    besar = t.upper()
    m = re.search(r"\[\s*PKM[-\s]?([A-Z]+)\s*\]", besar)
    if m and m.group(1) in KODE:
        return m.group(1)
    m = re.fullmatch(r"(?:PKM[-\s]?)?([A-Z]+)", besar)
    if m and m.group(1) in KODE:
        return m.group(1)
    kecil = t.lower()
    return next((k for k, kunci in BIDANG_KUNCI if kunci in kecil), None)


def uji_coba(judul):
    return RE_UJI.fullmatch(str(judul or "")) is not None


def angka(v):
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str):
        t = v.strip().replace(",", ".")
        try:
            return float(t)
        except ValueError:
            return None
    return None


# --- baca --------------------------------------------------------------------
def baca_data_tim():
    wb = openpyxl.load_workbook(BERKAS_DAFTAR, read_only=True, data_only=True)
    it = wb["Data Tim"].iter_rows(values_only=True)
    h = [norm_teks(c) for c in next(it)]
    ix = {k: h.index(k) for k in ("ID Tim", "Judul Luaran", "Bidang Kompetisi")}
    out = []
    for r in it:
        if not r or all(norm_teks(c) == "" for c in r):
            continue
        asli = norm_teks(r[ix["Bidang Kompetisi"]])
        out.append({"id": r[ix["ID Tim"]], "judul": r[ix["Judul Luaran"]], "bidangAsli": asli, "kode": norm_bidang(asli)})
    return out, wb


def baca_review():
    wb = openpyxl.load_workbook(BERKAS_REVIEW, read_only=True, data_only=True)
    R = list(wb["Data Review PKM"].iter_rows(values_only=True))
    h0 = [norm_teks(c) for c in R[0]]
    c_judul, c_dept, c_rata, c_id = h0.index("Tim/Judul"), h0.index("Mahasiswa") + 2, h0.index("Nilai Rata-rata"), h0.index("ID Tim")
    assert norm_teks(R[1][c_dept]) == "Departemen", "kolom departemen mahasiswa tidak di posisi yang diharapkan"
    tim, cur = [], None
    for r in R[2:]:
        if r is None:
            continue
        if norm_teks(r[c_judul]) != "":
            cur = {"id": r[c_id], "rata": angka(r[c_rata]), "dept_ketua": norm_teks(r[c_dept])}
            tim.append(cur)
    return tim


def main():
    mentah, wb = baca_data_tim()
    uji = [t for t in mentah if uji_coba(t["judul"])]
    tanpa_uji = [t for t in mentah if not uji_coba(t["judul"])]
    kelompok = collections.OrderedDict()
    for t in tanpa_uji:
        kelompok.setdefault((norm_judul(t["judul"]), t["kode"] or "?" + t["bidangAsli"]), []).append(t)
    duplikat = [t for g in kelompok.values() for t in g[1:]]
    id_dup = {t["id"] for t in duplikat}
    baris_dup = {id(t) for t in duplikat}  # per baris, sama seperti JS (ID ganda tidak ikut terbuang)
    bersih = [t for t in tanpa_uji if id(t) not in baris_dup]

    # bandingkan dengan olahan manual
    def ids(sh):
        it = wb[sh].iter_rows(values_only=True)
        next(it)
        return {r[0] for r in it if r and r[0]}
    manual_tanpa_uji, manual_bersih = ids("Hapus Test"), ids("Hapus Duplicate Judul dan Bidan")
    manual_dup = manual_tanpa_uji - manual_bersih
    uji_ok = {t["id"] for t in uji} == ({t["id"] for t in mentah} - manual_tanpa_uji)
    tambahan = sorted(id_dup - manual_dup)
    terlewat = sorted(manual_dup - id_dup)

    review = {}
    for t in baca_review():
        review.setdefault(t["id"], t)  # blok pertama per ID
    id_bersih = {t["id"] for t in bersih}
    rv = [review[i] for i in id_bersih if i in review]
    bernilai = [t for t in rv if (t["rata"] or 0) > 0]
    minimal300 = [t for t in bernilai if t["rata"] >= 300]

    per_kode = collections.Counter(t["kode"] or "?" for t in bersih)
    per_dept = collections.Counter(review[t["id"]]["dept_ketua"] if t["id"] in review else "" for t in bersih)

    acuan = {
        "sumber": {"daftar": BERKAS_DAFTAR.name, "review": BERKAS_REVIEW.name},
        "pendaftar": len(mentah),
        "setelahUjiCoba": len(tanpa_uji),
        "setelahDuplikat": len(bersih),
        "bernilai": len(bernilai),
        "minimal300": len(minimal300),
        "perKodeBidangBersih": dict(sorted(per_kode.items())),
        "perDepartemenKetuaBersih": dict(sorted(per_dept.items())),
        "idUjiCoba": sorted(t["id"] for t in uji),
        "idDuplikat": sorted(id_dup),
        "idDuplikatTambahanDibandingManual": tambahan,
        "idDuplikatManualTerlewat": terlewat,
        "manual2025": {"setelahUjiCoba": len(manual_tanpa_uji), "setelahDuplikat": len(manual_bersih)},
    }
    (ROOT / "local" / "acuan.json").write_text(json.dumps(acuan, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"pendaftar={acuan['pendaftar']} setelahUjiCoba={acuan['setelahUjiCoba']} "
          f"setelahDuplikat={acuan['setelahDuplikat']} bernilai={acuan['bernilai']} minimal300={acuan['minimal300']}")
    print(f"uji coba cocok manual: {uji_ok} | duplikat: {len(id_dup)} (manual {len(manual_dup)}, "
          f"tambahan {len(tambahan)}, terlewat {len(terlewat)})")
    print(f"tim bersih tanpa data review: {len(id_bersih - set(review))} | nilai 0/kosong: {len(rv) - len(bernilai)}")
    return 0 if uji_ok and not terlewat else 1


if __name__ == "__main__":
    sys.exit(main())
