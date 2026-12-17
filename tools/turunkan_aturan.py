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


def _data_js(nama):
    """Baca array JSON dari js/data/<nama>.js (tabel organisasi: kode prodi dan rujukan departemen)."""
    t = (Path(__file__).resolve().parent.parent / "js" / "data" / f"{nama}.js").read_text(encoding="utf-8")
    return json.loads(t[t.index("["):t.rindex("]") + 1])


def departemen_ketua(nrp, teks_sim):
    """Aturan (c2): departemen dari 4 digit awal NRP; teks SIM hanya cadangan. Mengembalikan nama departemen kanonik atau None."""
    ruj = _data_js("rujukan")
    kunci = lambda x: re.sub(r"^departemen\s+", "", norm_teks(x).lower())
    idx = {}
    for r in ruj:
        for n in [r["departemen"], *r.get("alias", [])]:
            idx.setdefault(kunci(n), r["departemen"])
    awal = norm_teks(nrp)[:4]
    prodi = next((k["prodi"] for k in _data_js("kodeNrp") if k["kode"] == awal), None)
    if prodi:
        d = idx.get(kunci(prodi)) or idx.get(kunci(re.sub(r"^(S1|S-1|S2|S3|D3|D4|S\.Tr\.)\s+", "", norm_teks(prodi), flags=re.I)))
        if d:
            return d
    return idx.get(kunci(teks_sim))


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
            nrp = sel(r, "Mahasiswa", "NRP")
            cur["nrp_ketua"] = str(int(nrp)) if isinstance(nrp, float) else norm_teks(nrp)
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


