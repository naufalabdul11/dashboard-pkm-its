"""Tes pembaca pengumuman nasional dengan PDF sintetis (tanpa data asli).

Pakai:  python -I tools/uji_olah_nasional.py   → keluar 0 bila semua lulus.
"""
import sys
import tempfile
from pathlib import Path

import pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parent))
import olah_nasional as o  # noqa: E402
from spek_nasional import PETA  # noqa: E402

LULUS, GAGAL = [], []


def tes(nama):
    def bungkus(f):
        try:
            f()
            LULUS.append(nama)
        except AssertionError as e:
            GAGAL.append(f"{nama}: {e}")
        except Exception as e:  # noqa: BLE001
            GAGAL.append(f"{nama}: {type(e).__name__}: {e}")
        return f
    return bungkus


def tulis(halaman, berkas):
    """halaman: list of list (x, y, teks)."""
    d = pymupdf.open()
    for isi in halaman:
        p = d.new_page(width=595, height=842)
        for x, y, t in isi:
            p.insert_text((x, y), t, fontsize=8)
    d.save(berkas)


def rekap_sintetis(berkas, grand=(5, 4, 3, 12)):
    kepala = [(30, 100, "No"), (60, 100, "Perguruan"), (110, 100, "Tinggi"), (300, 100, "K"), (340, 100, "PM"), (380, 100, "RE"), (420, 100, "Judul")]
    baris = [
        (1, ["Institut Teknologi", "Sepuluh Nopember"], (2, 1, 2, 5)),   # nama dua baris
        (2, ["Universitas Gadjah Mada"], (1, 2, 0, 3)),
    ]
    isi, y = list(kepala), 130
    for no, nama, nilai in baris:
        isi.append((30, y, str(no)))
        isi.append((60, y, nama[0]))
        for x, v in zip((300, 340, 380, 420), nilai):
            if v:
                isi.append((x, y, str(v)))
        for k, lanjut in enumerate(nama[1:], 1):
            isi.append((60, y + 11 * k, lanjut))
        y += 30
    isi += [(60, y, "Sub Total")] + [(x, y, str(v)) for x, v in zip((300, 340, 380, 420), (3, 3, 2, 8))]  # baris subtotal: diabaikan
    y += 30
    hal2 = list(kepala) + [(30, 130, "3"), (60, 130, "Universitas Hasanuddin")] + [(x, 130, str(v)) for x, v in zip((300, 340, 380, 420), (2, 1, 1, 4))]
    hal2 += [(60, 160, "Grand"), (95, 160, "Total")] + [(x, 160, str(v)) for x, v in zip((300, 340, 380, 420), grand) if v is not None]
    tulis([isi, hal2], berkas)


SPEK = dict(tahun=2099, jenis="pendanaan", jalur="gabung", cara="rekap", hal=1, hal_akhir=2, kolom=["K", "PM", "RE", "Judul"], url="-")


@tes("rekap: nama dua baris, subtotal diabaikan, total = Grand Total")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        o.FOLDER = Path(tmp)
        rekap_sintetis(Path(tmp) / "r.pdf")
        hasil = o.olah_rekap({**SPEK, "berkas": "r.pdf"}, o.DaftarPT())
        per = {x["nama"]: x for x in hasil}
        assert len(hasil) == 3, f"3 PT, dapat {len(hasil)}: {list(per)}"
        its = per.get("Institut Teknologi Sepuluh Nopember")
        assert its, f"nama dua baris digabung: {list(per)}"
        assert its["bidang"] == {"K": 2, "PM": 1, "RE": 2} and its["total"] == 5, its
        assert sum(x["total"] for x in hasil) == 12


@tes("rekap: Grand Total tidak cocok → GagalCocok yang menyebut dokumen")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        o.FOLDER = Path(tmp)
        rekap_sintetis(Path(tmp) / "salah.pdf", grand=(5, 4, 3, 13))
        try:
            o.olah_rekap({**SPEK, "berkas": "salah.pdf"}, o.DaftarPT())
        except o.GagalCocok as e:
            assert "salah.pdf" in str(e), str(e)
            return
        raise AssertionError("tidak ada galat")


@tes("rekap: kolom yang tidak terbaca di baris Grand Total → GagalCocok (tidak dilewati diam-diam)")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        o.FOLDER = Path(tmp)
        rekap_sintetis(Path(tmp) / "bolong.pdf", grand=(5, None, 3, 12))
        try:
            o.olah_rekap({**SPEK, "berkas": "bolong.pdf"}, o.DaftarPT())
        except o.GagalCocok as e:
            assert "PM" in str(e), str(e)
            return
        raise AssertionError("kolom PM tanpa Grand Total tidak memicu galat")


