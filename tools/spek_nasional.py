"""Spek dokumen pengumuman PKM nasional (PDF resmi Kemdiktisaintek/BPTI) untuk tools/olah_nasional.py.

Setiap entri: tahun, jenis ('pendanaan'|'insentif'|'pimnas'|'medali'), jalur ('dikti'|'vokasi'|'gabung'),
berkas (di folder_nasional), cara ('rekap' | 'daftar-tim' | 'sk-pemenang'), halaman awal, kolom angka (label di PDF),
dan peta label -> kode bidang dashboard. Kolom 'judul'/'dana' = total judul dan total dana.
"""

# label kolom PDF -> kode bidang dashboard; None = kolom total/uang (bukan bidang)
PETA = {
    "PKMK": "K", "PKM-K": "K", "K": "K", "PKMKC": "KC", "PKM-KC": "KC", "KC": "KC", "PKMKI": "KI", "PKM-KI": "KI", "KI": "KI",
    "PKMPI": "PI", "PKM-PI": "PI", "PI": "PI", "PKMPM": "PM", "PKM-PM": "PM", "PM": "PM", "PKMRE": "RE", "PKM-RE": "RE", "RE": "RE",
    "PKMRSH": "RSH", "PKM-RSH": "RSH", "RSH": "RSH", "PKMVGK": "VGK", "PKM-VGK": "VGK", "VGK": "VGK",
    "PKMAI": "AI", "PKM-AI": "AI", "AI": "AI", "PKMGFT": "GFT", "PKM-GFT": "GFT", "GFT": "GFT",
    # nama bidang lama (2020–2021): PKM-M/PE/PSH/T berganti nama menjadi PM/RE/RSH/PI;
    # PKM-GT dan PKM-GFK dihitung sebagai GFT (keputusan rencana tahap 13; dicatat di 'catatan' tahun itu)
    "PKMM": "PM", "PKMPE": "RE", "PKMPSH": "RSH", "PKMT": "PI",
    "PKMGT": "GFT", "PKM-GT": "GFT", "PKMGFK": "GFT", "PKM-GFK": "GFT",
}

S = "https://simbelmawa.kemdiktisaintek.go.id/portal/wp-content/uploads"
P = "https://pusatprestasinasional.kemendikdasmen.go.id/uploads"
B8 = ["K", "KC", "KI", "PI", "PM", "RE", "RSH", "VGK"]

