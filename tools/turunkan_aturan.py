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
BERKAS_REVIEW = FASE1 / "BISMILLAH INI BENAR.xlsx"  # versi final (keputusan pemilik 13 Des 2026)
BERKAS_CALON = FASE1 / "Data Mentah Pengumuman Calon Penerima Akun Simbelmawa.xlsx"
FASE2 = Path(CFG["folder_asli"]) / "2. Fase 2 (Pendanaan)"
FASE3 = Path(CFG["folder_asli"]) / "3. Fase 3 (PIMNAS 38)"
KODE_KITA = "002002"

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
    ix = {k: h.index(k) for k in ("ID Tim", "Judul Luaran", "Bidang Kompetisi", "Nama Ketua")}
    out = []
    for r in it:
        if not r or all(norm_teks(c) == "" for c in r):
            continue
        asli = norm_teks(r[ix["Bidang Kompetisi"]])
        out.append({"id": r[ix["ID Tim"]], "judul": r[ix["Judul Luaran"]], "bidangAsli": asli, "kode": norm_bidang(asli),
                    "ketua": norm_teks(r[ix["Nama Ketua"]])})
    return out, wb


GRUP = ["Bidang", "Tim/Judul", "Status Upload", "Mahasiswa", "Dosen", "Review Mahasiswa", "Review Dosen", "Nilai Rata-rata", "ID Tim"]


def peta_kolom(h0, h1):
    """Sama dengan petaKolom() di js/core/review.js: grup dari baris 0, subjudul dari baris 1."""
    awal = sorted((h0.index(g), g) for g in GRUP if g in h0)
    peta = {}
    for n, (i, g) in enumerate(awal):
        akhir = awal[n + 1][0] if n + 1 < len(awal) else i + 1
        peta[g] = {"": i}
        for c in range(i, akhir):
            sub = norm_teks(h1[c]) if c < len(h1) else ""
            if sub and sub not in peta[g]:
                peta[g][sub] = c
    return peta


def baca_review():
    wb = openpyxl.load_workbook(BERKAS_REVIEW, read_only=True, data_only=True)
    R = list(wb["Data Review PKM"].iter_rows(values_only=True))
    peta = peta_kolom([norm_teks(c) for c in R[0]], list(R[1]))
    sel = lambda r, g, sub="": r[peta[g][sub]] if sub in peta.get(g, {}) and peta[g][sub] < len(r) else None
    tim, sudah, cur = [], set(), None
    for r in R[2:]:
        if r is None or all(norm_teks(c) == "" for c in r):
            continue
        if norm_teks(sel(r, "Tim/Judul")) != "":
            i = norm_teks(sel(r, "ID Tim"))
            if i in sudah:
                cur = None
                continue
            sudah.add(i)
            cur = {"id": i, "rata": angka(sel(r, "Nilai Rata-rata")), "status": norm_teks(sel(r, "Status Upload")).upper(),
                   "dept_ketua": None, "rev": []}
            tim.append(cur)
        if cur is None:
            continue
        if cur["dept_ketua"] is None and (norm_teks(sel(r, "Mahasiswa", "NRP")) or norm_teks(sel(r, "Mahasiswa", "Nama"))):
            cur["dept_ketua"] = norm_teks(sel(r, "Mahasiswa", "Departemen"))
        nama, nilai = norm_teks(sel(r, "Review Dosen", "Nama")), angka(sel(r, "Review Dosen", "Nilai"))
        if nama or nilai is not None:
            cur["rev"].append((nama, nilai))
    for t in tim:
        t["dept_ketua"] = t["dept_ketua"] or ""
    return tim, wb


