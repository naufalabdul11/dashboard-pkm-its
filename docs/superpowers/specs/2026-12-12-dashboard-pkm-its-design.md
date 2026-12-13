# Rancangan: Dashboard Data PKM ITS

Tanggal: 12 Desember 2026 · Status: menunggu persetujuan

## 1. Maksud dan alasan

Selama Liga PKM ITS 2025, Divisi Database KSN ITS mengolah data PKM secara manual di Google Sheets: membersihkan ekspor SIM Puspresnas, merekap review, memantau unggah Simbelmawa, membaca pengumuman pendanaan, dan menghitung penghargaan HMD. Pekerjaan itu memakan waktu, rawan salah rumus (terbukti: ada sheet dengan rumus terbalik dan nilai tersalin dari baris lain), dan sulit diwariskan.

Dashboard ini mengubah pekerjaan itu menjadi **unggah atau tempel → rangkuman otomatis**. Ada dua pemakai:

- **Pengurus KSN berikutnya**: tidak bisa memrogram, memakai dashboard setiap musim PKM.
- **Pemilik proyek**: memakainya sebagai portofolio, dengan demo publik yang memakai data sintetis.

Dashboard dibuat pada Desember 2026 sebagai proyek mandiri untuk KSN ITS, berdasarkan pengalaman mengelola data PKM 2025. Portal SIM Puspresnas ITS dibangun oleh DPTSI ITS. Keduanya ditulis apa adanya di README dan halaman Tentang.

## 2. Sasaran, bukan sasaran, anti-sasaran

**Sasaran**
- Funnel 9 tahap: pendaftar → setelah pembersihan → bernilai → nilai ≥300 → calon akun Simbelmawa (pengumuman ITS) → akun Simbelmawa (dari tempelan Simbelmawa) → didanai (skema pendanaan) dan insentif (AI/GFT) → PIMNAS. *(Diperbarui 13 Des 2026.)*
- Rincian per bidang, departemen/HMD, dan fakultas.
- Progres review per dosen, plus peringatan selisih nilai antar-reviewer.
- Progres unggah Simbelmawa terhadap tenggat.
- Posisi ITS dibanding perguruan tinggi lain pada pengumuman pendanaan.
- Penghargaan Liga sesuai rumus panduan.
- Pembersihan otomatis yang melaporkan apa saja yang dibuang dan alasannya.
- Unduhan: tabel ke Excel, grafik ke PNG, ringkasan satu halaman ke PDF.
- Panduan pengguna singkat dalam bahasa Indonesia.

**Bukan sasaran**
- Login otomatis atau scraping ke Simbelmawa maupun SIM Puspresnas. Data teks Simbelmawa masuk lewat kotak tempel.
- Server, basis data, atau akun pengguna.
- Mengedit data sumber. Dashboard hanya membaca dan merangkum.

**Anti-sasaran** (gagal walaupun secara teknis berjalan)
- Ada data pribadi yang keluar dari browser pengguna, atau masuk ke repo.
- Angka 2025 tidak bisa dicocokkan dengan olahan manual, atau selisihnya tidak bisa dijelaskan.
- Pengurus baru butuh bantuan programmer untuk memakainya.

## 3. Batasan

- **Situs statis**: HTML/CSS/JS tanpa langkah build. Laptop tidak punya Node.js. Python 3.13 dan PowerShell hanya untuk skrip bantu lokal. Hosting di GitHub Pages, sebagai repo terpisah.
- **Pustaka dari CDN, versi dikunci, dengan atribut integrity (SRI)**: SheetJS (Excel), pdf.js (PDF), Apache ECharts (grafik dan ekspor PNG), jsPDF (ringkasan PDF).
- **Privasi**: semua pengolahan berjalan di browser. Meta Content-Security-Policy dengan `connect-src 'none'` mencegah pengiriman data ke mana pun. Tidak ada analitik. Penyimpanan di browser (IndexedDB) hanya aktif kalau pengguna menyalakan "simpan di browser ini", dan ada tombol "hapus semua data".
- **Akurasi**: setiap angka 2025 harus cocok dengan olahan manual di `_spreadsheets`, atau selisihnya dijelaskan secara tertulis (lihat §9).
- **Target**: MVP sebelum akhir Desember 2026.