DOKUMEN = [
    dict(tahun=2020, jenis="pendanaan", jalur="gabung", berkas="2020 Pendanaan.pdf", cara="rekap", hal=2,
         kolom=["PKMK", "PKMKC", "PKMM", "PKMPE", "PKMPSH", "PKMT", "Judul", "Pendanaan"], url=f"{S}/2020/08/Pengumuman-Pendanaan-PKM-5-Bidang-Tahun-2020.pdf"),
    dict(tahun=2020, jenis="insentif", jalur="gabung", berkas="2020 Insentif.pdf", cara="rekap", hal=2,
         kolom=["PKMAI", "PKMGT", "PKMGFK", "Total"], url=f"{S}/2020/07/Pengumuman-Insentif-PKM-KT-GFK-Tahun-2020.pdf"),
    dict(tahun=2021, jenis="pendanaan", jalur="dikti", berkas="2021 Pendanaan Dikti.pdf", cara="rekap", hal=4,
         kolom=["PKMGFK", "PKMK", "PKMKC", "PKMKI", "PKMPI", "PKMPM", "PKMRE", "PKMRSH", "Judul", "Pendanaan"], url=f"{S}/2021/05/Pengumuman-Pendanaan-PKM-2021-DIKTI.pdf"),
    dict(tahun=2021, jenis="pendanaan", jalur="vokasi", berkas="2021 Pendanaan Vokasi.pdf", cara="rekap", hal=4,
         kolom=["PKM-GFK", "PKM-K", "PKM-KC", "PKM-KI", "PKM-PI", "PKM-PM", "PKM-RE", "PKM-RSH", "Judul", "Pendanaan"], url=f"{S}/2021/05/Pendanaan-PKM-Tahun-2021-Dikti-Vokasi.pdf"),
    dict(tahun=2021, jenis="insentif", jalur="dikti", berkas="2021 Insentif Dikti.pdf", cara="rekap", hal=3, rata="kanan", jarak_maks=25,
         kolom=["PKMAI", "PKMGT"], url=f"{S}/2021/06/Pengumuman-Insentif-PKM-AI-dan-GT-Tahun-2021.pdf"),
    dict(tahun=2021, jenis="insentif", jalur="vokasi", berkas="2021 Insentif Vokasi.pdf", cara="rekap", hal=3, hal_akhir=3, x_nama_tetap=105, kunci_total=("jumlah",),
         kolom=["PKM-AI", "PKM-GT", "Jumlah"], url=f"{S}/2021/07/Pengumuman-Peraih-Insentif-PKM-AI-dan-PKM-GT-PTVP-Tahun-2021.pdf"),
    dict(tahun=2022, jenis="pendanaan", jalur="dikti", berkas="2022 Pendanaan Dikti.pdf", cara="rekap", hal=6,
         kolom=["PKMK", "PKMKC", "PKMKI", "PKMPI", "PKMPM", "PKMRE", "PKMRSH", "PKMVGK", "Judul", "Pendanaan"], url=f"{S}/2022/05/Surat-Pengumuman-Pendanaan-PKM-Skema-Pendanaan-Tahun-2022-Diktiristek.pdf"),
    # rekap per skema per PT (hal. 6–9; kolom "Jumlah Total" dibaca lewat kata "Total"), tanpa kode PT dan tanpa dana
    dict(tahun=2022, jenis="pendanaan", jalur="vokasi", berkas="2022 Pendanaan Vokasi.pdf", cara="rekap", hal=6, hal_akhir=9,
         kolom=B8 + ["Total"], url=f"{S}/2022/06/Pengumuman-Pendanaan-PKM-8-Bidang-Dikti-Vokasi-Tahun-2022.pdf"),
    dict(tahun=2022, jenis="insentif", jalur="dikti", berkas="2022 Insentif Dikti.pdf", cara="rekap", hal=3,
         kolom=["PKMAI", "PKMGFT", "Total"], url=f"{S}/2022/08/Surat-Pengumuman-Insentif-Program-Kreativitas-Mahasiswa-PKM-Tahun-2022.pdf"),
    dict(tahun=2022, jenis="insentif", jalur="vokasi", berkas="2022 Insentif Vokasi.pdf", cara="rekap", hal=3,
         kolom=["PKM-AI", "PKM-GFT", "Total"], url=f"{S}/2022/08/Pengumuman-Insentif-PKM-Dikti-Vokasi-Tahun-2022.pdf"),
    dict(tahun=2023, jenis="pendanaan", jalur="dikti", berkas="2023 Pendanaan Dikti.pdf", cara="rekap", hal=7,
         kolom=B8 + ["Judul", "Pendanaan"], url=f"{S}/2023/06/Surat-Pengumuman-Pendanaan-PKM-8-Bidang-2023-Diktiristek.pdf"),
    # Surat Ditjen Pendidikan Vokasi Nomor 0598/D4/KM.01.00/2023 (5 Mei 2023); berkas resmi tidak lagi tersedia di Simbelmawa,
    # diunduh dari salinan yang diunggah Politeknik Negeri Sriwijaya
    dict(tahun=2023, jenis="pendanaan", jalur="vokasi", berkas="2023 Pendanaan Vokasi.pdf", cara="rekap", hal=6, hal_akhir=9, jangkar_kode=True,
         kolom=B8 + ["Judul", "Pendanaan"],
         url="https://teknikkomputer.polsri.ac.id/wp-content/uploads/2023/05/0598_Pengumuman-Penerima-Pendanaan-PKM-Vokasi-Skema-Pendanaan-Tahun-2023.pdf"),
    dict(tahun=2023, jenis="insentif", jalur="dikti", berkas="2023 Insentif Dikti.pdf", cara="rekap", hal=3,
         kolom=["AI", "GFT", "Total"], url=f"{S}/2023/08/Pengumuman-PKM-2023-Skema-Insentif-Diktiristek.pdf"),
    dict(tahun=2023, jenis="insentif", jalur="vokasi", berkas="2023 Insentif Vokasi.pdf", cara="rekap", hal=3, jangkar_kode=True, jarak_maks=25,
         kolom=["AI", "GFT"], url=f"{S}/2023/08/1129_Surat-Pengumuman-Penerima-Pendanaan-PKM-Vokasi-Skema-Insentif-Tahun-2023.pdf"),
    dict(tahun=2024, jenis="pendanaan", jalur="dikti", berkas="2024 Pendanaan Dikti.pdf", cara="rekap", hal=7,
         kolom=B8 + ["Judul", "Pendanaan"], url=f"{S}/2024/04/Pendanaan-PKM-2024-Skema-Pendanaan-Diktiristek.pdf"),
    # rekap per PT dengan rincian bidang dan dana (hal. 5–9), bukan ringkasan jumlah judul (hal. 3–4)
    dict(tahun=2024, jenis="pendanaan", jalur="vokasi", berkas="2024 Pendanaan Vokasi.pdf", cara="rekap", hal=5, hal_akhir=9, jangkar_kode=True,
         kolom=B8 + ["Judul", "Pendanaan"], url=f"{S}/2024/04/Pendanaan-PKM-2024-Skema-Pendanaan-Vokasi.pdf"),
    dict(tahun=2024, jenis="insentif", jalur="dikti", berkas="2024 Insentif Dikti.pdf", cara="rekap", hal=3,
         kolom=["AI", "GFT", "Total"], url=f"{S}/2024/06/Pengumuman-PKM-Skema-Insentif-2024.pdf"),
    dict(tahun=2024, jenis="insentif", jalur="vokasi", berkas="2024 Insentif Vokasi.pdf", cara="rekap", hal=3, jangkar_kode=True, jarak_maks=30,
         kolom=["PKM-AI", "PKM-GFT", "Total"], tanpa_total_kolom=("PKM-AI", "PKM-GFT"), url=f"{S}/2024/06/1123_Pengumuman-Pendanaan-PKM-Vokasi-Skema-Insentif-2024.pdf"),
    dict(tahun=2026, jenis="pendanaan", jalur="gabung", berkas="2026 Pendanaan.pdf", cara="rekap", hal=7,
         kolom=B8 + ["Judul"], url=f"{S}/2026/05/PKM-2026-Pendanaan-Publish-Simbelmawa.pdf"),
    dict(tahun=2026, jenis="insentif", jalur="gabung", berkas="2026 Insentif.pdf", cara="rekap", hal=5,
         kolom=["AI", "GFT", "Total"], url=f"{S}/2026/05/PKM-2026-Insentif-Publish-SIMBELMAWA.pdf"),
]

