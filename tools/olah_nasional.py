"""Olah pengumuman PKM nasional (PDF resmi) menjadi data/nasional.js: angka per perguruan tinggi per bidang per tahun.

Pakai:  python -I tools/olah_nasional.py
Sumber: PDF di folder lokal (tidak masuk repo; berisi nama mahasiswa). Yang ditulis hanya angka, kode PT, dan nama PT.
Setiap dokumen rekap wajib cocok dengan Grand Total di PDF itu sendiri; bila tidak, skrip berhenti dengan galat.
"""
import collections
import json
import re
import sys
from datetime import date
from pathlib import Path

import openpyxl

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "tools"))
from spek_nasional import CATATAN_TAHUN, DOKUMEN, PETA  # noqa: E402
from tabel_pdf import baca_daftar, baca_rekap  # noqa: E402

CFG = json.loads((AKAR / "local" / "config.json").read_text(encoding="utf-8")) if (AKAR / "local" / "config.json").exists() else {}
UNDUHAN = Path(CFG.get("folder_unduhan", Path.home() / "Downloads"))  # atur di local/config.json bila berbeda
FOLDER = Path(CFG.get("folder_nasional", UNDUHAN / "Pengumuman PKM Nasional"))
ITS = "002002"
SINGKATAN = {"ipb university": "institut pertanian bogor", "telkom university": "universitas telkom", "universitias": "universitas"}


# sama dengan POLA_LEMBAGA di js/core/nasional.js (pemeriksa halaman)
POLA_LEMBAGA = re.compile(r"^((Universitas|Institut|Politeknik|Sekolah Tinggi|S\.T\.|Akademi|AMIK|STIKES|STIE|STMIK|STKIP|STIKI|STISIPOL|STISIP|STIMIK|STIA|STIP|Stba|IKIP|IPB)"
                          r"(?![^\W\d_])[\w .,'`()&/-]{0,140}|[^\W\d_][\w .'-]{1,59} (University|Institute|Polytechnic))$")
UMUM = {"universitas", "institut", "politeknik", "sekolah", "tinggi", "akademi", "negeri", "teknologi", "islam", "pendidikan",
        "muhammadiyah", "indonesia", "pertanian", "kesehatan", "ilmu", "dan", "sains", "seni", "nasional", "stikes", "stkip"}


CATATAN_GLOBAL = collections.defaultdict(set)


class GagalCocok(Exception):
    pass


def jalur_berkas(b):
    if b.startswith("#"):
        return AKAR / "data" / "sumber" / b[1:]  # rekap publik yang ikut di repo
    return UNDUHAN / b[1:] if b.startswith("@") else FOLDER / b


