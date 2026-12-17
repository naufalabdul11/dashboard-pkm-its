"""Membuat DATA SINTETIS untuk demo publik (folder demo/). Tidak membaca data asli apa pun.

Pakai:  python tools/buat_data_sintetis.py

Semua nama, NRP, NIDN, dan judul BUATAN:
- NRP = kode prodi asli (4 digit) + angkatan (2 digit) + urut 9000–9999 (rentang yang tidak dipakai NRP asli);
- NIDN berawalan 99; tidak ada email atau nomor HP;
- perguruan tinggi lain bernama "Universitas Contoh NNN" berkode 9NNNNN;
- setiap sheet dan halaman PDF bertanda "DATA SINTETIS – CONTOH"; PDF tanpa kop surat atau logo resmi.
Deterministik (seed 2025). Angka yang seharusnya muncul di dashboard ditulis ke demo/acuan-demo.json,
dihitung di sini secara terpisah dari kode dashboard.
"""
import base64
import collections
import json
import random
import re
import sys
from pathlib import Path

import openpyxl
import pymupdf

AKAR = Path(__file__).resolve().parent.parent
DEMO = AKAR / "demo"
TANDA = "DATA SINTETIS – CONTOH (bukan data asli)"
KODE_PT = "002002"
NAMA_PT = "Institut Teknologi Sepuluh Nopember"
TAHUN = 2025

BIDANG = [  # kode, nama, skema pendanaan?, bobot pendaftar
    ("RE", "PKM Riset Eksakta", True, 22), ("RSH", "PKM Riset Sosial Humaniora", True, 8),
    ("K", "PKM Kewirausahaan", True, 12), ("PM", "PKM Pengabdian kepada Masyarakat", True, 7),
    ("PI", "PKM Penerapan IPTEK", True, 6), ("KC", "PKM Karsa Cipta", True, 15),
    ("KI", "PKM Karya Inovatif", True, 6), ("VGK", "PKM Video Gagasan Konstruktif", True, 6),
    ("GFT", "PKM Gagasan Futuristik Tertulis", False, 12), ("AI", "PKM Artikel Ilmiah", False, 6),
]
NAMA_BIDANG = {k: n for k, n, _, _ in BIDANG}
PENDANAAN = [k for k, _, p, _ in BIDANG if p]

DEPAN = ("Adi Ayu Bagas Bima Citra Dimas Dewi Eka Fajar Fitri Galih Gita Hana Hadi Indah Irfan Joko Kirana Laras Lukman "
         "Maya Nanda Nurul Oka Putri Raka Rina Satria Sekar Tegar Tari Umar Vina Wahyu Yoga Yuni Zahra Arga Bunga Cahya").split()
BELAKANG = ("Pratama Lestari Saputra Wulandari Nugroho Permata Wibowo Anggraini Kusuma Rahmawati Santoso Puspita Hidayat "
            "Maharani Setiawan Kartika Gunawan Larasati Firmansyah Purnamasari Ramadhan Utami Hakim Safitri").split()
PRODUK = ("Sistem Biosensor Aplikasi Platform Alat Membran Robot Komposit Model Strategi Kajian Inovasi Prototipe "
          "Edukasi Pemetaan Analisis Desain Formulasi Detektor Modul").split()
TEKNO = ("Berbasis IoT|Berbasis Pembelajaran Mesin|Ramah Lingkungan|Berbasis Limbah Organik|Berbasis Energi Surya|"
         "Terintegrasi Sensor|Berbasis Komunitas|Berbasis Augmented Reality|dari Serat Alam|Hemat Energi").split("|")
TUJUAN = ("Pemantauan Kualitas Air|Peningkatan Produktivitas UMKM|Mitigasi Banjir|Deteksi Dini Penyakit|Pengolahan Sampah|"
          "Ketahanan Pangan|Literasi Digital Remaja|Efisiensi Logistik|Konservasi Pesisir|Kesehatan Ibu dan Anak|"
          "Pengurangan Emisi|Pembelajaran Sains").split("|")
TEMPAT = ("Pesisir Kenjeran|Desa Wisata|Kawasan Industri|Sekolah Dasar|Pasar Tradisional|Daerah Rawan Bencana|"
          "Kampung Nelayan|Perkotaan|Lahan Gambut|Pulau Kecil").split("|")


def data_js(nama):
    t = (AKAR / "js" / "data" / f"{nama}.js").read_text(encoding="utf-8")
    return json.loads(t[t.index("["):t.rindex("]") + 1])


def siapkan_prodi():
    """(kode NRP, prodi, departemen, hmd) yang dikenali dashboard lewat kode NRP."""
    ruj = {r["departemen"].lower(): r for r in data_js("rujukan")}
    for r in data_js("rujukan"):
        for a in r.get("alias", []):
            ruj.setdefault(a.lower(), r)
    hasil = []
    for k in data_js("kodeNrp"):
        p = re.sub(r"^(S1|S-1|S2|S3|D3|D4|S\.Tr\.)\s+", "", k["prodi"].strip(), flags=re.I)
        r = ruj.get(k["prodi"].strip().lower()) or ruj.get(p.lower())
        if r and k["prodi"].startswith("S1"):
            hasil.append((k["kode"], k["prodi"], r["departemen"], r["hmd"]))
    return hasil


class Gen:
    def __init__(self):
        self.r = random.Random(TAHUN)
        self.prodi = siapkan_prodi()
        self.urut = collections.Counter()  # nomor urut per (kode prodi, angkatan): 9000–9999
        self.judul_dipakai = set()
        self.nama_dipakai = set()

    def nama(self):
        while True:
            n = f"{self.r.choice(DEPAN)} {self.r.choice(BELAKANG)}"
            if self.r.random() < 0.4:
                n = f"{n} {self.r.choice(DEPAN)}"
            if n not in self.nama_dipakai:
                self.nama_dipakai.add(n)
                return n

    def mhs(self, prodi=None):
        kode, nama_prodi, dept, hmd = prodi or self.r.choice(self.prodi)
        angkatan = self.r.choice(["21", "22", "23"])
        self.urut[(kode, angkatan)] += 1
        urut = 9000 + self.urut[(kode, angkatan)]
        assert urut <= 9999, "nomor urut sintetis habis"
        return {"nrp": f"{kode}{angkatan}{urut}", "nama": self.nama(),
                "prodi": nama_prodi, "dept": dept, "hmd": hmd}

    def judul(self):
        while True:
            j = f"{self.r.choice(PRODUK)} {self.r.choice(TUJUAN)} {self.r.choice(TEKNO)} di {self.r.choice(TEMPAT)}"
            if j not in self.judul_dipakai:
                self.judul_dipakai.add(j)
                return j

    def uid(self):
        h = "".join(self.r.choice("0123456789abcdef") for _ in range(32))
        return f"{h[:8]}-{h[8:12]}-{h[12:16]}-{h[16:20]}-{h[20:]}"