def acuan_penghargaan():
    """Acuan tahap 5 dari Pemenang Liga PKM.xlsx dan Rekap Nilai Simbelmawa.xlsx (angka, nama HMD, judul; NRP hanya kunci lokal)."""
    wb = openpyxl.load_workbook(FASE2 / "Pemenang Liga PKM.xlsx", read_only=True, data_only=True)
    R = [r for r in wb["Rekap All"].iter_rows(values_only=True) if r and any(c is not None for c in r)]
    medali, hmd, kat, skema = {}, {}, None, None
    TINGKAT = {"Setara Emas": 1, "Setara Perak": 2, "Setara Perunggu": 3}
    for i, r in enumerate(R):
        a, b = norm_teks(r[0]), norm_teks(r[1] if len(r) > 1 else "")
        if re.match(r"^PKM-[A-Z]+$", a):
            skema, kat = norm_bidang(a), "medali"
        elif a in TINGKAT and kat == "medali":
            medali.setdefault(skema, {})[TINGKAT[a]] = b
        elif re.search(r"(?i)terkontributif", a):
            kat = "terkontributif"
        elif re.search(r"(?i)terprogresif", a):
            kat = "terprogresif"
        elif re.search(r"(?i)mahasiswa terbanyak", a):
            kat = "mahasiswaTerbanyak"
        elif re.search(r"(?i)per skema", a):
            kat = "terbanyakSkemaK"
        elif re.search(r"(?i)keseluruhan", a):
            kat = "juaraUmum"
            nxt = [norm_teks(x[0]) for x in R[i + 1:i + 3]]
            hmd["juaraUmum"] = next((x for x in nxt if x and x != "Juara Umum"), None)
        elif re.search(r"(?i)dosen", a):
            kat = None
        elif kat in ("terkontributif", "terprogresif", "mahasiswaTerbanyak", "terbanyakSkemaK") and re.match(r"^\d", a) and b:
            hmd.setdefault(kat, []).append(b)
    T = list(wb["HMD Terprogresif"].iter_rows(values_only=True))
    angka_ = lambda v: angka(v) if not isinstance(v, str) else angka(re.sub(r"[^\d.,]", "", v.split()[0]) if v.split() else None)
    prog = {}
    for r in T[1:]:
        if r and r[0] and isinstance(r[15], (int, float)):
            prog[norm_teks(r[0])] = {"poin1": r[2], "poin2": r[4], "mahasiswa": angka_(r[5]), "mhsSimbel": angka_(r[6]), "mhsLiga": angka_(r[7]),
                                     "pengurus": angka_(r[10]), "pengurusIkut": angka_(r[11]), "database": norm_teks(r[13]).lower().startswith("ya"),
                                     "total2025": r[15]}
    # rumus panduan pada bahan manual (Terprogresif poin 3 tetap memakai rasio mahasiswa seperti bahan manual)
    batas = lambda x: max(0.0, min(1.0, x or 0.0))
    skor_prog = {k: 15 * batas(v["poin1"]) + 20 * batas(v["poin2"]) + 20 * batas((v["mhsSimbel"] or 0) / (v["mhsLiga"] or 1))
                 + 10 * batas((v["mhsLiga"] or 0) / (v["mahasiswa"] or 1)) + 10 * batas((v["pengurusIkut"] or 0) / (v["pengurus"] or 1))
                 + 25 * (1 if v["database"] else 0) for k, v in prog.items()}
    K = [r for r in wb["Rank HMD Terkontributif"].iter_rows(min_row=2, values_only=True) if r and r[1]]
    qmax = max(r[0] / r[2] for r in K)
    skor_kontr = {norm_teks(r[1]): (0.4 * (r[0] / r[2]) / qmax + 0.6 * r[3] / (700 * r[0])) * 100 for r in K}
    J = list(wb["Juara Umum"].iter_rows(values_only=True))
    per_dept = {norm_teks(r[4]): {"akun": int(r[5] or 0), "totalNilai": r[8]} for r in J[2:] if r and len(r) > 8 and r[4] and isinstance(r[5], (int, float))}
    Tm = list(wb["Tim"].iter_rows(values_only=True))
    tim = [{"bidang": norm_bidang(r[0]), "judul": norm_teks(r[1]), "nilaiLiga": r[2], "nilaiJurnas": r[3], "total": r[4], "peringkat": r[8] if len(r) > 8 else None}
           for r in Tm[1:] if r and r[1] and isinstance(r[3], (int, float))]
    wn = openpyxl.load_workbook(FASE2 / "Rekap Nilai Simbelmawa.xlsx", read_only=True, data_only=True)
    nilai = {}
    for sh in wn.worksheets:
        rows = list(sh.iter_rows(values_only=True))
        h = [norm_teks(c) for c in rows[0]]
        if "NRP" not in h or "Nilai" not in h:
            continue
        for r in rows[1:]:
            if r and r[h.index("NRP")] and isinstance(r[h.index("Nilai")], (int, float)):
                nrp = r[h.index("NRP")]
                nilai[str(int(nrp)) if isinstance(nrp, float) else norm_teks(nrp)] = r[h.index("Nilai")]
    urut = lambda d: [k for k, _ in sorted(d.items(), key=lambda x: -x[1])][:3]
    kontr = {norm_teks(r[1]): {"proposal": r[0], "mahasiswa": r[2], "totalNilai": r[3]} for r in K}
    return {"hasil2025": {**hmd, "medali": medali}, "bahan": {"terprogresif": prog, "terkontributif": kontr, "perDepartemen": per_dept, "tim": tim},
            "rumusPanduan": {"terkontributif": urut(skor_kontr), "terprogresif": urut(skor_prog),
                             "skorTerkontributif": skor_kontr, "skorTerprogresif": skor_prog},
            "nilaiNasional2025": nilai}