@tes("rekap: angka subtotal yang labelnya terpecah ke baris lain tidak menempel ke PT tetangga")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        o.FOLDER = Path(tmp)
        kep = [(30, 100, "No"), (60, 100, "Perguruan"), (110, 100, "Tinggi"), (300, 100, "K"), (340, 100, "PM"), (380, 100, "RE"), (420, 100, "Judul")]
        isi = kep + [(30, 130, "1"), (60, 130, "Universitas Alfa"), (380, 130, "2"), (420, 130, "2"),
                     (20, 152, "LLDIKTI-VII"), (380, 160, "2"), (420, 160, "2"), (20, 168, "Total"),
                     (30, 178, "2"), (60, 178, "Politeknik Beta"), (300, 178, "1"), (420, 178, "1"),
                     (60, 210, "Grand"), (95, 210, "Total"), (300, 210, "1"), (340, 210, "0"), (380, 210, "2"), (420, 210, "3")]
        tulis([isi], Path(tmp) / "sub.pdf")
        hasil = o.olah_rekap({**SPEK, "berkas": "sub.pdf", "hal_akhir": 1}, o.DaftarPT())
        per = {x["nama"]: x for x in hasil}
        assert per["Politeknik Beta"]["bidang"] == {"K": 1}, per["Politeknik Beta"]
        assert per["Universitas Alfa"]["bidang"] == {"RE": 2}, per["Universitas Alfa"]


@tes("rekap medali CSV: kategori/bidang diisi ke bawah, sel kosong dilewati tetapi dihitung, Favorit terpisah")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "m.csv"
        f.write_text("Penilaian;Bidang;Kelas;Emas;Perak;Perunggu;Favorit\nPresentasi;K;1;Universitas Alfa;;Politeknik Beta;Universitas Gama\n;;2;Politeknik Beta;Universitas Alfa;Universitas Gama\nPoster;K;1;Universitas Gama;Universitas Alfa;Universitas Alfa\n", encoding="utf-8")
        r = o.baca_medali_csv(f)
        assert [x for x in r if x["pt"] == ""] == [{"pt": "", "penilaian": "presentasi", "raih": "perak"}], r
        assert {"pt": "Politeknik Beta", "penilaian": "presentasi", "raih": "emas"} in r
        assert {"pt": "Universitas Gama", "penilaian": "poster", "raih": "emas"} in r
        assert sum(x["raih"] == "favorit" for x in r) == 1


@tes("medali: tiap kategori wajib emas = perak = perunggu (yang dilewati ikut dihitung), selain itu GagalCocok")
def _():
    import collections
    C = collections.Counter
    o.cek_medali(C({("poster", "emas"): 2, ("poster", "perak"): 2, ("poster", "perunggu"): 2, ("presentasi", "favorit"): 1}), C(), "a.pdf")
    o.cek_medali(C({("poster", "emas"): 1, ("poster", "perak"): 2, ("poster", "perunggu"): 2}), C({("poster", "emas"): 1}), "b.pdf")
    try:
        o.cek_medali(C({("poster", "emas"): 2, ("poster", "perak"): 1, ("poster", "perunggu"): 2}), C(), "c.pdf")
    except o.GagalCocok as e:
        assert "c.pdf" in str(e)
        return
    raise AssertionError("jumlah medali timpang tidak memicu galat")


@tes("daftar tim: hitung per PT, judul dan nama ketua tidak disimpan")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        o.FOLDER = Path(tmp)
        isi = [(30, 100, "No"), (60, 100, "Bidang"), (120, 100, "Nama"), (150, 100, "Ketua"), (250, 100, "Perguruan"), (300, 100, "Tinggi"), (420, 100, "Judul")]
        tim = [("1", "PKM-RE", "Budi Santoso", "Universitas Gadjah Mada", "Alat Rahasia A"),
               ("2", "PKM-K", "Sari Dewi", "Institut Teknologi", "Usaha Rahasia B"),
               ("3", "PKM-RE", "Andi Wijaya", "Universitas Gadjah Mada", "Riset Rahasia C")]
        y = 130
        for no, bd, ketua, pt, judul in tim:
            isi += [(30, y, no), (60, y, bd), (120, y, ketua), (250, y, pt), (420, y, judul)]
            if no == "2":
                isi.append((250, y + 11, "Sepuluh Nopember"))
            y += 30
        tulis([isi], Path(tmp) / "t.pdf")
        r = o.olah_daftar(dict(berkas="t.pdf", halaman=(1, 1), x_pt=(240, 410), kolom_extra={"bidang": (55, 110)}), o.DaftarPT())
        assert [x["pt"] for x in r] == ["Universitas Gadjah Mada", "Institut Teknologi Sepuluh Nopember", "Universitas Gadjah Mada"], [x["pt"] for x in r]
        assert [o.bidang_teks(x["kolom"]["bidang"]) for x in r] == ["RE", "K", "RE"]
        teks = repr(r)
        for rahasia in ("Budi", "Sari", "Andi", "Rahasia"):
            assert rahasia not in teks, f"'{rahasia}' ikut tersimpan"


