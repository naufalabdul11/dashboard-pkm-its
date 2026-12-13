"""Membuat js/data/rujukan.js (departemen -> fakultas -> HMD) dari sheet "Data HMD".

Hanya kolom organisasi (FAKULTAS, DEPARTEMEN, HMD) yang dibaca; tidak ada data pribadi.
Nama departemen utama mengikuti penamaan SIM Puspresnas (tanpa awalan "Departemen ").
Lalu memeriksa nama departemen ketua di Laporan Review 2025 yang belum terpetakan.

Pakai:  python -I tools/buat_rujukan.py
"""
import json
import re
import sys
import warnings
from pathlib import Path

import openpyxl

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "local" / "config.json").read_text(encoding="utf-8"))
ASLI = Path(CFG["folder_asli"])

# nama prodi di sheet "Data HMD" -> nama departemen versi SIM Puspresnas
NAMA_SIM = {
    "Sains Aktuaria": "Aktuaria",
    "Sains Analitik dan Instrumentasi Kimia": None,  # bagian HIMKA, tidak muncul terpisah di SIM
    "Desain Produk Industri": "Desain Produk",
    "Teknik Material": "Teknik Material dan Metalurgi",
    "Teknologi Rekayasa Otomasi": "Teknik Elektro Otomasi",
    "Teknologi Rekayasa Kimia Industri": "Teknik Kimia Industri",
    "Teknologi Rekayasa Instrumentasi": "Teknik Instrumentasi",
}
VOKASI_SIPIL = "Teknik Infrastruktur Sipil"  # S.Tr. Teknik Sipil (HMDS)
# nama prodi di tabel "Kode Prodi" (kode NRP) -> departemen; hanya yang induknya jelas.
# Prodi baru (mis. Sains Data, Bisnis Digital) sengaja tidak ditebak: tampil "Tidak dikenal" sampai diisi.
ALIAS_PRODI = {
    "Teknik Elektro Otomasi": ["S.Tr. Teknik Rekayasa Otomasi"],
    "Teknik Kimia Industri": ["S.Tr. Teknik Rekayasa Kimia Industri"],
    "Teknik Instrumentasi": ["S.Tr. Teknik Rekayasa Instrumentasi"],
    "Teknik Mesin Industri": ["S.Tr. Teknik Rekayasa Manufaktur", "S.Tr. Teknik Rekayasa Konversi Energi"],
    "Teknik Infrastruktur Sipil": ["S.Tr. Teknologi Rekayasa Pengelolaan dan Pemeliharaan Bangunan Sipil",
                                   "S.Tr. Teknologi Rekayasa Kontruksi Bangunan Air"],
    "Teknik Sistem dan Industri": ["S1 Teknik Industri"],
    "Kimia": ["S1 Sains Analitik dan Instrumentasi Kimia"],
    # prodi baru 2023-2025, departemen induk menurut situs resmi ITS (dicek 13 Des 2026)
    "Statistika Bisnis": ["S.Tr. Analitika Logistik Terapan"],
    "Sistem Informasi": ["S1 Inovasi Digital"],
    "Statistika": ["S1 Sains Data"],
    "Teknik Informatika": ["S1 Rekayasa Perangkat Lunak", "S1 Rekayasa Kecerdasan Artifisial"],
    "Manajemen Bisnis": ["S1 Bisnis Digital"],
    "Teknik Mesin": ["S1 Rekayasa Keselamatan Proses"],
    "Studi Pembangunan": ["S1 Sains Komunikasi"],
    "Biologi": ["S1 Bioteknologi"],
    "Teknik Geomatika": ["S1 Teknik Pertambangan"],
}


def norm(s):
    return re.sub(r"\s+", " ", str(s or "")).strip()


# kode fakultas = julukan resmi ITS (FKK dikenal sebagai MEDICS)
JULUKAN_FAKULTAS = {"FKK": "MEDICS"}