## 4. Pendekatan yang dipertimbangkan

| Pendekatan | Untung | Rugi |
|---|---|---|
| **A. JS biasa (ES modules) + pustaka CDN** ✅ dipilih | Tanpa build. Logika inti berupa fungsi murni yang mudah dites di browser. Pengurus berikutnya cukup mengganti file. | UI ditulis sendiri, sedikit lebih banyak kode DOM. |
| B. Framework ringan via CDN (Alpine/Preact + htm) | UI reaktif lebih ringkas. | Tambahan dependensi dan konsep yang harus dipahami pewaris. Manfaatnya kecil untuk dashboard yang datanya sekali-muat. |
| C. Satu file HTML berisi semuanya | Bisa dibuka offline dari satu file. | Sulit dirawat dan dites. Tetap butuh CDN untuk pustaka besar. |

A dipilih karena tidak butuh build, paling mudah dites, dan paling sedikit konsep yang harus dipelajari pengurus berikutnya. (Keputusan pembangun, belum dikoreksi pemilik.)

## 5. Sumber data dan cara membacanya

Semua file dikenali otomatis dari tanda kolomnya, bukan dari nama file.

| Sumber | Tanda pengenal | Isi yang dipakai |
|---|---|---|
| **Data Tim** (ekspor SIM Puspresnas) | Kolom `ID Tim, Judul Luaran, Nama Ketua, Bidang Kompetisi, Tahapan Kompetisi, Tanggal Dibuat, Terakhir Diperbarui` | Pendaftar dan pembersihan. Tidak ada kolom departemen. |
| **Laporan Review** (ekspor SIM Puspresnas) | Baris 1 berisi `Bidang, Tim/Judul, Status Upload, Mahasiswa, Dosen, Review Mahasiswa, Review Dosen, Nilai Rata-rata, ID Tim`; baris 2 adalah subjudul (NRP, Nama, Departemen, …) | Format bertingkat: satu baris tim, lalu baris lanjutan untuk anggota lain dan reviewer kedua. **Anggota di baris pertama = ketua.** Dari sini diambil departemen ketua, nilai 2 dosen penalaran, nilai format KSN, dan status upload. |
| **Perangkingan / Berkas** (ekspor SIM Puspresnas) | Ditentukan setelah melihat contoh ekspornya | Cadangan/pelengkap. Belum ada contoh mentah di `_spreadsheets`. |
| **Pengumuman calon akun Simbelmawa** (ITS) | Header `Bidang PKM, Judul PKM, Nama Ketua, Departemen Ketua` | Tahap "calon akun" (426 pada 2025). Angka akun final (311) diambil dari teks tempelan Simbelmawa di tahap 4. Lihat `docs/aturan-2025.md` (f). |
| **PDF pengumuman pendanaan** (Kemdiktisaintek) | PDF teks (bukan scan). Lampiran 1 = rekap per PT (`No, LLDikti/PTN, kelas, Kode PT, Perguruan Tinggi, K, KC, KI, PI, PM, RE, RSH, VGK, Judul, Pendanaan`); Lampiran 2 = daftar judul (`…, Bidang, Judul, NIM, Nama Ketua, Pendanaan`) | Posisi ITS dan daftar tim ITS yang didanai. Dibaca dengan pdf.js berdasarkan posisi x/y teks. Baris subtotal ("… Total") dibuang. |
| **PDF pengumuman insentif dan peserta PIMNAS** (Kemdiktisaintek) | Insentif: Lampiran 1 rekap per PT (AI, GFT) + Lampiran 2 daftar judul. PIMNAS: Lampiran-3 rekap per PT per bidang + Lampiran-4 daftar judul | Hasil akhir insentif dan PIMNAS. Lihat `docs/aturan-2025.md` (g). |
| **Tempelan Simbelmawa** | Daftar usulan: `No., Pengusul, Judul, Isian identitas, Bidang, Status Submit, Validasi dosen, Validasi pimpinan, Aksi`; pelaporan: `No., Pengusul, Judul, Skema, Laporan…, Validasi Dosen Pendamping` | Progres unggah, tahap Akun Simbelmawa, progres laporan. HTML clipboard dibaca lebih dulu. Lihat `docs/aturan-2025.md` (h). *(Desember 2026 menu operator Simbelmawa tidak menampilkan data di luar periode; format diambil dari salinan manual 2025.)* |
| **Nilai juri nasional** | Ditentukan setelah sumbernya dipastikan (nilai 1.100–1.300 pada 2025) | Medali per skema. |
| **Tabel rujukan** (bawaan, bisa diedit dan diunduh/diunggah sebagai Excel) | — | Kode NRP → prodi → departemen → fakultas → HMD, jumlah mahasiswa aktif per HMD, dan isian Terprogresif per HMD. |