def acuan_format_baru(review, mentah, cfg):
    """Ekspor SIM format baru (13 Des 2026): Perangkingan (datar) dan Data Tim bertingkat (ringkas)."""
    b = cfg.get("berkas_asli", {})
    hasil = {}
    if b.get("perangkingan2025"):
        ws = openpyxl.load_workbook(b["perangkingan2025"], data_only=True).worksheets[0]
        R = list(ws.iter_rows(values_only=True))
        h = [norm_teks(c) for c in R[0]]
        i = {k: h.index(k) for k in ("ID Tim", "Bidang", "Nilai Rata-rata", "NRP Ketua Tim")}
        tim = [r for r in R[1:] if r and norm_teks(r[i["ID Tim"]])]
        rata = {norm_teks(r[i["ID Tim"]]): angka(r[i["Nilai Rata-rata"]]) for r in tim}
        bern = {k: v for k, v in rata.items() if (v or 0) > 0}
        sama = sum(1 for k, v in rata.items() if k in review and (review[k]["rata"] or 0) == (v or 0))
        hasil["perangkingan"] = {
            "tim": len(tim), "idUnik": len(rata), "bernilai": len(bern), "minimal300": sum(1 for v in bern.values() if v >= 300),
            "perBidang": dict(sorted(collections.Counter(norm_bidang(r[i["Bidang"]]) or "?" for r in tim).items())),
            "adaDiReviewBenar": sum(1 for k in rata if k in review), "nilaiSamaDenganBenar": sama,
        }
    for th in ("2024", "2026"):
        if b.get(f"dataTimRingkas{th}"):
            ws = openpyxl.load_workbook(b[f"dataTimRingkas{th}"], data_only=True).worksheets[0]
            R = list(ws.iter_rows(values_only=True))
            ids, status = [], collections.Counter()
            for r in R[2:]:
                if r and norm_teks(r[9]):
                    ids.append(norm_teks(r[9])); status[norm_teks(r[2]).upper()] += 1
            hasil[f"dataTimRingkas{th}"] = {"tim": len(ids), "idUnik": len(set(ids)), "status": dict(status)}
    if b.get("dataTimRingkas2025"):
        ws = openpyxl.load_workbook(b["dataTimRingkas2025"], data_only=True).worksheets[0]
        R = list(ws.iter_rows(values_only=True))
        ids, status, mhs = [], collections.Counter(), set()
        for r in R[2:]:
            if not r:
                continue
            if norm_teks(r[9]):
                ids.append(norm_teks(r[9])); status[norm_teks(r[2]).upper()] += 1
            if norm_teks(r[3]):
                mhs.add(norm_teks(r[3]).split(".")[0])
        lama = {t["id"] for t in mentah}
        hasil["dataTimRingkas"] = {"tim": len(ids), "idUnik": len(set(ids)), "status": dict(status), "mahasiswaUnik": len(mhs),
                                   "irisanDataTimLama": len(set(ids) & lama)}
    return hasil


def bidang_kelas(teks):
    """Port independen dari bidangKelas() (js/core/riwayat.js): 'RE2' -> ('RE','2'), 'PKM-K (4)' -> ('K','4')."""
    t = norm_teks(teks).upper()
    if not t:
        return None, None
    m = re.match(r"^(?:PKM)?[-\s]*([A-Z]+)\s*\(?\s*(\d+)?\s*\)?$", t)
    if m and m.group(1) in KODE:
        return m.group(1), m.group(2)
    return None, None


def acuan_riwayat():
    """Acuan tahap 8: jumlah tim per tahun dari database manual KSN (Pendanaan YYYY / PIMNAS YYYY).
    Tim = baris yang kolom Judul-nya terisi; ketua = baris itu. Bidang AI/GFT di sheet Pendanaan = skema insentif."""
    f = Path(CFG["berkas_asli"]["riwayatKsn"])
    wb = openpyxl.load_workbook(f, data_only=True)
    hasil = {}
    for ws in wb.worksheets:
        m = re.match(r"^(Pendanaan|PIMNAS)\s+(\d{4})$", ws.title.strip())
        if not m:
            continue
        jenis, th = m.group(1), m.group(2)
        rows = [r for r in ws.iter_rows(values_only=True) if any(c is not None for c in r)]
        h = [norm_teks(x) for x in rows[0]]
        kj = next(i for i, x in enumerate(h) if x.startswith("Judul"))
        kb = next(i for i, x in enumerate(h) if x.startswith("Bidang"))
        kn = next(i for i, x in enumerate(h) if x in ("NRP", "NIM"))
        kd = h.index("Departemen")
        a = hasil.setdefault(th, {"didanai": 0, "insentif": 0, "pimnas": 0, "perBidang": {"didanai": {}, "insentif": {}, "pimnas": {}}, "perDepartemen": {"didanai": {}, "pimnas": {}}})
        for r in rows[1:]:
            if not norm_teks(r[kj]):
                continue
            b, _ = bidang_kelas(r[kb])
            tahap = "pimnas" if jenis == "PIMNAS" else ("insentif" if b in ("AI", "GFT") else "didanai")
            a[tahap] += 1
            a["perBidang"][tahap][b or "?"] = a["perBidang"][tahap].get(b or "?", 0) + 1
            if tahap != "insentif":
                nrp = r[kn]
                d = departemen_ketua(str(int(nrp)) if isinstance(nrp, float) else norm_teks(nrp), r[kd]) or "Tidak dikenal"
                a["perDepartemen"][tahap][d] = a["perDepartemen"][tahap].get(d, 0) + 1
    return hasil