def baca_calon():
    wb = openpyxl.load_workbook(BERKAS_CALON, read_only=True, data_only=True)
    R = list(wb["Lampiran 1"].iter_rows(values_only=True))
    wajib = ["Bidang PKM", "Judul PKM", "Nama Ketua", "Departemen Ketua"]
    iH = next(i for i, r in enumerate(R[:15]) if r and all(w in [norm_teks(c) for c in r] for w in wajib))
    h = [norm_teks(c) for c in R[iH]]
    ix = {w: h.index(w) for w in wajib}
    out = []
    for r in R[iH + 1:]:
        if not r or all(norm_teks(c) == "" for c in r) or not norm_teks(r[ix["Judul PKM"]]):
            continue
        out.append({"judul": r[ix["Judul PKM"]], "kode": norm_bidang(r[ix["Bidang PKM"]]), "ketua": norm_teks(r[ix["Nama Ketua"]])})
    return out


def cocokkan_calon(calon, bersih):
    """Sama dengan cocokkanCalon() di js/core/calonAkun.js."""
    k1, k2, k3 = collections.defaultdict(list), collections.defaultdict(list), collections.defaultdict(list)
    for t in bersih:
        k1[(norm_judul(t["judul"]), t["kode"])].append(t)
        k2[norm_judul(t["judul"])].append(t)
        k3[(t["ketua"].lower(), t["kode"])].append(t)
    terpakai, hasil, cocok = set(), collections.Counter(), set()
    cara = (("judulBidang", lambda c: k1[(norm_judul(c["judul"]), c["kode"])]),
            ("judul", lambda c: k2[norm_judul(c["judul"])]),
            ("ketuaBidang", lambda c: k3[(c["ketua"].lower(), c["kode"])] if c["ketua"] else []))
    for nama, kandidat in cara:  # tiap tahap untuk semua calon dulu (sama dengan JS)
        for i, c in enumerate(calon):
            if i in cocok:
                continue
            t = next((t for t in kandidat(c) if id(t) not in terpakai), None)
            if t is not None:
                terpakai.add(id(t))
                cocok.add(i)
                hasil[nama] += 1
    tak = len(calon) - len(cocok)
    return {"judulBidang": hasil["judulBidang"], "judul": hasil["judul"], "ketuaBidang": hasil["ketuaBidang"]}, tak


def kode_pt(v):
    if v is None or norm_teks(v) == "":
        return ""
    if isinstance(v, (int, float)):
        return str(int(v)).zfill(6)
    return norm_teks(v).zfill(6)


def peringkat(nilai_per_pt, kode):
    """Peringkat kompetisi (1,2,2,4) menurut nilai menurun; hanya PT dengan nilai > 0."""
    ada = {k: v for k, v in nilai_per_pt.items() if v > 0}
    if kode not in ada:
        return {"peringkat": None, "dari": len(ada), "nilai": 0}
    return {"peringkat": 1 + sum(1 for v in ada.values() if v > ada[kode]), "dari": len(ada), "nilai": ada[kode]}