**Normalisasi bidang**: semua variasi nama dipetakan ke 10 kode (RE, RSH, K, PM, PI, KC, KI, VGK, GFT, AI). Contoh variasi: "PKM Video Gagasan Kreatif", "PKM Video Gagasan Konstruktif - [PKM-VGK]", "PKMVGK", "VGK". Nama yang tidak dikenal tidak ditebak; muncul sebagai peringatan.

**Atribusi departemen**: semua angka di tingkat tim masuk ke departemen ketua. Pengecualiannya kategori "Mahasiswa Terbanyak Mendapat Pendanaan", yang menghitung setiap anggota menurut departemennya sendiri.

## 6. Pembersihan data

1. **Entri uji coba** dibuang. Aturan persisnya (pola judul/nama seperti "test") diturunkan dari 21 entri di sheet `Data yang tidak diperhitungkan` dan harus mereproduksi tepat 21 entri.
2. **Duplikat judul + bidang** dibuang. Judul dinormalisasi (huruf kecil, spasi dan tanda baca dirapikan). Aturan baris mana yang dipertahankan diturunkan dari data 2025 dan harus mereproduksi tepat 41 entri. Judul sama dengan bidang berbeda **tetap dihitung**, tapi ditandai.
3. Setiap baris yang dibuang muncul di **Laporan Pembersihan** beserta alasannya, dan bisa diunduh.

Hasil yang harus direproduksi: 2.244 → 2.223 → **2.182**.

## 7. Halaman

| Halaman | Isi |
|---|---|
| **Unggah Data** | Kotak seret-lepas yang mengenali jenis file sendiri, kotak tempel Simbelmawa, isian tenggat, dan tabel rujukan. Ada daftar "data yang sudah dimuat" beserta tanggal dan jumlah barisnya. Sesudah unggah muncul Laporan Pembersihan. |
| **Ringkasan** | Kartu angka utama dan funnel 8 tahap. Didanai dan insentif tampil berdampingan di tingkat yang sama. Tahap tanpa data berwarna abu-abu dengan keterangan "belum diunggah". Tombol "Unduh ringkasan PDF". |
| **Liga** | Jumlah per bidang, departemen, dan fakultas; sebaran nilai; persentase ≥300; ranking per bidang. |
| **Review** | Progres per dosen (ditugaskan / sudah / belum / %), daftar proposal belum dinilai, dan peringatan selisih nilai antar-reviewer (batas awal 100, bisa diubah). |
| **Simbelmawa** | Progres per bidang per tahap (isian identitas → submit → validasi dosen → validasi pimpinan), sisa waktu menuju tenggat, tim tertinggal beserta kekurangannya, dan progres validasi laporan. *(Dibangun di tahap 4.)* |
| **Pendanaan & PIMNAS** | Kode PT (awal 002002), kartu Didanai/Insentif/PIMNAS/peringkat, peringkat per bidang, 10 besar PT per pengumuman, tabel tim PT kita (dicocokkan ke tim Liga), rincian per departemen/fakultas ketua saat pengumuman. *(Dibangun di tahap 3.)* |
| **Penghargaan Liga** | Semua kategori pada §8, dengan langkah hitung yang bisa dibuka per HMD. |
| **Tentang & Panduan** | Atribusi, pernyataan privasi, dan panduan pemakaian langkah demi langkah. |