def bangun():
    g = Gen()
    r = g.r
    dosen = [f"Dr. {g.nama()}, S.T., M.T." for _ in range(28)]
    pembimbing = [(f"99{r.randint(10000000, 99999999)}", f"{g.nama()}, S.Si., M.Sc.") for _ in range(60)]
    # departemen favorit diberi bobot lebih supaya peringkat HMD tidak terlalu rata
    bobot_prodi = [3 if p[3] in ("HIMATEKTRO", "HIMKA", "HMTF", "HIMATEKINS") else 1 for p in g.prodi]
    tim = []
    for i in range(600):
        kode = r.choices([b[0] for b in BIDANG], [b[3] for b in BIDANG])[0]
        ketua = g.mhs(r.choices(g.prodi, bobot_prodi)[0])
        anggota = [ketua] + [g.mhs() for _ in range(r.randint(2, 4))]
        q = r.gauss(440, 105)
        t = {"id": g.uid(), "bidang": kode, "judul": g.judul(), "anggota": anggota, "pembimbing": r.choice(pembimbing),
             "tanggal": f"2025-01-{r.randint(6, 31):02d} {r.randint(7, 22):02d}:{r.randint(0, 59):02d}:00",
             "status": "SUDAH", "nilai": []}
        u = r.random()
        if u < 0.05:
            t["status"] = "BELUM"
        else:
            rev = r.sample(dosen, 2)
            if u < 0.08:  # diunggah, belum dinilai
                t["nilai"] = [(rev[0], None), (rev[1], None)]
            else:
                a = min(690, max(100, round((q + r.gauss(0, 30)) / 5) * 5))
                b = min(690, max(100, round((q + r.gauss(0, 30)) / 5) * 5))
                if r.random() < 0.12:
                    b = max(100, a - r.choice([120, 150, 180]))
                t["nilai"] = [(rev[0], a), (rev[1], b if r.random() > 0.04 else None)]
        tim.append(t)
    rata = lambda t: (sum(v for _, v in t["nilai"] if v) / len([v for _, v in t["nilai"] if v])) if any(v for _, v in t["nilai"]) else None
    for t in tim:
        t["rata"] = None if rata(t) is None else round(rata(t), 2)

    # entri uji coba dan duplikat (sebagian nilai tercatat di baris kedua)
    uji = []
    for i, j in enumerate(["test", "Testtt", "test upload", "TEST2 percobaan", "testing", "test 123 coba", "Test", "tester baru"]):
        uji.append({"id": g.uid(), "bidang": r.choice(PENDANAAN), "judul": j, "anggota": [g.mhs()], "pembimbing": r.choice(pembimbing),
                    "tanggal": f"2025-01-0{(i % 5) + 2} 09:00:00", "status": "BELUM", "nilai": [], "rata": None, "uji": True})
    # judul berawalan "Test" yang sah (lebih dari 3 kata) tetap dihitung
    tim[5]["judul"] = "Test Kit Deteksi Dini Formalin pada Tahu di Pasar Tradisional"
    dup = []
    for k, t in enumerate(r.sample([x for x in tim if x["rata"]], 10)):
        salinan = dict(t, id=g.uid(), judul="  " + t["judul"].upper() if k % 2 else t["judul"].lower(), salinan_dari=t["id"])
        if k < 5:  # nilai di baris kedua: baris pertama belum dinilai
            salinan["nilai"], salinan["rata"], salinan["status"] = t["nilai"], t["rata"], "SUDAH"
            t_asli = dict(t)
            t.update(nilai=[], rata=None, status="BELUM", _asli=t_asli)
            salinan["disimpan"] = True
        else:
            salinan.update(nilai=[], rata=None, status="BELUM")
        dup.append(salinan)
    baris_tim = tim[:300] + uji[:4] + tim[300:450] + dup + uji[4:] + tim[450:]

    # --- tim bersih menurut aturan dashboard (dihitung di sini, terpisah dari JS)
    def ujicoba(j):
        return re.match(r"^\s*test\w*(\s+\w+){0,2}\s*$", j, re.I | re.A) is not None
    kunci = lambda t: (" ".join(t["judul"].split()).lower(), t["bidang"])
    kelompok = collections.OrderedDict()
    for t in baris_tim:
        if not ujicoba(t["judul"]):
            kelompok.setdefault(kunci(t), []).append(t)
    disimpan = {id(next((t for t in grp if t["rata"]), grp[0])) for grp in kelompok.values()}
    bersih = [t for t in baris_tim if id(t) in disimpan]
    bernilai = [t for t in bersih if t["rata"]]

    # --- calon akun (Lampiran pengumuman Liga): yang terbaik per bidang dengan nilai >= 300
    kuota = {"RE": 34, "RSH": 12, "K": 18, "PM": 10, "PI": 9, "KC": 24, "KI": 9, "VGK": 9, "GFT": 18, "AI": 9}
    calon = []
    for k in kuota:
        cal = sorted([t for t in bernilai if t["bidang"] == k and t["rata"] >= 300], key=lambda t: -t["rata"])[:kuota[k]]
        calon += cal
    akun = [t for i, t in enumerate(calon) if i % 50 != 7]  # beberapa calon tidak mendaftar ke Simbelmawa

    # --- tahap Simbelmawa (tengah proses)
    for i, t in enumerate(akun):
        u = r.random()
        t["simbel"] = ("lengkap" if u > 0.15 else "kurang", "Sudah Submit" if u > 0.3 else "Belum Submit",
                       "Disetujui" if u > 0.45 else "Belum Diproses", "Disetujui" if u > 0.6 else "Belum Diproses")
        # sebagian judul diperbaiki sebelum diunggah ke Simbelmawa
        t["judul_akhir"] = t["judul"] + (" Berkelanjutan" if i % 9 == 4 else "")

    # --- pendanaan, insentif, PIMNAS
    def skor_nasional(t):
        return round(min(1350, max(900, 1080 + (t["rata"] - 450) * 0.9 + r.gauss(0, 60))) / 5) * 5
    for t in akun:
        t["nasional"] = skor_nasional(t)
    cand = sorted([t for t in akun if t["bidang"] in PENDANAAN], key=lambda t: -(t["nasional"] + t["rata"]))
    didanai = cand[:24]
    ins_cand = sorted([t for t in akun if t["bidang"] in ("GFT", "AI")], key=lambda t: -(t["nasional"] + t["rata"]))
    insentif = ins_cand[:7]
    for i, t in enumerate(didanai):
        t["dana"] = r.choice([6_500_000, 7_000_000, 7_500_000, 8_000_000, 9_000_000, 10_000_000])
        # ketua berganti setelah Liga untuk dua tim: NIM di pengumuman = NIM anggota
        t["ketua_pengumuman"] = t["anggota"][1] if i in (5, 17) else t["anggota"][0]
    for t in insentif:
        t["ketua_pengumuman"] = t["anggota"][0]
    pimnas = sorted(didanai, key=lambda t: -t["nasional"])[:5] + insentif[:2]

    return dict(baris_tim=baris_tim, bersih=bersih, bernilai=bernilai, calon=calon, akun=akun, didanai=didanai,
                insentif=insentif, pimnas=pimnas, gen=g, dup=dup, uji=uji)