def acuan_pdf():
    def isi(v):
        a = angka(v) if not isinstance(v, str) else angka(v.replace(".", ""))
        return int(a) if a else 0
    # --- pendanaan (manual dari PDF Lampiran 1 & daftar ITS)
    wb = openpyxl.load_workbook(FASE2 / "Rekap Pendanaan.xlsx", read_only=True, data_only=True)
    R = list(wb["1. Rekap Semua Dikti"].iter_rows(values_only=True))
    h = [norm_teks(c) for c in R[0][:15]]
    BID = ["K", "KC", "KI", "PI", "PM", "RE", "RSH", "VGK"]
    pt = {}
    for r in R[1:]:
        if r and isinstance(r[0], (int, float)):
            k = kode_pt(r[h.index("Kode PT")])
            pt[k] = {"perBidang": {b: isi(r[h.index(b)]) for b in BID}, "total": isi(r[h.index("Judul")]), "dana": isi(r[h.index("Pendanaan")])}
    its = pt.get(KODE_KITA, {"perBidang": {}, "total": 0, "dana": 0})
    ri = list(wb["2. Rekap ITS"].iter_rows(values_only=True))
    hi = [norm_teks(c) for c in ri[0]]
    rows_its = [r for r in ri[1:] if r and isinstance(r[0], (int, float))]
    pend = {
        "jumlahPT": len(pt), "its": its,
        "peringkatTotal": peringkat({k: v["total"] for k, v in pt.items()}, KODE_KITA),
        "peringkatPerBidang": {b: peringkat({k: v["perBidang"][b] for k, v in pt.items()}, KODE_KITA) for b in BID},
        "nimIts": sorted(norm_teks(r[hi.index("NIM")]).split(".")[0] for r in rows_its),
        "deptIts": dict(collections.Counter(norm_teks(r[hi.index("Departemen")]) for r in rows_its)),
        # NIM -> departemen menurut olahan manual (hanya di local/acuan.json, tidak di-commit)
        "deptPerNim": {norm_teks(r[hi.index("NIM")]).split(".")[0]: norm_teks(r[hi.index("Departemen")]) for r in rows_its},
    }
    # --- insentif
    wb = openpyxl.load_workbook(FASE2 / "Rekap Insentif.xlsx", read_only=True, data_only=True)
    R = list(wb["Sheet1"].iter_rows(values_only=True))
    ins = {}
    for r in R[3:]:
        if r and isinstance(r[0], (int, float)):
            ins[kode_pt(r[1])] = {"AI": isi(r[3]), "GFT": isi(r[4]), "total": isi(r[5]), "dana": isi(r[6])}
    ri = list(wb["Rekap ITS"].iter_rows(values_only=True))
    hi = [norm_teks(c) for c in ri[0]]
    rows_its = [r for r in ri[1:] if r and isinstance(r[0], (int, float))]
    insentif = {
        "jumlahPT": len(ins), "its": ins.get(KODE_KITA),
        "peringkatTotal": peringkat({k: v["total"] for k, v in ins.items()}, KODE_KITA),
        "peringkatPerBidang": {b: peringkat({k: v[b] for k, v in ins.items()}, KODE_KITA) for b in ("AI", "GFT")},
        "nimIts": sorted(norm_teks(r[hi.index("NIM Ketua")]).split(".")[0] for r in rows_its),
    }
    # --- PIMNAS (hanya ITS tersedia di olahan manual)
    wb = openpyxl.load_workbook(FASE3 / "Rekap PIMNAS 38.xlsx", read_only=True, data_only=True)
    R = list(wb["Rekap Tim PIMNAS 38"].iter_rows(values_only=True))
    judul = {}
    for r in R[1:]:
        if r and norm_teks(r[5]):
            judul.setdefault(norm_judul(r[5]), norm_bidang(r[0]))
    pimnas = {"jumlahJudulIts": len(judul), "perBidangIts": dict(collections.Counter(judul.values()))}
    return {"pendanaan": pend, "insentif": insentif, "pimnas": pimnas}