Setiap tabel punya tombol Excel dan setiap grafik punya tombol PNG.

## 8. Aturan penghargaan (sesuai Panduan Liga PKM ITS 2025)

| Kategori | Aturan |
|---|---|
| **Juara Umum** | HMD (dari departemen ketua) dengan jumlah tim mendapat pendanaan terbanyak: skema pendanaan **dan** insentif, sesuai penetapan 2025 (diperbarui 14 Des 2026 setelah rekonsiliasi). Bila seri, diurutkan menurut akumulasi nilai Liga. |
| **HMD Tim Terbanyak per Skema** | Delapan skema (RE, RSH, K, PM, PI, KC, KI, VGK). Tiga besar per skema: setara emas, perak, perunggu. |
| **HMD Mahasiswa Terbanyak** | Jumlah mahasiswa (ketua dan anggota) di tim mendapat pendanaan (pendanaan + insentif), dihitung menurut departemen masing-masing. Tiga besar. |
| **HMD Terkontributif** | Satu ranking gabungan. Kuantitas = proposal ber-akun Simbelmawa ÷ jumlah mahasiswa HMD. Kualitas = total nilai Liga proposal tersebut ÷ (700 × jumlah proposal). **Skor = [0,4 × (kuantitas ÷ kuantitas tertinggi) + 0,6 × kualitas] × 100.** Rincian per bidang ditampilkan sebagai informasi. Contoh di panduan dipakai sebagai tes (presisi penuh 73,65; panduan menulis 73,6 karena pembulatan langkah antara). |
| **HMD Terprogresif** | Nilai = Σ bobot × capaian valid (0–1), total 0–100. Bobotnya: (1) unggahan medsos 15%, diisi manual; (2) agenda bikom/sosialisasi 20%, diisi manual; (3) proposal ber-akun Simbelmawa ÷ proposal yang tersubmit di Liga 20%; (4) mahasiswa yang ikut tim PKM ÷ mahasiswa aktif 10%; (5) pengurus HMD yang ikut PKM ÷ total pengurus 10%; (6) punya database PKM 25% (ya = 1, tidak = 0). Capaian di atas 1 dibatasi menjadi 1 dan diberi peringatan. |
| **Medali per skema** | Total = nilai Liga (dosen penalaran ITS) + nilai juri nasional dari ITS. Tiga besar per skema. Daftar skemanya mengikuti `Rekap All` 2025 (10 skema). Nilai juri nasional = "Total Nilai" di PDF Hasil Penilaian Simbelmawa, dicocokkan lewat NIM ketua. |

**Perbedaan dengan cara hitung 2025** (keputusan pemilik: ikuti panduan) dijelaskan di halaman Penghargaan:
- Terkontributif 2025 tidak membagi dengan kuantitas tertinggi. Juaranya HMTI, HMDS, HMDM; dengan rumus panduan menjadi HIMATEKINS, HMTK, HIMKA.
- Terprogresif 2025 menjumlahkan tanpa bobot dan poin (3) memakai jumlah mahasiswa. Juara 3 bergeser dari HMTB ke HIMATEKLA.

## 9. Tes dan rekonsiliasi

