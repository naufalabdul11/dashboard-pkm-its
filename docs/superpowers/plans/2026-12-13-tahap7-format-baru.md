# Tahap 7: Format Data Baru SIM Puspresnas & Simbelmawa — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dashboard membaca semua format yang ditemukan saat eksplorasi 13 Des 2026:
- ekspor Perangkingan dan Data Tim bertingkat dari SIM;
- tempelan Simbelmawa: Rekap Tahapan, Pelaksanaan, Pelaporan berikon, dan Registrasi PIMNAS;
- PDF pengumuman yang menyimpan semua PT;
- tahun dataset;
- nama fakultas lengkap.

Ini menjadi fondasi untuk tahap 8–9.

**Architecture:** Melanjutkan branch `mvp-dashboard-pkm`. Parser baru berupa fungsi murni di `js/core/` dan menghasilkan struktur yang sudah dipakai, supaya halaman lama tetap jalan:
- Perangkingan menghasilkan `TimReview` dengan `anggota` hanya berisi ketua;
- Data Tim bertingkat menghasilkan `TimDaftar` ditambah `anggota` per ID.

Anggota tim diambil lewat satu fungsi, `anggotaTim(s, id)`.

**Tech Stack:** sama.

**Spec:** `docs/superpowers/specs/2026-12-13-pengembangan-lanjutan-design.md` §2, §5 (tahap 7); dasar: `2026-12-12-dashboard-pkm-its-design.md`.

## Global Constraints

- Semua constraint tahap sebelumnya berlaku: privasi, CSP `connect-src 'none'`, tanpa build, dan rekonsiliasi lokal saja.
- **Perangkingan** (`Data Review PKM`, datar): header wajib `ID Tim`, `Nilai Rata-rata`, `Reviewer Dosen 1`, `Nilai Dosen 1`. Bernilai = Nilai Rata-rata > 0 (aturan (c)). Jika Laporan Review **dan** Perangkingan dimuat bersamaan, **Perangkingan menjadi sumber nilai** dan Laporan Review hanya menyumbang anggota, dengan peringatan bila nilai rata-rata satu ID berbeda.
- **Data Tim bertingkat** (`Data Tim PKM`): header `Bidang`, `Tim/Judul`, `Status Upload`, `Mahasiswa`, `Dosen`, `ID Tim`, dan **tanpa** `Review Dosen` (pembeda dari Laporan Review).
  - Pendaftar = semua blok ber-ID.
  - Ketua = baris mahasiswa pertama.
  - Ekspor ini tidak memuat tahun: bila jumlah tim > 3.500, beri peringatan "kemungkinan semua tahun — pilih filter tahun di SIM sebelum mengunduh".
- **Tahun dataset:** `state.tahun` (angka). Diambil otomatis dari Data Tim lama (kolom Tahapan "… 2025") atau dari PDF/Rekap Tahapan bila ada; bila tidak, pengguna mengisinya di Unggah Data (bawaan: tahun berjalan + 1 bila bulan ≥ 10, misalnya Des 2026 → 2027). Ditampilkan di header halaman.
- **Tempelan Simbelmawa** dikenali dari header:
  - **rekapTahapan:** `Bidang`, `Usulan`, `Isian Identitas`, `Unggah Proposal`, `Validasi Dosen`, `Validasi Pimpinan`; tanpa `Pengusul`.
  - **pelaksanaan:** `Pengusul`, `Persentase Capaian`, `Sisa Dana`.
  - **pelaporan:** `Pengusul`, `Laporan Kemajuan`, `Laporan Akhir`. Sel berikon `fa-check-circle` dibaca sebagai "Ada", sel kosong sebagai "Belum". Format lama 2025 (teks "Disetujui") tetap didukung.
  - **pimnas:** `Usulan`, `Keanggotaan`, `Kehadiran`.
  - **usulan:** seperti tahap 4.

  Tempelan teks biasa yang kehilangan ikon diberi peringatan "tempel ulang dari tabel (format HTML)".