B9 = ["GFT", "K", "KC", "KI", "PI", "PM", "RE", "RSH", "VGK"]
DOKUMEN += [
    dict(tahun=2025, jenis="pendanaan", jalur="gabung", berkas="@Pengumuman PKM 2025-Skema Pendanaan.pdf", cara="rekap", hal=7,
         kolom=B8 + ["Judul", "Pendanaan"], url="https://simbelmawa.kemdiktisaintek.go.id/portal/pengumuman-pkm-2025-skema-pendanaan/"),
    dict(tahun=2025, jenis="insentif", jalur="gabung", berkas="@PKM-2025-Insentif-Publish-TTD-dan-lampiran.pdf", cara="rekap", hal=3,
         kolom=["AI", "GFT", "Total"], url=f"{S}/2025/07/PKM-2025-Insentif-Publish-TTD-dan-lampiran-1.pdf"),
    # PIMNAS: peserta
    dict(tahun=2020, jenis="pimnas", jalur="gabung", berkas="2020 PIMNAS Peserta.pdf", cara="rekap", hal=27, hal_akhir=28, rata="kanan",
         kolom=["PKMGFK", "PKMGT", "PKMK", "PKMKC", "PKMM", "PKMPE", "PKMPSH", "PKMT", "Total"], url=f"{S}/2020/10/Pengumuman-PIMNAS-2020.pdf"),
    dict(tahun=2022, jenis="pimnas", jalur="gabung", berkas="2022 PIMNAS Peserta.pdf", cara="daftar-tim", halaman=(2, 27), x_pt=(640, 900),
         kolom_extra={"bidang": (180, 260)}, url=f"{P}/lampiran_pengumuman/Pengumuman%20PIMNAS%202022.pdf"),
    dict(tahun=2023, jenis="pimnas", jalur="gabung", berkas="2023 PIMNAS Peserta.pdf", cara="daftar-tim", halaman=(3, 36), x_pt=(450, 532),
         kolom_extra={"bidang": (55, 120)}, url=f"{P}/lampiran_pengumuman/Pengumuman%20Peserta%20lolos%20PIMNAS%20Tahun%202023.pdf"),
    dict(tahun=2024, jenis="pimnas", jalur="gabung", berkas="2024 PIMNAS Peserta.pdf", cara="daftar-tim", halaman=(3, 41), x_pt="auto", bidang_dari_bagian=True,
         url=f"{P}/lampiran_pengumuman/Pengumuman%20peserta%20PIMNAS%20ke%2037%20tahun%202024%20rilis...pdf"),
    dict(tahun=2025, jenis="pimnas", jalur="gabung", berkas="@Pengumuman Peserta PIMNAS ke-38 Tahun 2025.pdf", cara="rekap", hal=4,
         kolom=B9 + ["Total"], url="https://simbelmawa.kemdiktisaintek.go.id/portal/wp-content/uploads/2025/11/Pengumuman-Peserta-PIMNAS-ke-38-Tahun-2025.pdf"),
    # PIMNAS: pemenang (medali)
    dict(tahun=2021, jenis="medali", jalur="gabung", berkas="2021 PIMNAS SK Pemenang.pdf", cara="sk-pemenang", halaman=(3, 26), x_pt=(240, 385), pt_blok=True,
         x_jangkar=(20, 50), pola_jangkar=r"[123]", kolom_extra={"kelas": (55, 120)}, raih_dari="no", sumber_label="SK resmi",
         url="(drive arsip KSN) SK Pemenang PIMNAS 2021, Nomor 2617/J3/KM.02.13/2021"),
    dict(tahun=2022, jenis="medali", jalur="gabung", berkas="2022 PIMNAS SK Pemenang.pdf", cara="sk-pemenang", halaman=(3, 15), x_pt="auto",
         x_jangkar=(80, 130), pola_jangkar=r"Juara", kolom_extra={"kelas": (20, 80), "raih": (80, 160)}, raih_dari="teks", pita_bawah=True, sumber_label="SK resmi",
         url=f"{P}/lampiran/SK%20Pemenang%20PIMNAS%202022.pdf"),
    dict(tahun=2025, jenis="medali", jalur="gabung", berkas="@awarding pimnas 38.xlsx", cara="awarding", sumber_label="rekap awarding KSN",
         url="(rekap internal KSN saat penganugerahan PIMNAS 38)"),
]

