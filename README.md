# Dashboard PKM ITS

Dashboard web statis untuk merangkum data Program Kreativitas Mahasiswa (PKM) ITS: Liga PKM ITS, akun dan unggahan
Simbelmawa, pengumuman pendanaan dan insentif, PIMNAS, serta penghargaan Liga. File ekspor diolah langsung di browser,
dan hasilnya keluar sebagai rangkuman, grafik, dan tabel siap unduh.

> Dashboard ini dibuat pada Desember 2026 sebagai proyek mandiri untuk Kesatria Sepuluh Nopember (KSN) ITS, berdasarkan pengalaman penulis mengelola data PKM 2025 sebagai Kepala Divisi Database KSN ITS. Dashboard dibangun dengan bantuan AI (Claude Code); kebutuhan, aturan perhitungan, sumber data, dan pemeriksaan hasil ditentukan oleh penulis. Portal SIM Puspresnas ITS dibangun oleh DPTSI ITS, bukan oleh penulis. Dashboard ini tidak berafiliasi resmi dengan Kemdiktisaintek, Simbelmawa, maupun DPTSI ITS.

**Buka situsnya:**

- [Dashboard utama](https://naufalabdul11.github.io/dashboard-pkm-its/): untuk mengolah file sendiri, langsung di browser
- [Demo dengan data sintetis](https://naufalabdul11.github.io/dashboard-pkm-its/?contoh=1): atau klik **Muat data contoh** di halaman Ringkasan
- [PKM Nasional dalam Angka](https://naufalabdul11.github.io/dashboard-pkm-its/nasional.html): seluruh perguruan tinggi, 2018–2026
- [PKM ITS dalam Angka](https://naufalabdul11.github.io/dashboard-pkm-its/publik.html): angka agregat ITS

![Ringkasan](docs/gambar/ringkasan.png)

## Fitur

| Halaman | Isi |
|---|---|
| **Ringkasan** | Funnel pendaftar → pembersihan → bernilai → ≥300 → calon akun → akun Simbelmawa; hasil akhir (didanai, insentif, PIMNAS); ringkasan satu halaman yang bisa disimpan sebagai PDF. |
| **Liga** | Rincian per bidang, departemen, dan fakultas; persentase ≥300; ranking per bidang. |
| **Review** | Progres penilaian per dosen, proposal belum dinilai, dan peringatan selisih nilai antar-reviewer. |
| **Simbelmawa** | Progres isian identitas → submit → validasi dosen → validasi pimpinan, sisa waktu menuju tenggat, tim tertinggal, dan validasi laporan. |
| **Pendanaan & PIMNAS** | Posisi ITS di antara semua perguruan tinggi pada pengumuman Kemdiktisaintek (grafik peringkat vertikal berlogo PT), peringkat per bidang, daftar tim ITS, dan **strategi**: judul tim didanai/insentif/PIMNAS perguruan tinggi lain dan perbandingannya per bidang. |
| **Awarding PIMNAS** | Pengganti template Excel rekap medali di lokasi PIMNAS: isi peraih medali per kelas, peringkat perguruan tinggi langsung (Favorit tidak masuk skor), medali ITS, simpan otomatis, impor/ekspor template. |
| **Penghargaan** | Enam kategori penghargaan Liga sesuai Panduan Liga PKM ITS 2025, dengan langkah hitung per HMD. |
| **Database** | Semua tim dari setiap tahun yang dimuat (arsip tahunan, database manual KSN 2022–2024), dengan saringan tahun, bidang, fakultas, tahap, dan pencarian; opsi simpan di laptop ini. |
| **Perbandingan** | Jumlah tim per tahap dari tahun ke tahun, serta per bidang, fakultas, atau departemen. |
| **Unggah Data** | Seret file (jenisnya dikenali otomatis), kotak tempel Simbelmawa, laporan pembersihan data, dan tombol simpan arsip tahunan. |
| **Tentang** | Atribusi, privasi, panduan singkat, dan file contoh. |
| **PKM Nasional dalam Angka** (`nasional.html`) | Halaman publik dari pengumuman resmi 2018–2026 seluruh perguruan tinggi: total nasional, 10 besar berlogo untuk pendanaan, insentif, dan PIMNAS, per bidang, klasemen medali 2020–2026, dan profil serta perbandingan PT antar-tahun. Hanya angka per PT. |
| **PKM ITS dalam Angka** (`publik.html`) | Halaman publik untuk mahasiswa: angka agregat per tahun, per bidang, dan per fakultas, serta tautan Linktree KSN. Diterbitkan pengurus dari halaman Database setelah lolos pemeriksaan privasi. |

Setiap tabel bisa diunduh ke Excel dan setiap grafik ke PNG. Data setiap tahun bisa disimpan sebagai arsip Excel bertabel
(tabel `tim`, `anggota`, `pt`) dan digabung di Google Sheets KSN: lihat [docs/google-sheets.md](docs/google-sheets.md).

| | |
|---|---|
| ![Liga](docs/gambar/liga.png) | ![Review](docs/gambar/review.png) |
| ![Pendanaan & PIMNAS](docs/gambar/pendanaan.png) | ![Penghargaan](docs/gambar/penghargaan.png) |
| ![Perbandingan antar-tahun](docs/gambar/perbandingan.png) | ![Simbelmawa](docs/gambar/simbelmawa.png) |
| ![Awarding PIMNAS](docs/gambar/awarding.png) | ![PKM ITS dalam Angka](docs/gambar/publik.png) |
| ![PKM Nasional dalam Angka](docs/gambar/nasional.png) | |

## Sumber data yang diolah

1. **Excel SIM Puspresnas ITS**: ekspor Data Tim dan Laporan Review Liga PKM.
2. **Excel pengumuman calon akun Simbelmawa** dari panitia Liga, dan **Data HMD** (templat dashboard atau ekspor Google Form).
3. **PDF Kemdiktisaintek**: pengumuman skema pendanaan, skema insentif, dan peserta PIMNAS. Ditambah PDF Hasil Penilaian dari Simbelmawa.
4. **Teks tempelan dari Simbelmawa** (salin tabel, lalu tempel). Dashboard tidak melakukan login otomatis atau *scraping*.
5. **Data nasional** (`data/nasional.js`): angka per perguruan tinggi dari 35 PDF pengumuman resmi 2018–2026 dan rekap medali staf KSN, diolah sekali
   dengan [`tools/olah_nasional.py`](tools/olah_nasional.py) dan dicocokkan dengan Grand Total tiap PDF. Logo PT dan sumbernya
   tercatat di [`assets/logo-pt/SUMBER.md`](assets/logo-pt/SUMBER.md).

Cara mengambil setiap file dijelaskan di [docs/panduan-pengguna.md](docs/panduan-pengguna.md). Aturan pembersihan dan
perhitungan, termasuk perbedaannya dengan olahan manual 2025, ada di [docs/aturan-2025.md](docs/aturan-2025.md).

## Privasi

- Semua pengolahan berjalan di browser pengguna. Halaman dikunci dengan Content Security Policy (`connect-src 'none'`),
  sehingga tidak dapat mengirim data ke server mana pun.
- Data hanya ada di memori tab dan hilang saat tab ditutup.
- `data/nasional.js` berisi data publik pengumuman Kemdiktisaintek dalam bentuk angka per perguruan tinggi saja (tanpa
  nama mahasiswa atau judul) dan diperiksa otomatis sebelum ditampilkan.
- Repositori ini **tidak berisi data pribadi asli**. Semua isi `demo/` adalah data sintetis buatan
  [`tools/buat_data_sintetis.py`](tools/buat_data_sintetis.py): nama, NRP (urut 9000–9999), dan judul buatan, serta
  "Universitas Contoh" untuk perguruan tinggi lain.

## Teknologi

HTML, CSS, dan JavaScript murni (ES modules), **tanpa langkah build**. Pustaka dimuat dari CDN dengan versi terkunci dan
pemeriksaan integritas (SRI): [SheetJS](https://sheetjs.com) 0.20.3, [Apache ECharts](https://echarts.apache.org) 5.5.1,
dan [pdf.js](https://mozilla.github.io/pdf.js/) 4.10.38. Python 3 hanya dipakai untuk skrip bantu lokal.

## Menjalankan dan menguji secara lokal

```
python tools/serve.py                 # http://127.0.0.1:8000
python tools/jalankan_tes.py          # tes unit di Edge/Chrome headless
python tools/jalankan_tes.py --cetak  # ringkasan cetak harus tepat 1 halaman A4
```

Tes memakai data sintetis di `tests/fixtures/` dan `demo/`.

Pencocokan dengan data asli 2025 hanya dijalankan di laptop pengelola dan tidak pernah di-commit:
1. `python -I tools/turunkan_aturan.py` menulis angka acuan ke `local/acuan.json`.
2. Buka `tests/rekonsiliasi.html` untuk mencocokkan angka dashboard dengan acuan itu.
3. `python -I tools/cek_privasi.py` memastikan tidak ada data asli yang ikut ke repositori.

Lokasi data asli diatur di `local/config.json`, yang masuk `.gitignore`.

## Struktur folder

```
index.html, css/        halaman dan gaya
js/core/                logika murni: pembaca file, pembersihan, agregasi, rumus penghargaan (diuji)
js/ui/                  halaman-halaman dashboard
js/io/                  membaca Excel/PDF, unduhan Excel/PNG, simpan di laptop (IndexedDB)
js/data/                tabel rujukan departemen–fakultas–HMD dan kode prodi NRP (boleh diedit)
demo/                   data sintetis untuk demo
docs/                   panduan pengguna, aturan perhitungan, rancangan
tests/                  tes unit, fixture sintetis, rekonsiliasi lokal
tools/                  skrip bantu Python
apps-script/            Apps Script untuk spreadsheet database KSN
```

## Memperbarui tabel rujukan

Kalau ada departemen, HMD, atau prodi baru, edit `js/data/rujukan.js` (departemen → fakultas → HMD, beserta alias nama)
atau `js/data/kodeNrp.js` (4 digit awal NRP → prodi). Kedua file itu berupa data biasa, jadi tidak perlu langkah build.

## Lisensi

[MIT](LICENSE).