# ---------------------------------------------------------------- Excel
def tulis_xlsx(nama, lembar):
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    for judul, baris in lembar:
        ws = wb.create_sheet(judul)
        ws.append([TANDA])
        for b in baris:
            ws.append(b)
    wb.properties.title = TANDA
    wb.save(DEMO / nama)


def xlsx_data_tim_ringkas(d):
    """Ekspor "Unduh Data Tim" SIM terbaru (daftar-summary-pkm): bertingkat, satu baris per tim (ketua + pembimbing)."""
    G = ["Bidang", "Tim/Judul", "Status Upload", "Mahasiswa", None, None, "Dosen", None, None, "ID Tim"]
    S = [None, None, None, "NRP", "Nama", "Departemen", "NIDN", "Nama", "Departemen", None]
    rows = [G, S]
    for t in d["baris_tim"]:
        k = t["anggota"][0]
        rows.append([NAMA_BIDANG[t["bidang"]], t["judul"], t["status"], k["nrp"], k["nama"], f"Departemen {k['dept']}",
                     t["pembimbing"][0], t["pembimbing"][1], "Departemen Contoh", t["id"]])
    tulis_xlsx("Data Tim (contoh).xlsx", [("Data Tim PKM", rows)])


def xlsx_perangkingan(d):
    """Ekspor "Unduh Perangkingan" SIM: datar, satu baris per tim yang mengunggah proposal."""
    H = ["ID Tim", "Bidang", "Judul", "Nilai Rata-rata", "Nama Ketua Tim", "NRP Ketua Tim", "Departemen Ketua Tim", "Pembimbing Utama",
         "NIDN Pembimbing", "Departemen Pembimbing", "Reviewer Dosen 1", "Nilai Dosen 1", "Catatan Dosen 1", "Reviewer Dosen 2", "Nilai Dosen 2", "Catatan Dosen 2"]
    rows = [H]
    for t in d["baris_tim"]:
        if t.get("uji") or t["status"] != "SUDAH":
            continue
        k = t["anggota"][0]
        rv = list(t["nilai"]) + [(None, None)] * (2 - len(t["nilai"]))
        rows.append([t["id"], NAMA_BIDANG[t["bidang"]], t["judul"], t["rata"] if t["rata"] is not None else 0, k["nama"], k["nrp"], f"Departemen {k['dept']}",
                     t["pembimbing"][1], t["pembimbing"][0], "Departemen Contoh",
                     rv[0][0], rv[0][1], "catatan reviewer contoh" if rv[0][1] else None, rv[1][0], rv[1][1], "catatan reviewer contoh" if rv[1][1] else None])
    tulis_xlsx("Perangkingan (contoh).xlsx", [("Data Review PKM", rows)])


def xlsx_data_tim(d):
    H = ["ID Tim", "Judul Luaran", "Nama Ketua", "Bidang Kompetisi", "Tahapan Kompetisi", "Tanggal Dibuat", "Terakhir Diperbarui"]
    rows = [H] + [[t["id"], t["judul"], t["anggota"][0]["nama"], NAMA_BIDANG[t["bidang"]], f"LIGA PKM ITS {TAHUN} (CONTOH)", t["tanggal"], t["tanggal"]]
                  for t in d["baris_tim"]]
    tulis_xlsx("Data Tim format lama (contoh).xlsx", [("Data Tim", rows)])


def xlsx_review(d):
    G = ["Bidang", "Tim/Judul", "Status Upload", "Mahasiswa", None, None, None, "Dosen", None, None,
         "Review Mahasiswa", None, None, "Review Dosen", None, None, "Nilai Rata-rata", "ID Tim"]
    S = [None, None, None, "NRP", "Nama", "Departemen", None, "NIDN", "Nama", "Departemen", "Nama", "Nilai", "Catatan", "Nama", "Nilai", "Catatan", None, None]
    rows = [G, S]
    r = d["gen"].r
    for t in d["baris_tim"]:
        if t.get("uji"):
            continue
        a, nilai = t["anggota"], t["nilai"]
        n = max(len(a), len(nilai))
        for i in range(n):
            m = a[i] if i < len(a) else None
            rv = nilai[i] if i < len(nilai) else None
            if i == 0:
                row = [NAMA_BIDANG[t["bidang"]], t["judul"], t["status"]]
            else:
                row = [None, None, None]
            row += [int(m["nrp"]) if m else None, m["nama"] if m else None, f"Departemen {m['dept']}" if m else None, None]
            row += [int(t["pembimbing"][0]), t["pembimbing"][1], "Departemen Contoh"] if i == 0 else [None, None, None]
            row += ["Pemeriksa KSN Contoh", r.choice([70, 80, 90, 100]), "format sesuai"] if i == 0 and nilai else [None, None, None]
            row += [rv[0], rv[1] if rv[1] is not None else None, "catatan reviewer contoh" if rv and rv[1] else None] if rv else [None, None, None]
            row += [(t["rata"] if t["rata"] is not None else ("#N/A" if t["status"] == "BELUM" else 0)), t["id"]] if i == 0 else [None, None]
            rows.append(row)
    tulis_xlsx("Laporan Review (contoh).xlsx", [("Data Review PKM", rows)])