# Ditemukan di arsip Drive KSN dan situs Pusat Prestasi Nasional (23 Des 2026)
DOKUMEN += [
    # rekap per PT (hal. 55–59) sudah dicocokkan dengan daftar 735 tim di hal. 2–54: 108 PT, tanpa selisih
    dict(tahun=2021, jenis="pimnas", jalur="gabung", berkas="2021 PIMNAS Peserta.pdf", cara="rekap", hal=55, hal_akhir=59,
         kolom=["PKMGFK", "PKMGT", "PKMK", "PKMKC", "PKMKI", "PKMPI", "PKMPM", "PKMRE", "PKMRSH", "Total"], url=f"{P}/lampiran/Pengumuman-PIMNAS-ke%2034.pdf"),
] + [
    dict(tahun=th, jenis="medali", jalur="gabung", berkas=f"#medali-pimnas-{no}-{th}.csv", cara="rekap-csv", sumber_label="rekap staf KSN",
         url=f"(rekap staf KSN saat penganugerahan PIMNAS {no}, arsip Drive KSN)")
    for th, no in ((2020, 33), (2023, 36), (2024, 37))
]

DOKUMEN += [
    dict(tahun=2026, jenis="pimnas", jalur="gabung", berkas="2026 PIMNAS Peserta.pdf", cara="rekap", hal=4, hal_akhir=8,
         kolom=B9 + ["Total"], url=f"{S}/2026/10/PKM-2026-PIMNAS-Peserta-Publish-ttd.pdf"),
    dict(tahun=2026, jenis="medali", jalur="gabung", berkas="#medali-pimnas-39-2026.csv", cara="rekap-csv", sumber_label="situs resmi PIMNAS 39",
         url="https://pimnas39.undip.ac.id/malam-penutupan-pimnas-ke-39-umumkan-peraih-penghargaan/"),
]