- **Logika inti** (pembaca file, pembersihan, agregasi, rumus penghargaan) berupa fungsi murni di `js/core/`. Fungsi-fungsi ini tidak menyentuh DOM.
- **`tests.html`** menjalankan tes di browser terhadap fixture sintetis yang jawabannya sudah diketahui, termasuk contoh rumus di panduan.
- **Rekonsiliasi data asli, lokal saja**: `tools/rekonsiliasi.py` membaca `_spreadsheets` dan menulis angka acuan ke `local/acuan.json` (masuk `.gitignore`). Kalau file itu ada, `tests.html` memuat file asli yang dipilih pengguna dan membandingkan setiap angka dengan acuan. Hasilnya dicetak sebagai tabel cocok/tidak cocok.
- **Angka wajib cocok** (diperbarui sesuai keputusan pemilik, lihat `docs/aturan-2025.md`): 2.244 / 2.223 / 2.169 pendaftar; 2.060 bernilai; 1.530 ≥300; 426 calon akun; 311 akun; 44 didanai; 12 PIMNAS 38. Angka 13 insentif berasal dari rekap tracking (57 lolos − 44 didanai) dan diperlakukan sebagai acuan sementara sampai dikonfirmasi dari daftar insentif resmi. Untuk penghargaan, yang dicocokkan adalah **bahan hitungnya** (jumlah proposal, total nilai, jumlah mahasiswa per HMD, nilai juri nasional), sedangkan skor akhirnya dicocokkan dengan rumus panduan.
- Selisih 2.183 bernilai vs 2.182 bersih harus dijelaskan oleh tes: proposal mana dan mengapa.

## 10. Privasi dan data sintetis

- Repo tidak pernah berisi data asli. `.gitignore` menutup `local/`, `*.xlsx` di luar `demo/`, dan `*.pdf` di luar `demo/`.
- `tools/buat_data_sintetis.py` membuat file demo di `demo/` dengan **struktur kolom identik** ekspor asli: Data Tim, Laporan Review, calon akun, Data HMD (xlsx); pengumuman pendanaan, insentif, peserta PIMNAS, dan Hasil Penilaian (PDF tiruan **tanpa kop surat resmi**, bertanda "DATA SINTETIS – CONTOH"); serta tabel tempelan Simbelmawa. Nama, NRP (urut 9000–9999), dan judul buatan; PT lain "Universitas Contoh NNN". Angka yang seharusnya muncul ada di `demo/acuan-demo.json` dan dicocokkan oleh tes.
- Situs demo punya tombol "Muat data contoh" (juga lewat alamat `?contoh=1`) dengan spanduk "DATA CONTOH".
- `tools/cek_privasi.py` (lokal) memastikan tidak ada nama, NRP/NIDN, email, nomor HP, atau judul dari data asli di file yang dilacak git.

## 11. Urutan pengerjaan (tiap tahap diuji dengan data asli lalu ditunjukkan ke pemilik)

1. **MVP**: kerangka situs, Unggah Data, Data Tim + Laporan Review → pembersihan, funnel (tahap 1–4), dan rincian per bidang/departemen/fakultas. Ekspor Excel dan PNG.
2. Review dan ranking: progres dosen, selisih nilai, ranking per bidang, tahap akun Simbelmawa.
3. PDF pengumuman: pendanaan (Lampiran 1 dan 2), insentif, PIMNAS, dan posisi ITS.
4. Teks tempel Simbelmawa dan tenggat (bentuk teks dicek bersama di Chrome).
5. Penghargaan Liga.
6. Ringkasan PDF, README, panduan pengguna, data sintetis, dan GitHub Pages.

## 12. Diserahkan ke pembangun (keputusan kecil)

- Tata letak visual dan warna. Mengikuti identitas biru ITS/Liga, tanpa logo resmi.
- Batas awal selisih nilai: 100.
- Grafik funnel: ECharts funnel; didanai dan insentif berdampingan.

## 13. Masih terbuka

Semua butir yang dulu terbuka sudah terjawab:
- sumber nilai juri nasional (PDF Hasil Penilaian Simbelmawa, tahap 5);
- contoh PDF insentif dan peserta PIMNAS (tahap 3);
- bentuk teks tempelan Simbelmawa (tahap 4, dari salinan 2025; perlu dicoba sekali saat periode PKM berikutnya dibuka);
- lokasi repo (folder sesi ini; dipindah ke repo GitHub terpisah saat publikasi).

Ekspor "Perangkingan"/"Berkas" SIM Puspresnas tidak dipakai, karena datanya sudah tercakup Laporan Review.
