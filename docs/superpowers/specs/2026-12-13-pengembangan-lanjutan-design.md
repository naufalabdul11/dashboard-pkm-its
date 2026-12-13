# Dashboard PKM ITS — Rancangan Pengembangan Lanjutan (tahap 7–12)

Lanjutan dari `2026-12-12-dashboard-pkm-its-design.md`. Semua batasan di dokumen itu tetap berlaku: privasi, situs statis tanpa build, akurasi yang bisa dicocokkan, dan atribusi apa adanya.

## 1. Latar

Pemilik sudah mencoba dashboard hasil tahap 1–6, lalu meminta beberapa hal:
- database per tahun yang bisa difilter dan dibandingkan;
- tampilan yang tidak kaku (ikon, siluet, logo KSN);
- grafik peringkat PT vertikal dengan logo PT;
- filter didanai/PIMNAS untuk PT lain;
- nama fakultas lengkap;
- akses mahasiswa;
- rekap awarding PIMNAS real-time sesuai template Excel.

Sebelum merancang, SIM Puspresnas dan Simbelmawa dieksplorasi ulang (13 Des 2026, mode baca).

## 2. Temuan eksplorasi yang mengubah rancangan

**SIM Puspresnas (admin)**
- Data 2024–2026 ada dalam satu sistem, dengan filter tahun → tahapan kompetisi → tahapan pelatihan → bidang.
- Tahapan 2025: "LIGA PKM ITS 2025" dan "LOLOS PENDANAAN/INSENTIF". Pelatihan: Upload Proposal, Seleksi Akun Simbelmawa, Revisi Bikom 4.
- Liga PKM ITS 2027 berjalan 1 Des 2026–28 Mar 2027.
- Ekspor yang ada:
  - **Unduh Data Tim** (`daftar-summary-pkm_<tanggal>.xlsx`): sheet "Data Tim PKM", **bertingkat**. Kolomnya Bidang, Tim/Judul, Status Upload, Mahasiswa (NRP, Nama, Departemen), Dosen (NIDN, Nama, Departemen), ID Tim. **Mengikuti filter tahun** (PKM 2025: 2.303 tim; tanpa filter: 6.747), tetapi **tidak memuat kolom tahun atau tahapan**.
  - **Unduh Perangkingan** (`template-rangking-pkm_<tanggal>.xlsx`): sheet "Data Review PKM", **datar**, satu baris per tim. Kolomnya ID Tim, Bidang, Judul, Nilai Rata-rata, Nama/NRP/Departemen Ketua Tim, Pembimbing Utama, NIDN Pembimbing, Departemen Pembimbing, serta Reviewer/Nilai/Catatan Dosen 1–2. Ekspor ini wajib difilter tahun + tahapan + pelatihan (2025, Liga, Upload Proposal: 1.643 tim).
  - **Unduh Laporan Berkas:** Laporan Review bertingkat (sudah didukung).
  - **Unduh Berkas Tim:** dokumen proposal, bukan data; tidak dipakai.

**Simbelmawa (operator PT)**
- **Beranda: Rekap Tahapan** per tahun. Berisi kuota per klaster dan tabel No., Bidang, Usulan, Isian Identitas, Unggah Proposal, Validasi Dosen, Validasi Pimpinan.
- **Identitas Usulan:** kolom sama dengan dukungan tahap 4. Sel Pengusul berisi `NAMA - NIM<br>Prodi`, 10 baris per halaman (bisa diubah).
- **Pelaksanaan Kegiatan:** No., Pengusul, Judul (+ Pendamping), Bidang, Pendanaan, Persentase Capaian, Sisa Dana, Waktu Kegiatan (menit).
- **Pelaporan Kegiatan:** No., Pengusul, Judul, (ikon PDF), Bidang, Pendanaan, Laporan Kemajuan, Laporan Akhir. **Statusnya berupa ikon** `fa-check-circle`, bukan teks.
- **PIMNAS → Registrasi Peserta:** No., Usulan (judul + ketua - NIM), Bidang, Pendanaan, Keanggotaan, Kehadiran, Pendamping.
- **Data Referensi → Prodi:** 112 prodi ITS, dengan kode PDDikti dan status aktif.
- **Halaman publik "Usulan Didanai"** (tanpa login): seluruh PT 2020–2026, dengan filter tahun, bidang, dan PIMNAS, 10 baris per halaman.