# Era Ristekdikti (2018-2019); berkas aslinya sudah tidak ada di Belmawa, diunduh dari salinan di situs kampus dan arsip web
B5 = ["PKMK", "PKMKC", "PKMM", "PKMPE", "PKMPSH", "PKMT"]
DOKUMEN += [
    # surat 1020/B3.1/KM/2018; Grand Total hanya untuk kolom Total, per baris jumlah skema wajib = Total
    dict(tahun=2018, jenis="pendanaan", jalur="gabung", berkas="2018 Pendanaan.pdf", cara="rekap", hal=3, hal_akhir=10,
         kolom=B5 + ["Total"], tanpa_total_kolom=tuple(B5),
         url="https://web.archive.org/web/20191012075202/http://pkm.umj.ac.id:80/wp-content/uploads/2018/04/PKM-2018-5-Bidang-Pendanaan-Surat-Lampiran.pdf"),
    dict(tahun=2018, jenis="insentif", jalur="gabung", berkas="2018 Insentif.pdf", cara="rekap", hal=1, hal_akhir=2, rata="kanan", jarak_maks=25, kunci_total=("total",),
         kolom=["PKMAI", "PKMGT", "Judul"], url="https://industri.ums.ac.id/wp-content/uploads/sites/27/2018/10/PKM-2018-KT-AI-GT-Publish-Peraih-Insentif-Lampiran.pdf"),
    # surat B/81/B.B3/KM.02.01/2019; Grand Total hanya untuk kolom Total, per baris jumlah skema wajib = Total
    dict(tahun=2019, jenis="pendanaan", jalur="gabung", berkas="2019 Pendanaan.pdf", cara="rekap", hal=3, hal_akhir=21, x_nama_tetap=115, kunci_total=("grand total",),
         kolom=B5 + ["Total"], tanpa_total_kolom=tuple(B5),
         url="https://kemahasiswaan.uii.ac.id/wp-content/uploads/2019/04/PKM-2019-5-Bidang-Publish-Pendanaan-gabung-1.pdf"),
    dict(tahun=2019, jenis="pimnas", jalur="gabung", berkas="2019 PIMNAS Peserta.pdf", cara="rekap", hal=3, hal_akhir=5,
         kolom=["PKMGFK", "PKMGT", "PKMK", "PKMKC", "PKMM", "PKMPE", "PKMPSH", "PKMT", "Total"],
         url="https://kemahasiswaan.unsrat.ac.id/wp-content/uploads/2019/08/PKM-2019-PIMNAS-Publish-Pengumuman-full.pdf"),
]

# Keterbatasan sumber yang diketahui, ditampilkan di catatan tahun itu
CATATAN_TAHUN = {
    2018: ["Nama skema lama disamakan dengan skema sekarang: PKM-M menjadi PM, PKM-PE menjadi RE, PKM-PSH menjadi RSH, PKM-T menjadi PI.",
           "Peserta dan medali PIMNAS 2018 belum ditemukan. Pengumuman 2018 tidak merinci dana pendanaan per PT."],
    2019: ["Nama skema lama disamakan dengan skema sekarang: PKM-M menjadi PM, PKM-PE menjadi RE, PKM-PSH menjadi RSH, PKM-T menjadi PI.",
           "Penerima insentif dan medali PIMNAS 2019 belum ditemukan. Pengumuman 2019 tidak merinci dana pendanaan per PT."],
    2022: ["Pengumuman pendanaan Vokasi 2022 tidak mencantumkan dana per PT; total dana 2022 hanya PT Dikti."],
    2023: ["Pendanaan Vokasi 2023 diambil dari salinan resmi surat 0598/D4/KM.01.00/2023 yang diunggah Politeknik Negeri Sriwijaya."],
}