def baca_rujukan():
    wb = openpyxl.load_workbook(ASLI / "Link Rekap HMD.xlsx", read_only=True, data_only=True)
    rows = list(wb["Data HMD"].iter_rows(values_only=True))
    h = [norm(c) for c in rows[0]]
    i_fak, i_dep, i_hmd = h.index("FAKULTAS"), h.index("DEPARTEMEN"), h.index("HMD")
    hasil, fakultas = [], None
    for r in rows[1:]:
        if norm(r[i_fak]):
            fakultas = JULUKAN_FAKULTAS.get(norm(r[i_fak]), norm(r[i_fak]))
        dep, hmd = norm(r[i_dep]), norm(r[i_hmd])
        if not dep or not hmd:
            continue
        vokasi = dep.startswith("S.Tr.")
        dep = re.sub(r"^(S1|S-1|S\.Tr\.)\s+", "", dep)
        if dep == "Teknologi Kedokteran dan Kedokteran":
            bagian = ["Teknologi Kedokteran", "Kedokteran"]
        else:
            bagian = re.split(r"\s+dan\s+S1\s+", dep)
        for b in bagian:
            if vokasi and b == "Teknik Sipil":
                nama, alias = VOKASI_SIPIL, ["S.Tr. Teknik Sipil"]
            elif b in NAMA_SIM:
                if NAMA_SIM[b] is None:
                    continue
                nama, alias = NAMA_SIM[b], [b]
            else:
                nama, alias = b, []
            hasil.append({"departemen": nama, "fakultas": fakultas, "hmd": hmd, "alias": alias})
    for r in hasil:
        r["alias"] = r["alias"] + [a for a in ALIAS_PRODI.get(r["departemen"], []) if a not in r["alias"]]
    return hasil


def dept_review():
    wb = openpyxl.load_workbook(ASLI / "1. Fase 1 (Liga PKM ITS)" / "BISMILLAH INI BENAR.xlsx", read_only=True, data_only=True)
    rows = list(wb["Data Review PKM"].iter_rows(values_only=True))
    h0 = [norm(c) for c in rows[0]]
    c_judul, c_dep = h0.index("Tim/Judul"), h0.index("Mahasiswa") + 2
    return sorted({norm(r[c_dep]) for r in rows[2:] if r and norm(r[c_judul]) and norm(r[c_dep])})


def baca_kode_nrp():
    """Kode NRP (4 digit awal) -> prodi, dari sheet "Kode Prodi" (informasi organisasi)."""
    wb = openpyxl.load_workbook(ASLI / "Lampiran Berita Acara PKM 2025.xlsx", read_only=True, data_only=True)
    rows = list(wb["Kode Prodi"].iter_rows(values_only=True))
    h = [norm(c) for c in rows[0]]
    i_kode = h.index("Kode NRP")
    i_prodi = len(h) - 1 - h[::-1].index("Prodi")  # kolom "Prodi" setelah "Kode NRP"
    hasil = {}
    for r in rows[1:]:
        if r and len(r) > i_prodi and r[i_kode]:
            k = str(int(r[i_kode])) if isinstance(r[i_kode], (int, float)) else norm(r[i_kode])
            hasil.setdefault(k, norm(r[i_prodi]))
    return [{"kode": k, "prodi": v} for k, v in sorted(hasil.items())]


def kunci(s):
    return re.sub(r"^departemen\s+", "", norm(s).lower())


def main():
    rujukan = baca_rujukan()
    js = ("// Dibuat oleh tools/buat_rujukan.py dari sheet \"Data HMD\" (informasi organisasi, bukan data pribadi).\n"
          "// Boleh diedit manual bila ada departemen/HMD baru.\n"
          "export const RUJUKAN = " + json.dumps(rujukan, ensure_ascii=False, indent=2) + ";\n")
    (ROOT / "js" / "data").mkdir(parents=True, exist_ok=True)
    (ROOT / "js" / "data" / "rujukan.js").write_text(js, encoding="utf-8", newline="\n")
    kode_nrp = baca_kode_nrp()
    (ROOT / "js" / "data" / "kodeNrp.js").write_text(
        "// Dibuat oleh tools/buat_rujukan.py dari sheet \"Kode Prodi\" (4 digit awal NRP -> prodi; informasi organisasi).\n"
        "export const KODE_NRP = " + json.dumps(kode_nrp, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8", newline="\n")
    dikenal = {kunci(r["departemen"]) for r in rujukan} | {kunci(a) for r in rujukan for a in r["alias"]}
    belum = [d for d in dept_review() if kunci(d) not in dikenal]
    print(f"rujukan: {len(rujukan)} departemen, {len({r['hmd'] for r in rujukan})} HMD, "
          f"{len({r['fakultas'] for r in rujukan})} fakultas")
    print(f"belum terpetakan: {len(belum)}", belum)
    tanpa = [k for k in kode_nrp if kunci(k["prodi"]) not in dikenal and kunci(re.sub(r"^(S1|S-1|S2|S3|D3|D4|S\.Tr\.)\s+", "", k["prodi"])) not in dikenal]
    print(f"kode NRP: {len(kode_nrp)}, prodi tanpa departemen (dibiarkan 'Tidak dikenal'): {[k['prodi'] for k in tanpa]}")
    return 0 if not belum else 1


if __name__ == "__main__":
    sys.exit(main())