**Template awarding PIMNAS 38** (`awarding pimnas 38.xlsx`)
- Sheet "Awarding": per bidang × kelas, PT peraih Emas/Perak/Perunggu/Favorit, terpisah untuk presentasi dan poster.
- Skor PT = 0,8 × (3·Emas + 2·Perak + 1·Perunggu presentasi) + 0,2 × (3·Emas + 2·Perak + 1·Perunggu poster). **Favorit tidak dihitung** (keputusan pemilik).
- Sheet "Database ITS": tim ITS dengan juara presentasi/poster. Sheet "PT Peserta PIMNAS": daftar PT untuk dropdown.

## 3. Keputusan pemilik (13 Des 2026)

1. **Penyimpanan:** keduanya, yaitu arsip file per tahun + opsi simpan di laptop, **dan** Google Sheets/Apps Script.
2. **Halaman mahasiswa:** angka agregat saja, ditambah tautan seperti Linktree KSN (linktr.ee/kesatria2025, /kesatria2026, /kesatria2027).
3. **Logo PT:** boleh diunduh dan dibundel.
4. **Awarding:** Favorit tidak masuk skor.
5. **Riwayat:** selengkap mungkin, mulai 2022 atau lebih awal bila datanya ditemukan.
6. **Urutan pengerjaan:** 7 → 10 → 8 → 9 → 11 → 12 (diserahkan ke pembangun).

## 4. Pendekatan data: model relasional tanpa server SQL

Pemilik bertanya apakah sistem perlu SQL. Datanya memang relasional (tahun, tim, mahasiswa, anggota, dosen, nilai, akun, pendanaan, PIMNAS, PT), jadi dashboard dirancang dengan **model tabel relasional** yang berkunci ID. Penyimpanannya:

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **Server SQL** (MySQL/PostgreSQL + backend) | Data terpusat, query bebas. | Butuh hosting berbayar dan perawatan; data pribadi keluar dari laptop; perlu login dan keamanan. Tidak cocok untuk pengurus non-programmer dan GitHub Pages. |
| **SQLite di browser** (sql.js) | SQL tanpa server; arsip `.sqlite` bisa dibuka di DB Browser. | Pustaka WASM sekitar 1 MB; CSP harus mengizinkan `wasm-unsafe-eval`; berkas `.sqlite` tidak bisa dibuka di Excel. |
| **Tabel JS + arsip Excel bertabel + Google Sheets** *(dipilih)* | Arsip bisa dibuka siapa saja di Excel/Sheets. Google Sheets KSN berperan sebagai database bersama (satu sheet per tabel). Filter dan agregasi ditulis sebagai fungsi JS yang teruji. | Query bebas hanya lewat Sheets/Excel. |

Skemanya dibuat "siap SQL": satu tabel per entitas dengan kolom ID, sehingga sql.js bisa ditambahkan belakangan tanpa mengubah format arsip.

**Google Sheets/Apps Script tanpa melonggarkan CSP.** Dashboard tetap tidak mengirim data ke mana pun. Alurnya:
1. Dashboard menyimpan arsip Excel.
2. Pengurus mengunggahnya ke spreadsheet KSN.
3. Apps Script di spreadsheet itu menyediakan menu "Impor arsip dashboard" yang menggabungkan per tahun ke sheet tabel.
4. Untuk memuat kembali, pengurus mengunduh spreadsheet sebagai .xlsx lalu mengunggahnya ke dashboard.

## 5. Ruang lingkup per tahap

- **Tahap 7 — Format data baru dan perbaikan:**
  - parser Perangkingan dan Data Tim bertingkat;
  - tahun dataset;
  - tempelan Simbelmawa: pelaporan berikon, Rekap Tahapan, Pelaksanaan, Registrasi PIMNAS;
  - PDF pengumuman menyimpan semua PT;
  - nama fakultas lengkap dan prodi baru.
- **Tahap 10 — Desain ulang UI/UX:** logo KSN, palet biru-emas, navigasi per fase, ikon garis lokal, ilustrasi siluet, kartu bertren.
- **Tahap 8 — Database per tahun:** arsip Excel bertabel, simpan di laptop (IndexedDB), halaman Database berfilter, halaman Perbandingan antar-tahun, riwayat 2022→, Apps Script.
- **Tahap 9 — Pendanaan, PIMNAS, strategi:** peringkat PT vertikal dengan logo, filter PT lain (didanai/insentif/PIMNAS), halaman Awarding PIMNAS real-time, monitoring pelaksanaan.
- **Tahap 11 — Halaman publik mahasiswa:** statistik agregat + tautan KSN; file statistik diterbitkan pengurus dan diperiksa pemindai privasi.
- **Tahap 12 — Dokumentasi dan publikasi.**