def xlsx_calon(d):
    H = ["No", "Bidang PKM", "Judul PKM", "Nama Ketua", "Departemen Ketua", "Dosen Pembimbing"]
    rows = [["Lampiran 1"], [f"Daftar Calon Penerima Akun SIMBELMAWA PKM {TAHUN} (CONTOH)"], [], H]
    rows += [[i + 1, NAMA_BIDANG[t["bidang"]], t["judul"], t["anggota"][0]["nama"], f"Departemen {t['anggota'][0]['dept']}", t["pembimbing"][1]]
             for i, t in enumerate(d["calon"])]
    tulis_xlsx("Calon Akun Simbelmawa (contoh).xlsx", [("Lampiran 1", rows)])


def data_hmd(d):
    r = d["gen"].r
    hmd = sorted({t["anggota"][0]["hmd"] for t in d["akun"]})
    hasil = {}
    for k in hmd:
        hasil[k] = {"mahasiswa": r.randint(350, 1200), "pengurus": r.randint(60, 150), "database": r.random() < 0.6,
                    "poin1": round(r.uniform(0.2, 1.0), 1), "poin2": round(r.uniform(0.2, 1.0), 1)}
        hasil[k]["pengurusIkut"] = r.randint(5, hasil[k]["pengurus"] // 2)
    return hasil


def xlsx_hmd(d, hmd):
    H = ["HMD", "Mahasiswa aktif", "Total pengurus", "Pengurus ikut PKM", "Database PKM (Ya/Tidak)", "Nilai poin 1 (0-1)", "Nilai poin 2 (0-1)"]
    rows = [H] + [[k, v["mahasiswa"], v["pengurus"], v["pengurusIkut"], "Ya" if v["database"] else "Tidak", v["poin1"], v["poin2"]] for k, v in hmd.items()]
    tulis_xlsx("Data HMD (contoh).xlsx", [("Data HMD", rows)])


# ---------------------------------------------------------------- PDF
class Pdf:
    def __init__(self):
        self.doc = pymupdf.open()
        self.hal = None

    def halaman(self, lanskap=False):
        self.hal = self.doc.new_page(width=842 if lanskap else 595, height=595 if lanskap else 842)
        self.teks(21, 14, TANDA, 7)
        return self.hal

    def teks(self, x, y, s, fs=6):
        self.hal.insert_text((x, y), str(s), fontsize=fs, fontname="helv")

    def simpan(self, nama):
        self.doc.save(DEMO / nama)


rupiah = lambda n: f"{n:,}".replace(",", ".")
PT_LAIN = [(f"9{i:05d}", f"Universitas Contoh {i:03d}") for i in range(1, 41)]


def rekap_pt(d, kunci_bidang, jumlah_kita, r, tinggi):
    """Rekap per PT: PT lain acak; dua PT di atas PT kita (peringkat 3) bila tinggi=True."""
    rows = []
    for i, (kode, nama) in enumerate(PT_LAIN):
        total = (jumlah_kita + 9 - 4 * i) if (tinggi and i < 2) else r.randint(1, max(2, jumlah_kita - 3))
        per = collections.Counter(r.choice(kunci_bidang) for _ in range(total))
        rows.append((kode, nama, per))
    return rows


def pdf_pendanaan(d):
    r, p = d["gen"].r, Pdf()
    kita = collections.Counter(t["bidang"] for t in d["didanai"])
    lain = rekap_pt(d, PENDANAAN, len(d["didanai"]), r, True)
    semua = [(KODE_PT, NAMA_PT, kita, sum(t["dana"] for t in d["didanai"]))] + [(k, n, c, sum(c.values()) * 7_500_000) for k, n, c in lain]
    r.shuffle(semua)
    p.halaman()
    p.teks(50, 120, f"Perihal : Pendanaan Program Kreativitas Mahasiswa (PKM) Skema Pendanaan Tahun {TAHUN} (CONTOH)", 8)
    BID8 = [("K", 272), ("KC", 297), ("KI", 323), ("PI", 345), ("PM", 367), ("RE", 393), ("RSH", 420), ("VGK", 452)]
    def kepala():
        p.teks(53, 81, "LLDikti"); p.teks(21, 87, "No"); p.teks(90, 87, "kelas"); p.teks(124, 87, "Kode PT Perguruan Tinggi")
        for s, x in BID8:
            p.teks(x, 87, s)
        p.teks(484, 87, "Judul"); p.teks(521, 87, "Pendanaan"); p.teks(58, 92, "/PTN")
    p.halaman(); p.teks(21, 42, "Lampiran 1")
    p.teks(21, 70, f"Daftar Rekap Perguruan Tinggi Peraih Program Kreativitas Mahasiswa (PKM) Skema Pendanaan Tahun {TAHUN}", 7)
    kepala()
    y = 103
    for i, (kode, nama, per, dana) in enumerate(semua):
        if y > 800:
            p.halaman(); kepala(); y = 103
        p.teks(32, y, i + 1); p.teks(67, y, "PTN" if kode == KODE_PT else "PTS"); p.teks(90, y, "dikti"); p.teks(124, y, kode); p.teks(159, y, nama)
        for s, x in BID8:
            if per.get(s):
                p.teks(x + 4, y, per[s])
        p.teks(505, y, sum(per.values())); p.teks(540, y, rupiah(dana))
        y += 13
    p.teks(67, y + 4, "Grand Total"); p.teks(505, y + 4, sum(sum(c.values()) for _, _, c, _ in semua)); p.teks(540, y + 4, rupiah(sum(x[3] for x in semua)))

    def kepala2():
        p.teks(48, 77, "LLDikti"); p.teks(21, 81, "No"); p.teks(82, 81, "kelas"); p.teks(114, 81, "kode PT"); p.teks(154, 81, "Perguruan Tinggi")
        p.teks(277, 81, "Bidang"); p.teks(318, 81, "Judul"); p.teks(542, 81, "NIM"); p.teks(623, 81, "Nama Ketua"); p.teks(704, 81, "Pendanaan (Rp.)"); p.teks(54, 86, "/PTN")
    p.halaman(True)
    p.teks(21, 67, f"Daftar Judul Proposal Peraih Program Kreativitas Mahasiswa (PKM) Skema Pendanaan Tahun {TAHUN}", 7)
    kepala2()
    y, no = 100, 0
    baris = [(t, KODE_PT, NAMA_PT) for t in d["didanai"]]
    for kode, nama, per in lain[:3]:  # beberapa baris PT lain (diabaikan dashboard)
        baris += [({"bidang": b, "judul_akhir": d["gen"].judul(), "ketua_pengumuman": {"nrp": "0000000000", "nama": "NAMA CONTOH"}, "dana": 7_000_000}, kode, nama)
                  for b in per.elements()]
    for t, kode, nama in baris:
        if y > 570:
            p.halaman(True); kepala2(); y = 100
        no += 1
        k = t["ketua_pengumuman"]
        p.teks(21, y, no); p.teks(62, y, "PTN" if kode == KODE_PT else "PTS"); p.teks(82, y, "dikti"); p.teks(114, y, kode); p.teks(154, y, nama[:30])
        p.teks(277, y, f"PKM{t['bidang']}"); p.teks(318, y, t["judul_akhir"], 4); p.teks(542, y, k["nrp"]); p.teks(622, y, k["nama"].upper()[:24], 5)
        p.teks(736, y, rupiah(t["dana"]))
        y += 12
    p.simpan("Pengumuman Pendanaan (contoh).pdf")
    return semua


def pdf_insentif(d):
    r, p = d["gen"].r, Pdf()
    kita = collections.Counter(t["bidang"] for t in d["insentif"])
    lain = [(k, n, collections.Counter(r.choice(["AI", "GFT"]) for _ in range((len(d["insentif"]) + 4) if i == 0 else r.randint(1, 5)))) for i, (k, n) in enumerate(PT_LAIN[:20])]
    semua = [(KODE_PT, NAMA_PT, kita)] + lain
    p.halaman(); p.teks(50, 120, "Perihal : Program Kreativitas Mahasiswa (PKM) Skema Insentif (CONTOH)", 8)
    p.halaman(); p.teks(31, 62, "Lampiran 1")
    p.teks(31, 77, f"Daftar Rekap Perguruan Tinggi Peraih Program Kreativitas Mahasiswa (PKM) Skema Insentif Tahun {TAHUN}", 7)
    p.teks(308, 89, "Judul PKM"); p.teks(449, 89, "Insentif (Rp.)"); p.teks(31, 95, "No"); p.teks(64, 95, "Kode PT"); p.teks(107, 95, "Perguruan Tinggi")
    for s, x in [("AI", 298), ("GFT", 322), ("Total", 350), ("Total", 399), ("Pph 5%", 460), ("Penerimaan", 518)]:
        p.teks(x, 102, s)
    y = 121
    for i, (kode, nama, c) in enumerate(semua):
        tot = sum(c.values())
        p.teks(42, y, i + 1); p.teks(68, y, kode); p.teks(107, y, nama)
        if c.get("AI"):
            p.teks(301, y, c["AI"])
        if c.get("GFT"):
            p.teks(327, y, c["GFT"])
        p.teks(356, y, tot); p.teks(396, y, rupiah(tot * 1_500_000)); p.teks(464, y, rupiah(tot * 75_000)); p.teks(528, y, rupiah(tot * 1_425_000))
        y += 13
    gt = sum(sum(c.values()) for _, _, c in semua)
    p.teks(107, y + 4, "Grand Total"); p.teks(356, y + 4, gt); p.teks(396, y + 4, rupiah(gt * 1_500_000))
    p.halaman(True); p.teks(19, 62, "Lampiran 2")
    p.teks(19, 72, f"Daftar Judul Peraih Program Kreativitas Mahasiswa (PKM) Skema Insentif Tahun {TAHUN}", 7)
    for s, x in [("No", 19), ("Kode PT", 43), ("Perguruan Tinggi", 89), ("Bidang", 179), ("Judul", 226), ("Nama Ketua", 402), ("Nim Ketua", 487),
                 ("Insentif (Rp.)", 564), ("Pph5% (Rp.)", 633), ("Penerimaan (Rp.)", 698)]:
        p.teks(x, 82, s)
    y = 100
    for i, t in enumerate(d["insentif"]):
        k = t["ketua_pengumuman"]
        p.teks(28, y, i + 1); p.teks(43, y, KODE_PT); p.teks(89, y, "Institut Teknologi Sepuluh Nopember"[:20]); p.teks(179, y, f"PKM{t['bidang']}")
        p.teks(226, y, t["judul_akhir"], 4); p.teks(402, y, k["nama"].upper()[:20], 5); p.teks(487, y, k["nrp"])
        p.teks(596, y, "1.500.000"); p.teks(671, y, "75.000"); p.teks(736, y, "1.425.000")
        y += 12
    p.simpan("Pengumuman Insentif (contoh).pdf")
    return semua


def pdf_pimnas(d):
    r, p = d["gen"].r, Pdf()
    kita = collections.Counter(t["bidang"] for t in d["pimnas"])
    lain = [(k, n, collections.Counter(r.choice([b[0] for b in BIDANG]) for _ in range(r.randint(1, 6)))) for k, n in PT_LAIN[:15]]
    kol = [("GFT", 272), ("K", 304), ("KC", 324), ("KI", 350), ("PI", 373), ("PM", 394), ("RE", 420), ("RSH", 449), ("VGK", 481)]
    p.halaman()
    p.teks(136, 100, "Daftar Perguruan Tinggi Peserta PIMNAS ke"); p.teks(371, 100, "-"); p.teks(375, 100, f"38 Tahun {TAHUN}")
    p.teks(376, 114, "Bidang PKM"); p.teks(82, 122, "No"); p.teks(122, 122, "Perguruan Tinggi (Kode PT)")
    for s, x in kol + [("Total", 515)]:
        p.teks(x, 131, s)
    y = 150
    for i, (kode, nama, c) in enumerate([(KODE_PT, NAMA_PT, kita)] + lain):
        p.teks(106, y - 6, nama); p.teks(85, y, i + 1)
        for s, x in kol:
            if c.get(s):
                p.teks(x + 3, y, c[s])
        p.teks(523, y, sum(c.values())); p.teks(106, y + 6, f"({kode})")
        y += 24
    p.halaman(True)
    for s, x in [("Daftar", 291), ("Judul", 328), ("Peserta PIMNAS ke", 360), ("-", 463), (f"38 Tahun {TAHUN}", 467)]:
        p.teks(x, 100, s)
    for s, x in [("No", 82), ("Bidang", 121), ("Perguruan Tinggi (Kode PT)", 183), ("Nama Ketua (NIM)", 355), ("Judul", 609)]:
        p.teks(x, 115, s)
    y = 140
    for i, t in enumerate(d["pimnas"]):
        k = t["ketua_pengumuman"]
        p.teks(86, y, i + 1); p.teks(108, y, f"PKM{t['bidang']}"); p.teks(179, y, f"{NAMA_PT} ({KODE_PT})", 5)
        p.teks(334, y, f"{k['nama'].upper()[:18]} ({k['nrp']})", 5); p.teks(479, y, t["judul_akhir"], 4)
        y += 14
    p.simpan("Peserta PIMNAS (contoh).pdf")
    return kita


def pdf_penilaian(d):
    p = Pdf()
    didanai = {id(t) for t in d["didanai"]}
    ins = {id(t) for t in d["insentif"]}
    blok = 0
    for t in d["akun"]:
        if blok % 2 == 0:
            p.halaman()
        y0 = 40 + (blok % 2) * 390
        k = t.get("ketua_pengumuman", t["anggota"][0])
        pendanaan = t["bidang"] in PENDANAAN
        lolos = id(t) in didanai or id(t) in ins or t["nasional"] >= 1050
        skema = f"Skema pendanaan / PKM 8 Bidang / PKM{t['bidang']}" if pendanaan else f"Skema insentif / {NAMA_BIDANG[t['bidang']]} / PKM{t['bidang']}"
        baris = [[("Hasil Penilaian", 200)], [(f"Program Kreativitas Mahasiswa Tahun {TAHUN}", 160)], [(f"No urut. {1000 + blok}", 60)],
                 [("Perguruan Tinggi", 60), (f": {KODE_PT} / {NAMA_PT}", 200)], [("Bidang kegiatan", 60), (f": {skema}", 200)],
                 [("Ketua Tim", 60), (f": {k['nrp']} / {k['nama'].upper()}", 200)], [("Dosen pendamping", 60), (f": {t['pembimbing'][0]} / {t['pembimbing'][1]}", 200)],
                 [("Judul Proposal", 60), (f": {t['judul_akhir']}", 200)], [("(1) PROPOSAL", 60)], [("Validasi Pimpinan : Ya", 60)],
                 [("(2) PENILAIAN TAHAP 1", 60)], [("Kelolosan", 60), (": Ya" if lolos else ": Tidak", 200)]]
        if lolos:
            baris += [[("(3) PENILAIAN TAHAP 2", 60)], [("Total Nilai", 100), (str(t["nasional"]), 500)]]
        baris += [[("(4) PENDANAAN", 60)], [("Disetujuai Belmawa (Rp.)", 60), (":", 200)] + ([(str(t["dana"]), 220)] if id(t) in didanai else [])]
        for i, isi in enumerate(baris):
            for s, x in isi:
                p.teks(x, y0 + i * 14, s, 7)
        blok += 1
    p.simpan("Hasil Penilaian (contoh).pdf")


def html_tempel(d):
    HU = ["No.", "Pengusul", "Judul", "Isian identitas", "", "Bidang", "Status Submit", "Validasi dosen", "Validasi pimpinan", "Aksi"]
    esc = lambda s: str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    baris = []
    for i, t in enumerate(d["akun"]):
        k = t["anggota"][0]
        isian, submit, dosen, pimpinan = t["simbel"]
        isi = "Isian identitas sudah lengkap" if isian == "lengkap" else "1. Harap melengkapi luaran, 2. Harap melengkapi biaya proposal"
        sel = [f"{i + 1}.", f"{esc(k['nama'].upper())} - {k['nrp']}<div>{esc(k['prodi'])}</div>", esc(t["judul_akhir"]), isi, "",
               NAMA_BIDANG[t["bidang"]], submit, dosen, pimpinan, "<button>Detail</button>"]
        baris.append("<tr>" + "".join(f"<td>{c}</td>" for c in sel) + "</tr>")
    tabel = f"<table><thead><tr>{''.join(f'<th>{h}</th>' for h in HU)}</tr></thead><tbody>{''.join(baris)}</tbody></table>"
    (DEMO / "Tempel Simbelmawa (contoh).html").write_text(
        f"<!DOCTYPE html><html lang=\"id\"><head><meta charset=\"utf-8\"><title>{TANDA}</title></head><body>"
        f"<p><strong>{TANDA}</strong>. Seleksi seluruh tabel di bawah, tekan Ctrl+C, lalu tempel di kotak \"Tempel dari Simbelmawa\" "
        f"di halaman Unggah Data.</p>{tabel}</body></html>", encoding="utf-8", newline="\n")
    return tabel


# ---------------------------------------------------------------- acuan (dihitung terpisah dari JS)
def acuan(d, hmd_data, rekap_dana, rekap_ins, pimnas_kita):
    def peringkat(semua):
        tot = {x[0]: sum(x[2].values()) for x in semua}
        return 1 + sum(1 for n in tot.values() if n > tot[KODE_PT])
    pr_dana, pr_ins = peringkat(rekap_dana), peringkat(rekap_ins)
    hmd_nim = lambda nrp: next(p[3] for p in d["gen"].prodi if p[0] == nrp[:4])
    # Juara Umum & mahasiswa terbanyak: didanai + insentif, HMD dari NIM ketua di pengumuman
    dana = d["didanai"] + d["insentif"]
    per = collections.defaultdict(lambda: [0, 0.0])
    for t in dana:
        h = hmd_nim(t["ketua_pengumuman"]["nrp"])
        per[h][0] += 1
        per[h][1] += t["rata"]
    top = max(per.values())
    juara_umum = sorted(h for h, v in per.items() if v == top)
    mhs = collections.Counter(m["hmd"] for t in dana for m in t["anggota"])
    mtop = max(mhs.values())
    # Terkontributif: proposal ber-akun per HMD ketua Liga
    akun_hmd = collections.defaultdict(list)
    for t in d["akun"]:
        akun_hmd[t["anggota"][0]["hmd"]].append(t["rata"])
    dasar = {h: (len(v), hmd_data[h]["mahasiswa"], sum(v)) for h, v in akun_hmd.items() if h in hmd_data}
    qmax = max(n / m for n, m, _ in dasar.values())
    skor_k = {h: (0.4 * (n / m) / qmax + 0.6 * tot / (700 * n)) * 100 for h, (n, m, tot) in dasar.items()}
    # Terprogresif
    liga = collections.Counter(t["anggota"][0]["hmd"] for t in d["bersih"])
    mhs_liga = collections.Counter()
    seen = set()
    for t in d["bersih"]:
        for m in t["anggota"]:
            if m["nrp"] not in seen:
                seen.add(m["nrp"]); mhs_liga[m["hmd"]] += 1
    batas = lambda x: max(0.0, min(1.0, x))
    skor_p = {h: 15 * v["poin1"] + 20 * v["poin2"] + 20 * batas(len(akun_hmd[h]) / liga[h]) + 10 * batas(mhs_liga[h] / v["mahasiswa"])
              + 10 * batas(v["pengurusIkut"] / v["pengurus"]) + 25 * (1 if v["database"] else 0) for h, v in hmd_data.items() if liga[h]}
    terbaik = lambda s: sorted(h for h, v in s.items() if abs(v - max(s.values())) < 1e-9)
    # medali emas per skema: nilai Liga + nilai nasional, tim didanai + insentif
    emas = {}
    for k in NAMA_BIDANG:
        ts = [t for t in dana if t["bidang"] == k]
        if ts:
            m = max(t["rata"] + t["nasional"] for t in ts)
            emas[k] = sorted(" ".join(t["judul_akhir"].split()).lower() for t in ts if t["rata"] + t["nasional"] == m)
    return {
        "pendaftar": len(d["baris_tim"]), "setelahUjiCoba": len(d["baris_tim"]) - len(d["uji"]), "bersih": len(d["bersih"]),
        "bernilai": len(d["bernilai"]), "minimal300": sum(1 for t in d["bernilai"] if t["rata"] >= 300),
        "calonAkun": len(d["calon"]), "akun": len(d["akun"]),
        "didanai": len(d["didanai"]), "insentif": len(d["insentif"]), "pimnas": sum(pimnas_kita.values()),
        "peringkatPendanaan": pr_dana, "peringkatInsentif": pr_ins,
        "juara": {"juaraUmum": juara_umum, "mahasiswaTerbanyak": sorted(h for h, n in mhs.items() if n == mtop),
                  "terkontributif": terbaik(skor_k), "terprogresif": terbaik(skor_p), "medaliEmas": emas},
    }


def xlsx_riwayat():
    """Database manual KSN SINTETIS 2023–2024 (bentuk sama dengan "Database Pendanaan & PIMNAS 3 Tahun Terakhir.xlsx").
    Seed acak sendiri; NRP angkatan 19–20 urut 9xxx supaya tidak bertabrakan dengan data contoh 2025."""
    g = Gen()
    g.r = random.Random(2023)
    r = g.r
    urut = collections.Counter()

    def mhs(angkatan):
        kode, nama_prodi, dept, hmd = r.choice(g.prodi)
        urut[(kode, angkatan)] += 1
        return g.nama(), f"{kode}{angkatan}1{9000 + urut[(kode, angkatan)]}", f"Departemen {dept}"

    hasil = {}
    lembar = []
    for tahun, n_dana, n_ins, angkatan in [(2023, 22, 4, "19"), (2024, 18, 0, "20")]:
        tim = []
        for i in range(n_dana + n_ins):
            kode = r.choice(["AI", "GFT"]) if i >= n_dana else r.choice(PENDANAAN)
            tim.append({"kode": 100 + i, "bidang": kode, "judul": g.judul(), "anggota": [mhs(angkatan) for _ in range(r.randint(3, 5))]})
        pimnas = r.sample(tim[:n_dana], 6) + ([tim[n_dana]] if n_ins else [])
        dana = [["Kode Tim", "Bidang PKM", "Nama", "NRP", "Departemen", "Judul", "Dosen Pendamping"]]
        for t in tim:
            for j, (nama, nrp, dept) in enumerate(t["anggota"]):
                dana.append([t["kode"], f"PKM {t['bidang']}", nama, nrp, dept, t["judul"], "Dosen Contoh"] if j == 0 else [None, None, nama, nrp, dept, None, None])
        pim = [["Bidang", "Kelas PIMNAS", "Nama", "NRP", "Departemen", "Judul", "Dosen Pendamping"]]
        for k, t in enumerate(pimnas):
            for j, (nama, nrp, dept) in enumerate(t["anggota"]):
                pim.append([f"PKM {t['bidang']}", f"PKM {t['bidang']} {k % 4 + 1}", nama, nrp, dept, t["judul"], "Dosen Contoh"] if j == 0 else [None, None, nama, nrp, dept, None, None])
        lembar += [(f"Pendanaan {tahun}", dana), (f"PIMNAS {tahun}", pim)]
        hasil[str(tahun)] = {"didanai": n_dana, "insentif": n_ins, "pimnas": len(pimnas)}
    tulis_xlsx("Database Pendanaan dan PIMNAS (contoh).xlsx", lembar)
    return hasil


KELAS_PIMNAS = {"RE": 5, "RSH": 3, "K": 3, "PM": 3, "KC": 2, "PI": 1, "KI": 1, "VGK": 1, "GFT": 1}


def xlsx_awarding(d):
    """Rekap awarding PIMNAS SINTETIS berbentuk template KSN (sheet Awarding). PT peserta: PT kita + 15 PT contoh.
    Skor PT = 0,8*(3E+2P+1B) presentasi + 0,2*(3E+2P+1B) poster; Favorit tidak dihitung."""
    r = random.Random(3838)
    pt = [NAMA_PT] + [n for _, n in PT_LAIN[:15]]
    bobot = [3] + [r.randint(1, 4) for _ in pt[1:]]
    kita_per_bidang = {}
    for t in d["pimnas"]:
        kita_per_bidang.setdefault(t["bidang"], []).append(t["ketua_pengumuman"]["nrp"])
    baris = [["Penilaian", "Bidang", "Kelas", "EMAS", "PERAK", "PERUNGGU", "FAVORIT", "Tim kita"]]
    hit = collections.defaultdict(collections.Counter)
    for pen in ("Presentasi", "Poster"):
        awal = True
        for bid, n in KELAS_PIMNAS.items():
            for k in range(1, n + 1):
                pilih = r.choices(pt, bobot, k=4)
                tim = ";".join(f"{m}:{kita_per_bidang[bid][0]}" for m, x in zip(("emas", "perak", "perunggu"), pilih) if x == NAMA_PT and kita_per_bidang.get(bid))
                baris.append([pen if awal else None, bid if k == 1 else None, k, *pilih, tim or None])
                awal = False
                for m, x in zip(("emas", "perak", "perunggu"), pilih[:3]):
                    hit[x][f"{m}_{pen.lower()}"] += 1
    tulis_xlsx("Awarding PIMNAS (contoh).xlsx", [("Awarding", baris)])
    skor = {p: (8 * (3 * c["emas_presentasi"] + 2 * c["perak_presentasi"] + c["perunggu_presentasi"])
                + 2 * (3 * c["emas_poster"] + 2 * c["perak_poster"] + c["perunggu_poster"])) / 10 for p, c in hit.items()}
    urut = sorted(skor.items(), key=lambda x: (-x[1], x[0]))
    return {"peringkat1": urut[0][0], "skor1": urut[0][1], "skorKita": skor.get(NAMA_PT, 0),
            "peringkatKita": 1 + sum(1 for v in skor.values() if v > skor.get(NAMA_PT, 0) + 1e-9)}


def xlsx_prestasi():
    """Rekap prestasi kontingen PIMNAS 2024 SINTETIS (bentuk "Rekap Prestasi Kontingen PIMNAS 37 (2024).xlsx")."""
    g = Gen()
    g.r = random.Random(2024)
    baris = [["Bidang dan Kelas", "Judul PKM", "Nama Mahasiswa", "NIM", "Departemen", "Dosen Pembimbing", "Departemen Dosen Pembimbing", "Penghargaan", "Juara", None],
             [None, None, None, None, None, None, None, None, "Presentasi", "Poster"]]
    juara = [("RE", 2, "Emas", "Perak"), ("K", 1, None, "Emas"), ("KC", 2, "Perunggu", None), ("PM", 3, "Perak", "Perak"), ("RSH", 1, None, None)]
    hit = collections.Counter()
    for bid, kelas, pres, pos in juara:
        baris.append([f"PKM-{bid} ({kelas})", g.judul(), g.nama(), f"500320{9000 + kelas}", "Statistika", "Dosen Contoh", "Departemen Statistika", None, pres, pos])
        for pen, m in (("presentasi", pres), ("poster", pos)):
            if m:
                hit[m.lower()] += 1
    tulis_xlsx("Rekap Prestasi Kontingen PIMNAS 2024 (contoh).xlsx", [("Sheet1", baris)])
    return dict(hit)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    DEMO.mkdir(exist_ok=True)
    d = bangun()
    xlsx_data_tim(d); xlsx_data_tim_ringkas(d); xlsx_perangkingan(d); xlsx_review(d); xlsx_calon(d)
    hmd = data_hmd(d); xlsx_hmd(d, hmd)
    rekap_dana = pdf_pendanaan(d); rekap_ins = pdf_insentif(d); pimnas_kita = pdf_pimnas(d); pdf_penilaian(d)
    html_tempel(d)
    a = acuan(d, hmd, rekap_dana, rekap_ins, pimnas_kita)
    a["riwayat"] = xlsx_riwayat()
    a["awarding"] = xlsx_awarding(d)
    a["prestasi2024"] = xlsx_prestasi()
    (DEMO / "acuan-demo.json").write_text(json.dumps(a, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    berkas = []
    for nama, jenis in [("Data Tim (contoh).xlsx", "xlsx"), ("Laporan Review (contoh).xlsx", "xlsx"), ("Perangkingan (contoh).xlsx", "xlsx"),
                        ("Calon Akun Simbelmawa (contoh).xlsx", "xlsx"),
                        ("Data HMD (contoh).xlsx", "xlsx"), ("Pengumuman Pendanaan (contoh).pdf", "pdf"), ("Pengumuman Insentif (contoh).pdf", "pdf"),
                        ("Peserta PIMNAS (contoh).pdf", "pdf"), ("Hasil Penilaian (contoh).pdf", "pdf"), ("Tempel Simbelmawa (contoh).html", "tempel"),
                        ("Database Pendanaan dan PIMNAS (contoh).xlsx", "xlsx"), ("Rekap Prestasi Kontingen PIMNAS 2024 (contoh).xlsx", "xlsx"),
                        ("Awarding PIMNAS (contoh).xlsx", "xlsx")]:
        berkas.append({"nama": nama, "jenis": jenis, "base64": base64.b64encode((DEMO / nama).read_bytes()).decode()})
    (DEMO / "data-contoh.js").write_text(
        "// DIBUAT OTOMATIS oleh tools/buat_data_sintetis.py — DATA SINTETIS, bukan data asli. Jangan diedit manual.\n"
        f"export const TAHUN = {TAHUN};\n"
        f"export const BERKAS = {json.dumps(berkas, ensure_ascii=False)};\n", encoding="utf-8", newline="\n")
    print(json.dumps({k: v for k, v in a.items() if k != "juara"}, ensure_ascii=False))
    print("juara:", json.dumps(a["juara"], ensure_ascii=False)[:400])


if __name__ == "__main__":
    main()