- **PDF pengumuman:** daftar judul **semua PT** disimpan sebagai `judulSemua: {kodePT, pt, bidang, judul, nimKetua, namaKetua, dana}[]` (data publik pengumuman, tetap di memori browser). `judulKita` tetap ada (= filter kode PT).
- **Fakultas** tampil sebagai nama lengkap + julukan. Peta tetap: SCIENTICS = Fakultas Sains dan Analitika Data; INDSYS = Fakultas Teknologi Industri dan Rekayasa Sistem; CIVPLAN = Fakultas Teknik Sipil, Perencanaan, dan Kebumian; MARTECH = Fakultas Teknologi Kelautan; ELECTICS = Fakultas Teknologi Elektro dan Informatika Cerdas; CREABIZ = Fakultas Desain Kreatif dan Bisnis Digital; VOCATION = Fakultas Vokasi; **FKK → MEDICS** = Fakultas Kedokteran dan Kesehatan. Kode di data tetap julukan (`MEDICS`), dan nama lengkapnya lewat `namaFakultas(kode)`.
- **Prodi baru:** 11 prodi yang belum terpetakan dari kode NRP dicocokkan ke daftar prodi Data Referensi Simbelmawa. **Departemen induknya dikonfirmasi pemilik** sebelum dimasukkan; daftar diberikan di Task 6.

## Review Focus

- **Perangkingan dan Laporan Review 2025 dimuat bersama** (ID sama, nilai bisa berbeda karena beda waktu unduh). Harapannya: nilai dari Perangkingan, peringatan menyebut jumlah ID yang berbeda, tidak ada tim ganda. → tes di Task 2.
- **Data Tim bertingkat tanpa filter tahun** (6.747 tim). Harapannya: peringatan jelas; pemrosesan tetap selesai cepat (< 3 detik); tidak membeku. → tes di Task 3.
- **Tempelan pelaporan teks biasa** (ikon hilang). Harapannya: tidak semua tim dianggap "Belum" diam-diam; muncul peringatan. → tes di Task 4.
- **PDF dengan semua PT dimuat lalu kode PT diganti.** Harapannya: `judulKita` dihitung ulang dari `judulSemua` tanpa unggah ulang (memperbaiki Minor tahap 3 "stale kode PT"). → tes di Task 5.
- **Data Tim lama (tahap 1) tetap bekerja** bersama format baru, termasuk rekonsiliasi 2025 yang ada. → Task 7.

---

### Task 1: Acuan lokal untuk format baru

**Files:** Modify `tools/serve.py` (allowlist `berkas_asli` untuk xlsx di luar `_spreadsheets`), `local/config.json` (lokal), `tools/turunkan_aturan.py`.

- [ ] **Step 1:** Generalisasi `/_asli_pdf/<kunci>` menjadi `/_asli_berkas/<kunci>` (pdf/xlsx dari allowlist `berkas_asli`; `pdf_asli` tetap dibaca). Daftarkan `perangkingan2025` (`template-rangking-pkm_2026-12-13.xlsx`) dan `dataTimRingkas2025` (`daftar-summary-pkm_2026-12-13 (2).xlsx`). Uji ulang `tools/cek_host.sh`.
- [ ] **Step 2:** Tambahkan ke `local/acuan.json` → `formatBaru`:
  - Perangkingan: jumlah tim, bernilai (> 0), ≥300, per bidang, dan **jumlah ID yang nilai rata-ratanya sama/berbeda dengan BISMILLAH INI BENAR**.
  - Data Tim bertingkat: jumlah tim, status SUDAH/BELUM, jumlah mahasiswa unik, dan irisan ID dengan Data Tim lama.
- [ ] **Step 3:** Jalankan. Catat angkanya di ledger.
- [ ] **Step 4:** Commit.

### Task 2: Parser Perangkingan