def kunci_nama(n):
    t = re.sub(r"\(\d{6}\)", "", str(n or "")).lower()
    t = t.replace("&", " dan ").replace("-", " ")
    t = re.sub(r"[^a-z0-9 ]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    for a, b in SINGKATAN.items():
        t = re.sub(rf"\b{a}\b", b, t)
    return t


# nama lengkap yang mirip PT lain tetapi lembaganya berbeda/meragukan: jangan ditebak
JANGAN_TEBAK = {"universitas al azhar", "sekolah tinggi farmasi indonesia perintis padang", "sekolah tinggi ilmu kesehatan bali"}


# nama sama tetapi kampusnya berbeda (kode wilayah 07 = Jawa Timur, 10 = Riau): diberi nama tampil sendiri, tidak digabung
NAMA_TETAP = {"073132": "Sekolah Tinggi Ilmu Kesehatan Hang Tuah Surabaya", "103061": "Sekolah Tinggi Ilmu Kesehatan Hang Tuah Pekanbaru"}


def kode_berganti(nama):
    """Kode lama -> kode terbaru untuk kampus bernama sama yang kodenya berganti (pemekaran wilayah LLDIKTI, menjadi PTN).
    nama: kode -> (nama tampil, tahun terakhir dipakai)."""
    kelompok = collections.defaultdict(list)
    for kode, (n, th) in nama.items():
        kelompok[kunci_nama(n)].append((th, kode))
    return {kode: max(isi)[1] for isi in kelompok.values() if len(isi) > 1 for _, kode in isi if kode != max(isi)[1]}


def gabung_entri(a, b):
    """Jumlahkan dua entri satu PT (total, dana, tanpaRincian, bidang, medali) secara rekursif."""
    if a is None or b is None:
        return b if a is None else a
    if isinstance(a, dict):
        return {k: gabung_entri(a.get(k), b.get(k)) for k in [*a, *(k for k in b if k not in a)]}
    return a + b


def satukan_kode(per_kode, ganti):
    hasil = {}
    for kode, v in per_kode.items():
        k = ganti.get(kode, kode)
        hasil[k] = gabung_entri(hasil[k], v) if k in hasil else v
    return hasil


class DaftarPT:
    """Kode PT <-> nama; pencocokan nama tanpa kode (dokumen lama, daftar tim)."""

    def __init__(self):
        self.nama = {}          # kode -> nama tampil (terbaru)
        self.indeks = {}        # kunci nama -> kode
        self.tak_dikenal = collections.Counter()
        self.alias = collections.defaultdict(set)  # kode -> nama lain yang pernah dipakai
        self.tebakan = collections.Counter()  # (nama, kode) yang dicocokkan lewat potongan/gabungan nama: untuk ditinjau

    def daftar(self, kode, nama, tahun):
        if not kode or not nama or not POLA_LEMBAGA.match(re.sub(r"\s*\(\d{6}\)", "", nama).strip()):
            return  # nama terpotong (mis. "Negeri Laut") tidak dijadikan nama/alias; angkanya tetap terikat kode PT
        k = kunci_nama(nama)
        if k:
            self.indeks.setdefault(k, kode)
            self.alias[kode].add(re.sub(r"\s*\(\d{6}\)", "", nama).strip())
            if kode not in self.nama or tahun >= self.nama[kode][1]:
                self.nama[kode] = (re.sub(r"\s*\(\d{6}\)", "", nama).strip(), tahun)

    def cari(self, nama):
        """Kode untuk nama (cocok persis, lalu himpunan kata unik). None bila tidak ketemu."""
        m = re.search(r"\((\d{6})\)", nama or "")
        if m:
            return m.group(1)
        k = kunci_nama(nama)
        if not k:
            return None
        if k in self.indeks:
            return self.indeks[k]
        kata = set(k.split())
        if kata <= UMUM or k in JANGAN_TEBAK:
            return None  # potongan generik ("universitas", "negeri") cocok ke banyak PT: jangan ditebak
        # potongan nama ("gadjah", "teknologi nopember"): PT yang semua kata potongannya ada di namanya, harus unik
        calon = {kode for kk, kode in self.indeks.items() if kata <= set(kk.split())}
        if len(calon) == 1:
            kode = calon.pop()
            self.tebakan[(nama, kode)] += 1
            return kode
        # gabungan dua nama (sambungan baris tetangga): nama PT terpanjang yang termuat utuh, harus unik
        termuat = sorted(((len(kk), kode) for kk, kode in self.indeks.items() if f" {kk} " in f" {k} "), reverse=True)
        if termuat and (len(termuat) == 1 or termuat[0][0] > termuat[1][0]):
            self.tebakan[(nama, termuat[0][1])] += 1
            return termuat[0][1]
        return None


def peta_bidang(lab):
    return PETA.get(re.sub(r"\s", "", lab.upper()))


def olah_rekap(s, reg):
    opsi = {k: s[k] for k in ("jangkar_kode", "jarak_maks", "rata", "x_nama_tetap", "peka_huruf", "min_cocok", "kunci_total") if k in s}
    r, total = baca_rekap(jalur_berkas(s["berkas"]), range(s["hal"], s.get("hal_akhir", s["hal"] + 40) + 1), s["kolom"], **opsi)
    if not s.get("tanpa_grand"):
        if total is None:
            raise GagalCocok(f"{s['berkas']}: baris Grand Total tidak ditemukan")
        hilang = [k for k in s["kolom"] if total.get(k) is None and k not in s.get("tanpa_total_kolom", ())]
        if hilang:
            raise GagalCocok(f"{s['berkas']}: kolom {hilang} tidak terbaca di baris Grand Total")
        bebas = [k for k in s.get("tanpa_total_kolom", ()) if k != "Total"]
        if bebas and "Total" in s["kolom"]:  # kolom tanpa Grand Total sendiri: per baris wajib berjumlah = kolom Total
            salah = [x["nama"] for x in r if sum(x["nilai"].get(k, 0) for k in bebas) != x["nilai"].get("Total", 0)]
            if salah:
                raise GagalCocok(f"{s['berkas']}: jumlah {bebas} ≠ Total pada {len(salah)} baris, mis. {salah[:2]}")
        jum = {k: sum(x["nilai"].get(k, 0) for x in r) for k in s["kolom"]}
        beda = {k: (jum[k], total[k]) for k in s["kolom"] if total.get(k) is not None and jum[k] != total[k]}
        if beda:
            raise GagalCocok(f"{s['berkas']}: tidak cocok dengan Grand Total {beda}")
    hasil = {}
    for x in r:
        kode = x["kode"] or (re.search(r"\((\d{6})\)", x["nama"]).group(1) if re.search(r"\((\d{6})\)", x["nama"]) else None)
        if kode:
            reg.daftar(kode, x["nama"], s["tahun"])
        hasil_x = {"nama": x["nama"], "kode": kode, "bidang": {}, "total": 0, "dana": None}
        for lab, v in x["nilai"].items():
            b = peta_bidang(lab)
            if b == "GFT" and re.sub(r"[\s-]", "", lab.upper()) in ("PKMGT", "PKMGFK"):
                CATATAN_GLOBAL[s["tahun"]].add("Skema lama PKM-GT dan PKM-GFK dihitung sebagai GFT.")
            if b:
                hasil_x["bidang"][b] = hasil_x["bidang"].get(b, 0) + v
            elif lab.lower() == "pendanaan":
                hasil_x["dana"] = v
        jumlah_bidang = sum(hasil_x["bidang"].values())
        total_lab = next((x["nilai"][l] for l in ("Judul", "Proposal", "Jumlah") if l in x["nilai"]), None)
        if s["jenis"] == "pimnas" and "Total" in x["nilai"]:
            total_lab = x["nilai"]["Total"]
        hasil_x["total"] = jumlah_bidang if jumlah_bidang else (total_lab or 0)
        if not jumlah_bidang:
            hasil_x["bidang"] = None  # dokumen hanya mencantumkan total per PT (Vokasi 2022, 2024)
        hasil.setdefault(id(x), hasil_x)
    return list(hasil.values())


def olah_daftar(s, reg, sk=False):
    opsi = dict(x_pt=s["x_pt"], kolom_extra=s.get("kolom_extra"), pita_bawah=s.get("pita_bawah", False), pt_blok=s.get("pt_blok", False), jarak_blok=s.get("jarak_blok", 16))
    if s.get("bidang_dari_bagian"):
        opsi["kunci_bagian"] = lambda t: (m.group(1) if (m := re.match(r"^\d+\.\s*(PKM [A-Za-z ]+)$", t.strip())) else None)
    if sk:
        opsi.update(x_jangkar=s["x_jangkar"], pola_jangkar=s["pola_jangkar"],
                    kunci_bagian=lambda t: ("poster" if re.search(r"kelas\s+poster", t, re.I) else "presentasi" if re.search(r"kelas\s+presentasi", t, re.I) else None))
    r = baca_daftar(jalur_berkas(s["berkas"]), range(s["halaman"][0], s["halaman"][1] + 1), **opsi)
    return r


NAMA_BIDANG_PANJANG = {"kewirausahaan": "K", "karsa cipta": "KC", "karya inovatif": "KI", "penerapan iptek": "PI", "pengabdian": "PM",
                       "riset eksakta": "RE", "riset sosial": "RSH", "video gagasan": "VGK", "gagasan futuristik": "GFT", "artikel ilmiah": "AI"}


def bidang_teks(t):
    t = (t or "").strip()
    m = re.search(r"\bPKM[-\s]?([A-Z]+?)(?:[-\s]?\d+)?\b", t.upper())
    if m and peta_bidang("PKM" + m.group(1)):
        return peta_bidang("PKM" + m.group(1))
    kecil = t.lower()
    return next((v for k, v in NAMA_BIDANG_PANJANG.items() if k in kecil), None)


def raih(x, cara):
    if cara == "no":
        return {"1": "emas", "2": "perak", "3": "perunggu"}.get(x["no"])
    t = (x["kolom"].get("raih") or "").lower()
    m = re.search(r"juara\s*([123])\b", t)  # angka peringkat lebih andal dari kata yang bisa terpotong
    if m:
        return {"1": "emas", "2": "perak", "3": "perunggu"}[m.group(1)]
    if "favorit" in t:  # "Juara Favorite" (kata medali di sel ini bisa sisa baris tetangga)
        return "favorit"
    for k in ("perunggu", "perak", "emas"):
        if k in t:
            return k
    return None


def baca_medali_csv(f):
    """Rekap medali per kelas (data/sumber/*.csv, hanya nama PT). Sel medali kosong dikembalikan dengan pt "" agar tercatat."""
    hasil, pen = [], None
    for baris in Path(f).read_text(encoding="utf-8").splitlines()[1:]:
        k = [x.strip() for x in baris.split(";")] + [""] * 7
        pen = (k[0] or pen or "").lower()
        for i, med in ((3, "emas"), (4, "perak"), (5, "perunggu"), (6, "favorit")):
            for n in k[i].split("|"):  # Favorit bisa lebih dari satu per kelas (mulai 2026)
                if n or med != "favorit":
                    hasil.append({"pt": n.strip(), "penilaian": pen, "raih": med})
    return hasil


def olah_awarding(s):
    wb = openpyxl.load_workbook(jalur_berkas(s["berkas"]), data_only=True)
    ws = wb["Awarding"]
    pen = None
    hasil = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        if r[0]:
            pen = str(r[0]).strip().lower()
        if r[2] is None or pen not in ("presentasi", "poster"):
            continue
        for i, med in ((3, "emas"), (4, "perak"), (5, "perunggu"), (6, "favorit")):
            n = re.sub(r"\s+", " ", str(r[i] or "")).strip()
            if n:
                hasil.append({"pt": n, "penilaian": pen, "raih": med})
    return hasil


def cek_medali(n, lewat, berkas):
    """Tiap kategori (presentasi/poster): emas = perak = perunggu, termasuk medali yang dilewati. Favorit tidak dicek."""
    for pen in ("presentasi", "poster"):
        jml = {m: n[(pen, m)] + lewat[(pen, m)] for m in ("emas", "perak", "perunggu")}
        if len(set(jml.values())) > 1:
            raise GagalCocok(f"{berkas}: jumlah medali {pen} timpang {jml}")


def skor_medali(v):
    """Skor awarding (sama dengan js/core/awarding.js): 80% presentasi + 20% poster, emas 3, perak 2, perunggu 1; favorit tidak dihitung."""
    t = lambda c: 3 * c.get("emas", 0) + 2 * c.get("perak", 0) + c.get("perunggu", 0)
    return round((8 * t(v["presentasi"]) + 2 * t(v["poster"])) / 10, 1)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    reg = DaftarPT()
    data = collections.defaultdict(dict)  # tahun -> jenis -> kode -> {...}
    catatan = collections.defaultdict(list)
    sumber = []
    # 1) rekap (punya kode PT) dulu, supaya daftar nama PT lengkap untuk dokumen tanpa kode
    urut = sorted(DOKUMEN, key=lambda s: (s["cara"] != "rekap", s["tahun"]))
    tanpa_kode = []
    for s in urut:
        sumber.append({"tahun": s["tahun"], "jenis": s["jenis"], "jalur": s["jalur"], "berkas": s["berkas"].lstrip("@#"), "url": s["url"]})
        if s["cara"] == "rekap":
            for x in olah_rekap(s, reg):
                tanpa_kode.append((s, x)) if not x["kode"] else _tambah(data, s, x["kode"], x)
            print(f"✓ {s['berkas'].lstrip('@#'):48} cocok")
    for s, x in tanpa_kode:
        kode = reg.cari(x["nama"])
        if not kode:
            reg.tak_dikenal[x["nama"]] += 1
            kode = "NAMA:" + x["nama"]
        _tambah(data, s, kode, x)
    # 2) daftar tim PIMNAS dan SK pemenang
    medali = collections.defaultdict(lambda: collections.defaultdict(lambda: {"presentasi": collections.Counter(), "poster": collections.Counter()}))
    for s in urut:
        if s["cara"] == "daftar-tim":
            r = olah_daftar(s, reg)
            for x in r:
                kode = reg.cari(x["pt"])
                if not kode:
                    reg.tak_dikenal[x["pt"]] += 1
                    catatan[s["tahun"]].append(f"{s['berkas']}: tim dengan nama PT tidak terbaca utuh tidak dihitung per PT")
                    kode = "?"
                b = bidang_teks(x["kolom"].get("bidang") or x["bagian"] or "")
                d = data[s["tahun"]].setdefault(s["jenis"], {}).setdefault(kode, {"total": 0, "bidang": {}})
                d["total"] += 1
                if b:
                    d["bidang"][b] = d["bidang"].get(b, 0) + 1
            its = data[s["tahun"]][s["jenis"]].get(ITS, {}).get("total")
            print(f"✓ {s['berkas']:48} {len(r)} tim, ITS {its}")
        elif s["cara"] in ("sk-pemenang", "awarding", "rekap-csv"):
            r = olah_daftar(s, reg, sk=True) if s["cara"] == "sk-pemenang" else baca_medali_csv(jalur_berkas(s["berkas"])) if s["cara"] == "rekap-csv" else olah_awarding(s)
            n, lewat = collections.Counter(), collections.Counter()
            for x in r:
                med = raih(x, s.get("raih_dari")) if s["cara"] == "sk-pemenang" else x["raih"]
                pen = x["bagian"] if s["cara"] == "sk-pemenang" else x["penilaian"]
                if not med or pen not in ("presentasi", "poster"):
                    catatan[s["tahun"]].append(f"{s['berkas'].lstrip('@#')}: satu baris pemenang tanpa peringkat/kategori terbaca")
                    continue
                if not x["pt"]:
                    catatan[s["tahun"]].append(f"Rekap medali {s['tahun']}: 1 medali {med} ({pen}) tidak terisi di sumbernya.")
                    lewat[(pen, med)] += 1
                    continue
                kode = reg.cari(x["pt"])
                if not kode:  # nama terpotong/tergabung: jangan ditebak, catat saja
                    reg.tak_dikenal[x["pt"]] += 1
                    catatan[s["tahun"]].append(f"{s['berkas'].lstrip('@#')}: 1 medali {med} ({pen}) tidak dihitung karena nama PT-nya tidak terbaca utuh")
                    lewat[(pen, med)] += 1
                    continue
                medali[s["tahun"]][kode][pen][med] += 1
                n[(pen, med)] += 1
            cek_medali(n, lewat, s["berkas"].lstrip("@#"))
            print(f"✓ {s['berkas'].lstrip('@#'):48} {dict(sorted(n.items()))}")
    # 3) kampus yang kodenya berganti disatukan ke kode terbarunya
    for kode, n in NAMA_TETAP.items():
        if kode in reg.nama:
            reg.nama[kode] = (n, reg.nama[kode][1])
    ganti = kode_berganti(reg.nama)
    for per_jenis in data.values():
        for j in per_jenis:
            per_jenis[j] = satukan_kode(per_jenis[j], ganti)
    for th in list(medali):
        medali[th] = satukan_kode({k: {p: dict(c) for p, c in v.items()} for k, v in medali[th].items()}, ganti)
    for lama, baru in ganti.items():
        reg.alias[baru] |= reg.alias[lama]
        del reg.nama[lama]
    print(f"{len(ganti)} kode lama disatukan: " + ", ".join(f"{a}->{b}" for a, b in sorted(ganti.items())))
    # 4) keluaran
    nama_pt = {k: {"nama": v[0], "alias": sorted(a for a in reg.alias[k] if kunci_nama(a) != kunci_nama(v[0]))} for k, v in reg.nama.items()}
    tahun = {}
    for th in sorted(set(data) | set(medali)):
        t = {j: data[th].get(j) for j in ("pendanaan", "insentif", "pimnas")}
        m = medali.get(th)
        t["medali"] = {k: {**{pen: dict(v[pen]) for pen in ("presentasi", "poster")}, "skor": skor_medali(v)} for k, v in m.items()} if m else None
        t["sumberMedali"] = next((s["sumber_label"] for s in DOKUMEN if s["tahun"] == th and s["jenis"] == "medali"), None)
        t["catatan"] = sorted(set(catatan.get(th, [])) | CATATAN_GLOBAL.get(th, set()) | set(CATATAN_TAHUN.get(th, [])))
        tahun[str(th)] = t
    keluar = {"versi": 1, "dibuat": date.today().isoformat(), "pt": nama_pt, "tahun": tahun,
              "sumber": sorted(sumber, key=lambda x: (x["tahun"], x["jenis"], x["jalur"]))}
    teks = ("// Data publik pengumuman PKM nasional (Kemdiktisaintek/BPTI), diolah tools/olah_nasional.py.\n"
            "// Hanya angka per perguruan tinggi, kode PT, dan nama PT. Dibuat otomatis: jangan diedit manual.\n"
            f"export const NASIONAL = {json.dumps(keluar, ensure_ascii=False, separators=(',', ':'))};\n")
    (AKAR / "data" / "nasional.js").write_text(teks, encoding="utf-8", newline="\n")
    print(f"\ndata/nasional.js: {len(teks) // 1024} KB, {len(nama_pt)} PT berkode")
    for th, t in tahun.items():
        ring = {j: (sum(v["total"] for v in t[j].values()), len(t[j]), (t[j].get(ITS) or {}).get("total")) if t[j] else None for j in ("pendanaan", "insentif", "pimnas")}
        med = {k: sum(sum(v[p].values()) for p in ("presentasi", "poster")) for k, v in (t["medali"] or {}).items()}
        print(f"  {th}: (judul, PT, ITS) {ring}; medali ITS {med.get(ITS)}")
    if reg.tebakan:
        laporan = AKAR / "local" / "cocok-nama-pt.txt"
        laporan.parent.mkdir(exist_ok=True)
        laporan.write_text("Nama PT tanpa kode yang dicocokkan lewat potongan/gabungan nama (periksa bila ragu):\n"
                           + "\n".join(f"{n}  ->  {k} {nama_pt.get(k, {}).get('nama', '')}  ({c}x)" for (n, k), c in reg.tebakan.most_common()) + "\n",
                           encoding="utf-8", newline="\n")
        print(f"\n{sum(reg.tebakan.values())} pencocokan nama ditebak dari potongan; daftar: {laporan.relative_to(AKAR)}")
    if reg.tak_dikenal:
        print(f"\nnama PT tidak dikenali ({sum(reg.tak_dikenal.values())} baris):", reg.tak_dikenal.most_common(15))
    return 0


def _tambah(data, s, kode, x):
    d = data[s["tahun"]].setdefault(s["jenis"], {}).setdefault(kode, {"total": 0, "bidang": {} if x["bidang"] is not None else None, "dana": None})
    d["total"] += x["total"]
    if x["bidang"] is not None:
        if d["bidang"] is None:
            d["bidang"] = {}
        for b, v in x["bidang"].items():
            d["bidang"][b] = d["bidang"].get(b, 0) + v
    else:
        CATATAN_GLOBAL[s["tahun"]].add(f"{s['jenis'].capitalize()} {s['jalur'].capitalize()} {s['tahun']} hanya mencantumkan total per PT; "
                                       "judul itu tidak masuk total per bidang.")
        d.setdefault("tanpaRincian", 0)
        d["tanpaRincian"] = d.get("tanpaRincian", 0) + x["total"]
    if x.get("dana"):
        d["dana"] = (d["dana"] or 0) + x["dana"]


if __name__ == "__main__":
    try:
        sys.exit(main())
    except GagalCocok as e:
        print("✘", e)
        sys.exit(1)