def acuan_simbel():
    """Acuan tahap 4 (Simbelmawa) dari salinan manual 2025. Hanya angka + lokasi sel (untuk simulasi tempelan)."""
    wb = openpyxl.load_workbook(FASE1 / "Tracking Tim Upload Simbelmawa.xlsx", read_only=True, data_only=True)
    R = list(wb["Rekap"].iter_rows(values_only=True))
    rekap = {}
    for r in R[1:]:
        if r and isinstance(r[0], (int, float)):
            rekap[norm_bidang(r[1])] = {"usulan": int(r[2]), "isian": int(r[3]), "unggah": int(r[4]),
                                        "validasiDosen": int(r[5]), "validasiPimpinan": int(r[6])}
    per_sheet = {}
    for sh in wb.sheetnames:
        if not sh.startswith("PKM-"):
            continue
        rows = list(wb[sh].iter_rows(values_only=True))
        per_sheet[norm_bidang(sh)] = sum(1 for r in rows[1:] if r and len(r) > 1 and norm_teks(r[1]) and norm_teks(r[1]) != "Pengusul")
    wl = openpyxl.load_workbook(Path(CFG["folder_asli"]) / "Lampiran Berita Acara PKM 2025.xlsx", read_only=True, data_only=True)
    R = list(wl["Sheet21"].iter_rows(values_only=True))
    tim = [r for r in R if r and len(r) > 12 and norm_teks(r[5]) and norm_teks(r[10]) not in ("", "Status Submit")]
    snap = {"tim": len(tim),
            "submit": dict(collections.Counter(norm_teks(r[10]) for r in tim)),
            "dosen": dict(collections.Counter(norm_teks(r[11]) for r in tim)),
            "pimpinan": dict(collections.Counter(norm_teks(r[12]) for r in tim)),
            "isianLengkap": sum(1 for r in tim if norm_teks(r[7]).startswith("Isian identitas sudah lengkap"))}
    wm = openpyxl.load_workbook(FASE1 / "Monitoring Upload Simbel.xlsx", read_only=True, data_only=True)
    R = list(wm["Validasi"].iter_rows(values_only=True))
    lap = [r for r in R[1:] if r and norm_teks(r[1])]
    laporan = {"tim": len(lap), **dict(collections.Counter(norm_teks(r[5]) for r in lap))}
    return {"rekapFinal": rekap, "perSheet": per_sheet, "totalFinal": sum(v["usulan"] for v in rekap.values()),
            "snapshot21": snap, "laporanAkhir": laporan,
            "sumber": {"tracking": "1. Fase 1 (Liga PKM ITS)/Tracking Tim Upload Simbelmawa.xlsx", "trackingKolom": [0, 10],
                       "sheet21": "Lampiran Berita Acara PKM 2025.xlsx", "sheet21Kolom": [4, 14],
                       "laporan": "1. Fase 1 (Liga PKM ITS)/Monitoring Upload Simbel.xlsx", "laporanKolom": [0, 6]}}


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
    daftar_review, wb_review = baca_review()
    for t in daftar_review:
        review.setdefault(t["id"], t)  # blok pertama per ID
    id_bersih = {t["id"] for t in bersih}
    rv = [review[i] for i in id_bersih if i in review]
    bernilai = [t for t in rv if (t["rata"] or 0) > 0]
    minimal300 = [t for t in bernilai if t["rata"] >= 300]

    per_kode = collections.Counter(t["kode"] or "?" for t in bersih)
    per_dept = collections.Counter(review[t["id"]]["dept_ketua"] if t["id"] in review else "" for t in bersih)

    # --- tahap 2: review, selisih, ranking (hanya tim bersih) ---
    tugas = sudah_r = tanpa_rev = belum_unggah = 0
    dosen = set()
    selisih100 = 0
    for t in bersih:
        rv_t = review.get(t["id"])
        revs = rv_t["rev"] if rv_t else []
        if not revs:
            tanpa_rev += 1
        for nama, nilai in revs:
            tugas += 1
            dosen.add(nama)
            if (nilai or 0) > 0:
                sudah_r += 1
            elif rv_t["status"] != "SUDAH":
                belum_unggah += 1
        vals = [n for _, n in revs if n and n > 0]
        if len(vals) >= 2 and max(vals) - min(vals) > 100:
            selisih100 += 1
    per_bidang_nilai = collections.defaultdict(list)
    for t in bersih:
        rv_t = review.get(t["id"])
        if t["kode"] and rv_t and (rv_t["rata"] or 0) > 0:
            per_bidang_nilai[t["kode"]].append((rv_t["rata"], t["id"]))
    peringkat1 = {k: sorted(i for v, i in L if v == max(x for x, _ in L)) for k, L in per_bidang_nilai.items()}
    calon = baca_calon()
    calon_cocok, calon_tak = cocokkan_calon(calon, bersih)

    # pembanding informatif dari olahan manual
    def jumlah_status(sh, kolom="STATUS"):
        rows = list(wb_review[sh].iter_rows(values_only=True))
        i = [norm_teks(c) for c in rows[0]].index(kolom)
        return dict(collections.Counter(norm_teks(r[i]) for r in rows[1:] if r and len(r) > i and norm_teks(r[i])))

    acuan = {
        "sumber": {"daftar": BERKAS_DAFTAR.name, "review": BERKAS_REVIEW.name, "calon": BERKAS_CALON.name},
        "tugasReview": tugas,
        "sudahReview": sudah_r,
        "timTanpaReviewer": tanpa_rev,
        "belumUnggah": belum_unggah,
        "belumDinilai": len(bersih) - len(bernilai),
        "jumlahDosen": len(dosen),
        "selisihLebih100": selisih100,
        "peringkat1PerBidang": dict(sorted(peringkat1.items())),
        "bernilaiPerBidang": {k: len(v) for k, v in sorted(per_bidang_nilai.items())},
        "calonAkun": len(calon),
        "calonCocok": calon_cocok,
        "calonTakCocok": calon_tak,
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
    acuan["pdf"] = acuan_pdf()
    acuan["simbel"] = acuan_simbel()
    acuan["sumber"]["pdf"] = {k: Path(v).name for k, v in CFG.get("pdf_asli", {}).items()}
    (ROOT / "local" / "acuan.json").write_text(json.dumps(acuan, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"pendaftar={acuan['pendaftar']} setelahUjiCoba={acuan['setelahUjiCoba']} "
          f"setelahDuplikat={acuan['setelahDuplikat']} bernilai={acuan['bernilai']} minimal300={acuan['minimal300']}")
    print(f"uji coba cocok manual: {uji_ok} | duplikat: {len(id_dup)} (manual {len(manual_dup)}, "
          f"tambahan {len(tambahan)}, terlewat {len(terlewat)})")
    print(f"tim bersih tanpa data review: {len(id_bersih - set(review))} | nilai 0/kosong: {len(rv) - len(bernilai)}")
    print(f"calonAkun={len(calon)} cocok={calon_cocok} takCocok={calon_tak}")
    print(f"review: tugas={tugas} sudah={sudah_r} belumUnggah={belum_unggah} timTanpaReviewer={tanpa_rev} dosen={len(dosen)} selisih>100={selisih100}")
    a = acuan["pdf"]
    print(f"pendanaan PT={a['pendanaan']['jumlahPT']} ITS={a['pendanaan']['its']['total']} dana={a['pendanaan']['its']['dana']} "
          f"peringkat={a['pendanaan']['peringkatTotal']} perBidang={a['pendanaan']['its']['perBidang']} nim={len(a['pendanaan']['nimIts'])}")
    print(f"insentif PT={a['insentif']['jumlahPT']} ITS={a['insentif']['its']} peringkat={a['insentif']['peringkatTotal']} nim={len(a['insentif']['nimIts'])}")
    print(f"pimnas ITS={a['pimnas']['jumlahJudulIts']} perBidang={a['pimnas']['perBidangIts']}")
    sb = acuan["simbel"]
    print(f"simbel final={sb['totalFinal']} rekap={ {k: v['usulan'] for k, v in sb['rekapFinal'].items()} } perSheet={sb['perSheet']}")
    print(f"snapshot21 tim={sb['snapshot21']['tim']} submit={sb['snapshot21']['submit']} lengkap={sb['snapshot21']['isianLengkap']} dosen={sb['snapshot21']['dosen']}")
    print(f"laporanAkhir {sb['laporanAkhir']}")
    print(f"pembanding manual (semua tim, snapshot berbeda): Auk dah (2) {jumlah_status('Auk dah (2)')}")
    return 0 if uji_ok and not terlewat else 1


if __name__ == "__main__":
    sys.exit(main())