**Files:** Create `js/core/perangkingan.js`, `tests/fixtures/perangkingan.js`, `tests/perangkingan.test.js`. Modify `js/core/deteksi.js` (+ `JENIS.perangkingan`), `js/ui/unggah.js`, `js/state.js` (+ `perangkingan`), `js/ui/turunan.js`.

**Interfaces:**
- `parsePerangkingan(baris) -> {tim: TimReview[], peringatan}`. `TimReview` mengikuti `review.js`:
  - `anggota` = `[ketua]`;
  - `reviewDosen` = 2 entri `{nama, nilai, catatan}`;
  - `pembimbing` = `{nidn, nama, departemen}`;
  - `nilaiRata`;
  - `statusUpload` = 'SUDAH' bila ada nilai, selain itu null.
- `sumberNilai(s) -> TimReview[] | null` di `turunan.js`. Perangkingan didahulukan; anggota digabung dari Laporan Review atau Data Tim bertingkat lewat `anggotaTim`. Semua halaman memakai fungsi ini menggantikan `s.review.tim`.

- [ ] **Step 1: Tes.**
  - Header dikenali dan bukan Laporan Review.
  - 3 tim fixture dengan nilai "567,5", "#N/A", dan kosong.
  - Reviewer dosen 2 terbaca.
  - Bila dimuat bersama Laporan Review berbeda nilai: nilai dari Perangkingan dan muncul peringatan `n ID berbeda nilai`.
  - Funnel memakai Perangkingan.
- [ ] **Step 2:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3:** Commit.

### Task 3: Parser Data Tim bertingkat dan tahun dataset

**Files:** Create `js/core/dataTimRingkas.js`, fixtures, tests. Modify `js/core/deteksi.js` (+ `JENIS.dataTimRingkas`), `js/ui/unggah.js`, `js/state.js` (+ `tahun`, `setelTahun`), `js/ui/turunan.js` (+ `anggotaTim(s, id)`), `js/core/penghargaan.js` / `agregasi.js` (anggota dan NRP ketua lewat `anggotaTim`), header di `index.html`/`main.js` (tahun).

**Interfaces:**
- `parseDataTimRingkas(baris) -> {tim: TimDaftar[] (id, judul, bidang, bidangAsli, ketua (nama), statusUpload, tahapan: null), anggota: Map<id, {nrp, nama, departemen}[]>, pembimbing: Map<id, {...}>, peringatan}`.
- `state.dataTim` dari format ini memuat `{..., format: 'ringkas', anggota, pembimbing}`; pembersihan (aturan a/b) berlaku sama.
- `tahunDataset(s) -> number|null` dan `setelTahun(n)`.

- [ ] **Step 1: Tes.**
  - Fixture bertingkat 4 tim (1 BELUM, 1 uji coba, 1 duplikat): mentah 4, bersih 2, anggota per ID benar.
  - Ketua = baris mahasiswa pertama.
  - Departemen ketua dari NRP (aturan c2).
  - Header Laporan Review tidak salah dikenali sebagai ringkas, dan sebaliknya.
  - Peringatan bila > 3.500 tim.
  - Sintetis 6.800 tim diproses < 3 detik.
  - Tahun terisi dari kolom Tahapan Data Tim lama; tanpa sumber → bawaan aturan bulan.
- [ ] **Step 2:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3:** Commit.

### Task 4: Tempelan Simbelmawa jenis baru

**Files:** Modify `js/core/tempelan.js` (ikon → teks), `js/core/simbelmawa.js` (jenis rekapTahapan, pelaksanaan, pelaporan v2, pimnas), `js/ui/unggah.js`, `js/ui/simbelmawa.js` (bagian baru: rekap tahapan resmi vs kuota, pelaksanaan: capaian dan sisa dana, pelaporan kemajuan/akhir, kehadiran PIMNAS), fixtures, tests.