def acuan_awarding():
    """Acuan tahap 9: skor awarding PIMNAS 38 dari sheet Awarding (rumus panduan KSN, Favorit tidak dihitung),
    dibandingkan dengan sheet REAL TIME RANKING; dan medali ITS di rekap prestasi PIMNAS 37 (2024)."""
    b = CFG["berkas_asli"]
    hasil = {}
    if b.get("awarding38"):
        wb = openpyxl.load_workbook(b["awarding38"], data_only=True)
        ws = wb["Awarding"]
        pen = bid = None
        hit = collections.defaultdict(lambda: collections.Counter())
        kelas = collections.Counter()
        for r in ws.iter_rows(min_row=2, values_only=True):
            if r[0]:
                pen = norm_teks(r[0]).lower()
            if r[1]:
                bid = norm_teks(r[1])
            if r[2] is None or not pen:
                continue
            kelas[pen] += 1
            for i, med in ((3, "emas"), (4, "perak"), (5, "perunggu"), (6, "favorit")):
                if norm_teks(r[i]):
                    hit[norm_teks(r[i])][f"{med}_{pen}"] += 1
        skor = {pt: 0.8 * (3 * c["emas_presentasi"] + 2 * c["perak_presentasi"] + c["perunggu_presentasi"])
                + 0.2 * (3 * c["emas_poster"] + 2 * c["perak_poster"] + c["perunggu_poster"]) for pt, c in hit.items()}
        urut = sorted(skor.items(), key=lambda x: (-x[1], x[0]))
        rt = {norm_teks(r[0]): r[7] for r in wb["REAL TIME RANKING"].iter_rows(min_row=2, values_only=True) if r and r[0] and isinstance(r[7], (int, float))}
        cocok = all(abs(rt.get(pt, 0) - v) < 1e-6 for pt, v in urut if v > 0)
        its = "Institut Teknologi Sepuluh Nopember"
        peringkat = 1 + sum(1 for _, v in urut if v > skor.get(its, 0))
        hasil["pimnas38"] = {"jumlahKelas": dict(kelas), "peringkat10": [[pt, round(v, 6)] for pt, v in urut[:10]],
                             "its": {**dict(hit.get(its, {})), "skor": round(skor.get(its, 0), 6), "peringkat": peringkat},
                             "ptBermedali": sum(1 for v in skor.values() if v > 0), "cocokRealTime": cocok}
        print(f"awarding 38: kelas {kelas.get('presentasi')}+{kelas.get('poster')}, peringkat 1 {urut[0][0]} {round(urut[0][1], 6)}, "
              f"ITS {round(skor.get(its, 0), 6)} (peringkat {peringkat}), cocok REAL TIME RANKING: {cocok}")
    if b.get("prestasi37"):
        ws = openpyxl.load_workbook(b["prestasi37"], data_only=True).active
        rows = [r for r in ws.iter_rows(values_only=True) if any(c is not None for c in r)]
        tim = [r for r in rows[2:] if norm_teks(r[1])]
        med = {k: collections.Counter(norm_teks(r[i]) for r in tim if norm_teks(r[i])) for k, i in (("presentasi", 8), ("poster", 9))}
        hasil["pimnas37Its"] = {"tim": len(tim), **{k: dict(v) for k, v in med.items()}}
        print(f"prestasi 37 ITS: tim {len(tim)}, presentasi {dict(med['presentasi'])}, poster {dict(med['poster'])}")
    return hasil