@tes("peta bidang lama: PKM-PE→RE, PKM-PSH→RSH, PKM-T→PI, PKM-M→PM, PKM-GT/GFK→GFT (dicatat)")
def _():
    assert [PETA[k] for k in ("PKMPE", "PKMPSH", "PKMT", "PKMM", "PKMGT", "PKMGFK")] == ["RE", "RSH", "PI", "PM", "GFT", "GFT"]
    assert o.bidang_teks("PKM-KC") == "KC" and o.bidang_teks("PKMRE3") == "RE" and o.bidang_teks("PKM Riset Sosial Humaniora") == "RSH"


@tes("alias nama PT: singkatan, potongan unik, dan kode dalam kurung")
def _():
    reg = o.DaftarPT()
    reg.daftar("001002", "Institut Pertanian Bogor", 2024)
    reg.daftar("002002", "Institut Teknologi Sepuluh Nopember", 2024)
    reg.daftar("001001", "Universitas Gadjah Mada", 2024)
    assert reg.cari("IPB University") == "001002"
    assert reg.cari("Teknologi Nopember") == "002002"
    assert reg.cari("Universitas Gadjah Mada (001001)") == "001001"
    assert reg.cari("Universitas") is None, "potongan yang cocok ke banyak PT tidak boleh ditebak"
    assert ("Teknologi Nopember", "002002") in reg.tebakan, "pencocokan potongan nama dicatat untuk ditinjau"
    assert not any(n == "Universitas Gadjah Mada (001001)" for n, _ in reg.tebakan), "kode dalam kurung bukan tebakan"
    reg.daftar("002002", "Negeri Laut", 2023)
    assert "Negeri Laut" not in reg.alias["002002"], "nama terpotong tidak boleh jadi alias"


@tes("peringkat medali dari teks SK: angka juara diutamakan, Favorit dikenali")
def _():
    assert o.raih({"no": "Juara", "kolom": {"raih": "Juara 2 Setara Perak"}}, "teks") == "perak"
    assert o.raih({"no": "Juara", "kolom": {"raih": "Perunggu Juara Favorite"}}, "teks") == "favorit"
    assert o.raih({"no": "3", "kolom": {}}, "no") == "perunggu"
    assert o.skor_medali({"presentasi": {"emas": 1, "favorit": 4}, "poster": {"perak": 1}}) == 2.8


@tes("rekap: subtotal bernomor (\"3 Total 99\") dan nomor halaman (\"~ 2 ~\") bukan data PT; nama mirip tidak ditebak")
def _():
    with tempfile.TemporaryDirectory() as t:
        f = Path(t) / "r.pdf"
        tulis([[(30, 100, "No"), (60, 100, "Perguruan"), (110, 100, "Tinggi"), (300, 100, "K"), (340, 100, "PM"), (380, 100, "RE"), (420, 100, "Judul"),
                (30, 130, "1"), (60, 130, "Universitas Contoh Satu"), (300, 130, "2"), (420, 130, "2"),
                (40, 150, "1"), (48, 150, "Total"), (420, 150, "2"),
                (30, 170, "2"), (60, 170, "Universitas Contoh Dua"), (380, 170, "3"), (420, 170, "3"),
                (290, 190, "~"), (300, 190, "2"), (308, 190, "~"),
                (60, 230, "Grand"), (420, 234, "5"), (60, 240, "Total")]], f)
        r, total = o.baca_rekap(f, [1], ["K", "PM", "RE", "Judul"])
        assert [(x["nama"], x["nilai"]) for x in r] == [("Universitas Contoh Satu", {"K": 2, "Judul": 2}), ("Universitas Contoh Dua", {"RE": 3, "Judul": 3})], r
        assert total == {"Judul": 5}, total
    reg = o.DaftarPT()
    reg.daftar("031044", "Universitas Al-Azhar Indonesia", 2025)
    assert reg.cari("Universitas Al-azhar") is None and reg.cari("Universitas Al Azhar Indonesia") == "031044"



@tes("kode PT berganti: kode lama disatukan ke kode terbaru, angka dijumlahkan; nama beda tidak ikut")
def _():
    ganti = o.kode_berganti({"101018": ("Universitas Contoh Riau", 2023), "171018": ("Universitas Contoh Riau", 2026), "071056": ("Universitas Contoh", 2026)})
    assert ganti == {"101018": "171018"}, ganti
    h = o.satukan_kode({"101018": {"total": 2, "dana": None, "bidang": {"K": 2}}, "171018": {"total": 1, "dana": 5, "bidang": {"PM": 1}}, "071056": {"total": 4}}, ganti)
    assert h == {"171018": {"total": 3, "dana": 5, "bidang": {"K": 2, "PM": 1}}, "071056": {"total": 4}}, h


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for n in LULUS:
        print("✓", n)
    for g in GAGAL:
        print("✘", g)
    print(f"Hasil: {len(LULUS)} lulus, {len(GAGAL)} gagal")
    sys.exit(1 if GAGAL else 0)