- [ ] **Step 1: Tangkap contoh struktur asli (lokal).** Dengan sesi operator yang aktif, ambil `outerHTML` satu tabel dari setiap halaman (Beranda, Pelaksanaan, Pelaporan, Registrasi Peserta PIMNAS, Identitas Usulan). Semua teks diganti huruf `a`/angka `9` sebelum disimpan ke `local/contoh-tabel/`. Dari situ dibuat fixture sintetis di `tests/fixtures/tempelan2.js`. Kalau sesi sudah habis, minta pemilik login lagi.
- [ ] **Step 2: Tes.**
  - Setiap jenis dikenali.
  - Ikon `fa-check-circle` → "Ada", sel kosong → "Belum".
  - Rekap Tahapan → angka per bidang dan total.
  - Pelaksanaan → persen capaian (angka), sisa dana (rupiah).
  - PIMNAS → keanggotaan/kehadiran (angka).
  - Pelaporan teks biasa tanpa ikon → peringatan.
  - Penggabungan per halaman tidak menggandakan tim.
- [ ] **Step 3:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 4: Coba tempel sungguhan** di browser dari tab Simbelmawa pemilik: salin tabel, tempel ke dashboard lokal. Harapan: jumlah tim sama dengan "Total" di Simbelmawa.
- [ ] **Step 5:** Commit.

### Task 5: PDF pengumuman menyimpan semua PT

**Files:** Modify `js/core/pengumuman.js` (`judulSemua`), `js/ui/unggah.js` (`judulKita` diturunkan dari `judulSemua` + kode PT saat dibaca), `js/state.js`, tests, `tests/rekonsiliasi.js`.

- [ ] **Step 1: Tes.**
  - Fixture pendanaan/insentif/PIMNAS: `judulSemua` memuat baris PT lain dengan kode PT dan nama PT.
  - Mengganti kode PT memperbarui `judulKita` dan halaman tanpa unggah ulang.
- [ ] **Step 2:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Rekonsiliasi 2025.** Jumlah `judulSemua` = Grand Total judul: pendanaan 1.590; insentif dan PIMNAS = jumlah rekap.
- [ ] **Step 4:** Commit.

### Task 6: Fakultas lengkap dan prodi baru

**Files:** Modify `js/data/rujukan.js` (FKK → MEDICS), `js/core/rujukan.js` (+ `namaFakultas`), `tools/buat_rujukan.py`, `js/data/kodeNrp.js`, UI yang menampilkan fakultas, tests.

- [ ] **Step 1: Tes.** `namaFakultas('MEDICS')` = 'Fakultas Kedokteran dan Kesehatan (MEDICS)'. Tidak ada lagi kode 'FKK'. Rincian per fakultas menampilkan nama lengkap.
- [ ] **Step 2:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Prodi baru.** Susun daftar 11 kode NRP tanpa departemen beserta nama prodinya (dari Data Referensi Simbelmawa) dan usulan departemen induk. **Minta konfirmasi pemilik** sebelum memasukkannya ke `kodeNrp.js`/`rujukan.js`.
- [ ] **Step 4:** Commit.

### Task 7: Rekonsiliasi, dokumen, dan demo

- [ ] **Step 1:** `tests/rekonsiliasi.js` + bagian format baru:
  - Perangkingan 2025 = acuan (jumlah, bernilai, ≥300);
  - Data Tim bertingkat 2025 = acuan;
  - semua cek lama tetap lulus.
- [ ] **Step 2:** Jalankan tes unit, cetak, rekonsiliasi, cek host, dan cek privasi. Harapan: semua lulus.
- [ ] **Step 3:** Perbarui `docs/aturan-2025.md` (bagian j: format baru, sumber nilai, tahun) dan `docs/panduan-pengguna.md` (cara unduh dengan filter; tempelan baru). Perbarui generator data sintetis untuk format baru (Perangkingan dan Data Tim bertingkat) beserta `acuan-demo.json`.
- [ ] **Step 4:** Commit. Tinjauan akhir independen, lalu demo.