def main():
    mentah, wb = baca_data_tim()
    uji = [t for t in mentah if uji_coba(t["judul"])]
    tanpa_uji = [t for t in mentah if not uji_coba(t["judul"])]
    kelompok = collections.OrderedDict()
    for t in tanpa_uji:
        kelompok.setdefault((norm_judul(t["judul"]), t["kode"] or "?" + t["bidangAsli"]), []).append(t)
    # dari sekelompok duplikat, simpan yang pertama sudah dinilai (nilai rata-rata > 0); bila tidak ada, yang pertama
    review = {}
    daftar_review, wb_review = baca_review()
    for t in daftar_review:
        review.setdefault(t["id"], t)  # blok pertama per ID
    dinilai = lambda t: t["id"] in review and (review[t["id"]]["rata"] or 0) > 0
    simpan = {id(next((t for t in g if dinilai(t)), g[0])) for g in kelompok.values()}
    duplikat = [t for g in kelompok.values() for t in g if id(t) not in simpan]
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
        "perDepartemenKanonBersih": dict(sorted(collections.Counter(
            (departemen_ketua(review[t["id"]].get("nrp_ketua", ""), review[t["id"]]["dept_ketua"]) if t["id"] in review else None) or "Tidak dikenal"
            for t in bersih).items())),
        "idUjiCoba": sorted(t["id"] for t in uji),
        "idDuplikat": sorted(id_dup),
        "idDuplikatTambahanDibandingManual": tambahan,
        "idDuplikatManualTerlewat": terlewat,
        "manual2025": {"setelahUjiCoba": len(manual_tanpa_uji), "setelahDuplikat": len(manual_bersih)},
    }
    acuan["pdf"] = acuan_pdf()
    acuan["simbel"] = acuan_simbel()
    acuan["penghargaan"] = acuan_penghargaan()
    acuan["riwayat"] = acuan_riwayat()
    acuan["awarding"] = acuan_awarding()
    for th, a in sorted(acuan["riwayat"].items()):
        print(f"riwayat {th}: didanai {a['didanai']} insentif {a['insentif']} pimnas {a['pimnas']} tak-dikenal-dept {a['perDepartemen']['didanai'].get('Tidak dikenal', 0)}/{a['perDepartemen']['pimnas'].get('Tidak dikenal', 0)} bidang-? {sum(v.get('?', 0) for v in a['perBidang'].values())}")
    acuan["formatBaru"] = acuan_format_baru(review, mentah, json.loads((Path(__file__).resolve().parent.parent / "local" / "config.json").read_text(encoding="utf-8")))
    print("format baru:", json.dumps(acuan["formatBaru"], ensure_ascii=False))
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
    pg = acuan["penghargaan"]
    print(f"penghargaan 2025: juaraUmum={pg['hasil2025'].get('juaraUmum')} mhs={pg['hasil2025'].get('mahasiswaTerbanyak')} K={pg['hasil2025'].get('terbanyakSkemaK')} "
          f"kontr={pg['hasil2025'].get('terkontributif')} prog={pg['hasil2025'].get('terprogresif')} medali_skema={len(pg['hasil2025']['medali'])}")
    print(f"rumus panduan: terkontributif={pg['rumusPanduan']['terkontributif']} terprogresif={pg['rumusPanduan']['terprogresif']} | nilaiNasional={len(pg['nilaiNasional2025'])} tim={len(pg['bahan']['tim'])} dept={len(pg['bahan']['perDepartemen'])}")
    print(f"pembanding manual (semua tim, snapshot berbeda): Auk dah (2) {jumlah_status('Auk dah (2)')}")
    return 0 if uji_ok and not terlewat else 1


if __name__ == "__main__":
    sys.exit(main())
