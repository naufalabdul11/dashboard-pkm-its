# Tahap 5: Penghargaan Liga PKM ITS — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halaman "Penghargaan" yang menghitung keenam kategori penghargaan Liga sesuai Panduan Liga PKM ITS 2025 §3.3–3.4, lengkap dengan langkah hitung yang bisa dibuka per HMD. Bahan hitungnya diambil dari data yang sudah ada, ditambah dua masukan baru: PDF "Hasil Penilaian" Simbelmawa (nilai penilai nasional) dan templat Data HMD.

**Architecture:** Melanjutkan branch `mvp-dashboard-pkm`. Logika berupa fungsi murni:
- `js/core/hmd.js`: nama HMD → kode HMD, dan parser templat/form Data HMD;
- `js/core/penilaian.js`: parser PDF Hasil Penilaian;
- `js/core/penghargaan.js`: keenam kategori.

UI: `js/ui/penghargaan.js`. Data HMD juga bisa diunduh sebagai templat Excel, diisi atau dikoreksi panitia, lalu diunggah ulang.

**Tech Stack:** sama dengan tahap sebelumnya.

**Spec:** `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md` §8 (aturan penghargaan, keputusan pemilik: rumus panduan). Aturan: `docs/aturan-2025.md`.

## Global Constraints

- Semua Global Constraints tahap sebelumnya tetap berlaku.
- **HMD sebuah tim** = HMD dari departemen **ketua saat itu**: departemen ketua Liga untuk Liga dan akun, dan departemen ketua di PDF (lewat NIM/kode NRP, aturan (g)) untuk didanai dan insentif. Departemen → HMD lewat `js/data/rujukan.js`. Satu HMD bisa mencakup beberapa departemen (mis. HIMATEKTRO = Teknik Elektro + Teknik Telekomunikasi). Nama tampilan: `Departemen/HMD`.
- **Peringkat** di semua kategori: kompetisi (1, 2, 2, 4). Seri hanya dipecah bila panduan menyebut pemecahnya.
- **Kategori dan rumusnya** (Panduan §3.4; keputusan pemilik 12 Des 2026: rumus panduan):
  1. **Juara Umum**: jumlah tim didanai (skema pendanaan) per HMD. Bila seri, akumulasi nilai Liga (`nilaiRata`) tim-tim didanai HMD itu.
  2. **HMD Tim Terbanyak per Skema** (RE, RSH, K, PM, PI, KC, KI, VGK): jumlah tim didanai per HMD per skema. Tiga besar per skema (emas, perak, perunggu).
  3. **HMD Mahasiswa Terbanyak**: jumlah mahasiswa (ketua + anggota) tim didanai, menurut departemen **masing-masing mahasiswa** (dari NRP lewat kode NRP). Anggota diambil dari Laporan Review tim Liga yang cocok. *Catatan: pergantian anggota setelah Liga tidak terlihat.* Tiga besar.
  4. **HMD Terkontributif** (satu ranking gabungan, keputusan pemilik):
     - kuantitas = proposal ber-akun Simbelmawa milik HMD ÷ jumlah mahasiswa HMD;
     - kualitas = Σ nilai Liga proposal itu ÷ (700 × jumlah proposal itu);
     - skor = [0,4 × kuantitas ÷ kuantitas tertinggi + 0,6 × kualitas] × 100.

     "Proposal ber-akun" = tim di tempelan daftar usulan Simbelmawa (tahap 4), yang dicocokkan ke tim Liga untuk nilainya. Bila tempelan tidak ada, dipakai calon akun yang cocok, dengan peringatan. Tes wajib: contoh panduan (50 proposal, 600 mahasiswa, total 30.000, kuantitas tertinggi 0,15) → **73,6**.
  5. **HMD Terprogresif**: skor = Σ bobot × capaian (0–1, dibatasi), total 0–100. Bobot: (1) 15% unggahan medsos, nilai panitia 0–1; (2) 20% agenda, nilai panitia 0–1; (3) 20% proposal ber-akun ÷ proposal yang tersubmit di Liga (tim bersih, departemen ketua); (4) 10% mahasiswa yang ikut tim Liga ÷ mahasiswa aktif; (5) 10% pengurus ikut PKM ÷ total pengurus; (6) 25% database PKM (Ya = 1). Capaian > 1 dibatasi menjadi 1 dan diperingatkan.
  6. **Tim Peraih Medali per Skema** (10 skema): di antara tim **didanai dan insentif**, total = nilai Liga (`nilaiRata`) + nilai penilai nasional ("Total Nilai" di Hasil Penilaian; dicocokkan lewat NIM ketua, cadangannya judul). Tiga besar per skema. Tim tanpa nilai nasional tidak ikut dan didaftar.
- **Data HMD** (per HMD): mahasiswa aktif, total pengurus, pengurus ikut PKM, database (Ya/Tidak), nilai poin 1, dan nilai poin 2. Sumbernya:
  - (a) **templat dashboard** (Excel berkolom tetap, bisa diunduh dengan isi dari data yang sudah dimuat);
  - (b) **ekspor Google Form "Pengumpulan Data HMD"**: angka diambil dari angka pertama di teks ("284 Orang" → 284); isian yang tidak berupa angka murni ditandai "perlu dicek"; nilai poin 1 dan 2 kosong.

  Isian yang kosong membuat kategori yang membutuhkannya tampil "data belum lengkap" untuk HMD tersebut.
- **Nama HMD** dari form/templat dicocokkan ke kode HMD di rujukan: huruf besar, tanpa spasi, tanpa akhiran "-ITS"/" ITS", akronim dalam kurung, ditambah alias (mis. "Himpunanan Mahasiswa Mesin" → HMM, "Hima Sthapati" → HIMASTHAPATI, "Himpunan Mahasiswa Teknik Fisika" → HMTF). Yang tidak dikenal diperingatkan.
- **"Dosen dengan Bimbingan Terbanyak"** ada di olahan manual 2025, tetapi tidak di panduan, jadi **tidak dibuat**.
- **Angka 2025 yang wajib direproduksi**: diambil dari `local/acuan.json` (Task 1), yaitu hasil `Rekap All`, ditambah hasil rumus panduan yang dihitung dari bahan manual. Selisih karena perbedaan sumber (snapshot nilai, cara hitung 2025) dicatat, bukan dipaksa sama.

## Review Focus

- **Data HMD tidak lengkap, angka berupa teks ("Estimasi: 643 Mahasiswa"), nol, atau HMD tak dikenal.** Harapannya: tidak ada pembagian dengan nol atau NaN; HMD tersebut ditandai, kategori lain tetap jalan. → tes di Task 2 dan Task 4.
- **Seri di semua kategori** (mis. dua HMD sama-sama 4 tim didanai). Harapannya: peringkat sama, kecuali Juara Umum yang dipecah dengan akumulasi nilai Liga. → tes di Task 4.
- **Tim didanai yang tidak cocok ke tim Liga** (tanpa nilai Liga atau anggota). Harapannya: tetap dihitung di kategori yang hanya butuh jumlah (Juara Umum, per skema); dikecualikan dari kategori yang butuh nilai atau anggota, dan dilaporkan. → tes di Task 4.
- **PDF Hasil Penilaian dengan proposal yang tidak lolos tahap 1** (tanpa "Total Nilai") **atau PDF tahun lain.** Harapannya: nilai kosong, bukan 0; tahun di PDF ditampilkan dan diperingatkan bila berbeda dari tahun data lain. → tes di Task 3.
- **Satu HMD mencakup beberapa departemen.** Harapannya: angkanya dijumlahkan di HMD; tampilan menyebut departemennya. → tes di Task 4.

---

## Struktur File

```
js/core/hmd.js              kodeHmd(nama), parseDataHmd(baris) (templat + form), TEMPLAT_KOLOM
js/core/penilaian.js        deteksi & parse PDF Hasil Penilaian -> {tahun, proposal: {nim, bidang, judul, lolosTahap1, totalNilai, danaDisetujui}[]}
js/core/penghargaan.js      juaraUmum(), terbanyakPerSkema(), mahasiswaTerbanyak(), terkontributif(), terprogresif(), medali()
js/core/deteksi.js          + jenis 'dataHmd' (templat dan form)
js/state.js                 + dataHmd, penilaian
js/ui/unggah.js             menerima Data HMD (xlsx) dan PDF Hasil Penilaian
js/ui/penghargaan.js        halaman #penghargaan (+ unduh templat Data HMD)
tests/fixtures/hmd.js, tests/fixtures/penilaian.js
tests/hmd.test.js, tests/penilaian.test.js, tests/penghargaan.test.js (+ ui)
tools/turunkan_aturan.py    acuan tahap 5
tests/rekonsiliasi.js       + penghargaan 2025
docs/aturan-2025.md         (i) penghargaan
```

---

### Task 1: Acuan tahap 5 dari olahan manual

**Files:** Modify `tools/turunkan_aturan.py`.

**Interfaces:**
- Produces: `local/acuan.json` → `penghargaan`, berisi:
  - `hasil2025` (dari `Rekap All`): juara umum, mahasiswa terbanyak, terbanyak skema K, terkontributif, terprogresif, dan medali (judul per skema per peringkat);
  - `bahan`: dari `HMD Terprogresif`, per HMD nilai C, E, F, K, L, N; dari `Juara Umum`, per departemen proposal lolos Simbelmawa dan total nilai; dari `Tim`, per judul Nilai Dosen ITS, Nilai Jurnas, Total;
  - `rumusPanduan`: hasil Terkontributif dan Terprogresif yang dihitung ulang dengan **rumus panduan dari bahan manual** (2025: Terkontributif HIMATEKINS, HMTK, HIMKA; Terprogresif Himatekk, HMTL, HIMATEKLA);
  - `nilaiNasional2025`: NRP ketua → Nilai, dari `Rekap Nilai Simbelmawa.xlsx`.

- [ ] **Step 1: Tambahkan pembacaan dan hitungan.**
- [ ] **Step 2: Jalankan skrip.** Harapan: hasil `Rekap All` tercetak dan `rumusPanduan` sesuai Global Constraints.
- [ ] **Step 3: Commit** — `git commit -m "acuan tahap 5 dari olahan manual penghargaan"`

### Task 2: HMD — nama, templat, dan form Data HMD

**Files:** Create `js/core/hmd.js`, `tests/fixtures/hmd.js`, `tests/hmd.test.js`. Modify `js/core/deteksi.js`.

**Interfaces:**
- Produces: `kodeHmd(nama: string, rujukan = RUJUKAN) -> string | null` sesuai Global Constraints.
- Produces: `TEMPLAT_KOLOM = ['HMD', 'Mahasiswa aktif', 'Total pengurus', 'Pengurus ikut PKM', 'Database PKM (Ya/Tidak)', 'Nilai poin 1 (0-1)', 'Nilai poin 2 (0-1)']`.
- Produces: `parseDataHmd(baris, jenis: 'templat'|'form') -> {hmd: {[kode]: {nama, mahasiswa, pengurus, pengurusIkut, database: boolean|null, poin1, poin2, cek: string[]}}, peringatan}`. Untuk `form`, kolom dicari dengan awalan header (`Nama HMD`, `Total jumlah mahasiswa aktif`, `Total jumlah pengurus`, `Jumlah pengurus yang ikut`, `Apakah HMD memiliki database`). Angka = angka pertama di sel; `cek` berisi nama isian yang bukan angka murni. Nilai poin di luar 0–1 → `null`, dengan peringatan.
- Produces: `JENIS.dataHmdTemplat` (wajib: `HMD`, `Mahasiswa aktif`, `Nilai poin 1 (0-1)`) dan `JENIS.dataHmdForm` (wajib: `Nama HMD`, `Total jumlah mahasiswa aktif departemen`) di `deteksi.js`.

- [ ] **Step 1: Tulis tes.**
```js
sama(['Himatekk', 'Himpunan Mahasiswa Teknik Lingkungan (HMTL)', 'HIMASTA-ITS', 'HIMATEKKOM ITS', 'Himpunanan Mahasiswa Mesin', 'Hima Sthapati', 'Himpunan Mahasiswa Teknik Fisika', 'HIMADEV (Himpunan Mahasiswa Development Studies)'].map((n) => kodeHmd(n)),
  ['HIMATEKK', 'HMTL', 'HIMASTA', 'HIMATEKKOM', 'HMM', 'HIMASTHAPATI', 'HMTF', 'HIMADEV']);
sama(kodeHmd('Himpunan Fiktif'), null);
// form: "284 Orang" -> 284 dengan cek kosong? (tidak: bukan angka murni -> cek berisi 'mahasiswa'); "Estimasi: 643 Mahasiswa" -> 643, cek; database "Ya" -> true
// templat: poin 1.5 -> null + peringatan; HMD tak dikenal -> peringatan, baris dilewati
```
Tulis setiap baris komentar sebagai assersi konkret pada fixture SINTETIS (nama HMD asli, angka buatan).
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Commit** — `git commit -m "HMD: pencocokan nama, templat dan form Data HMD"`

### Task 3: PDF Hasil Penilaian Simbelmawa

**Files:** Create `js/core/penilaian.js`, `tests/fixtures/penilaian.js`, `tests/penilaian.test.js`.

**Interfaces:**
- Produces: `deteksiPenilaian(halaman) -> boolean`: bernilai true bila teks memuat `Hasil Penilaian` dan `PENILAIAN TAHAP 1`.
- Produces: `parsePenilaian(halaman) -> {tahun: number|null, proposal: {nim, bidang, judul, lolosTahap1: boolean|null, totalNilai: number|null, danaDisetujui: number|null}[], peringatan}`. Satu proposal = blok teks dari "Hasil Penilaian" sampai "Hasil Penilaian" berikutnya (lintas halaman). Field dibaca dari label: `Bidang kegiatan : … / PKMxx`, `Ketua Tim : NIM / NAMA` (yang disimpan hanya NIM), `Judul Proposal : …` (sampai "(1) PROPOSAL"), `Kelolosan Ya/Tidak`, `Total Nilai n`, dan `Disetujuai Belmawa (Rp.) : n`. Nama ketua dan dosen **tidak disimpan**.

- [ ] **Step 1: Buat fixture butir halaman SINTETIS** meniru urutan teks asli: 2 proposal (1 lolos dengan Total Nilai, 1 tidak lolos tanpa Total Nilai), satu blok terpotong lintas halaman, dan judul berbaris dua.
- [ ] **Step 2: Tulis tes.** Isinya:
  - `tahun` = 2024;
  - proposal 1 `{nim, bidang:'K', totalNilai: 815, lolosTahap1: true, danaDisetujui: 7510000}`;
  - proposal 2 `totalNilai: null`, `lolosTahap1: false`;
  - judul tersambung;
  - tidak ada nama di objek hasil (`Object.keys` persis);
  - PDF pengumuman tahap 3 → `deteksiPenilaian` false.
- [ ] **Step 3: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 4: Coba pada kedua PDF asli 2024** (lokal): pendanaan 400 proposal (307 bertotal), insentif 80 proposal; tahun 2024. Hasilnya dicatat di ledger.
- [ ] **Step 5: Commit** — `git commit -m "parser PDF Hasil Penilaian Simbelmawa"`

### Task 4: Perhitungan keenam kategori

**Files:** Create `js/core/penghargaan.js`, `tests/penghargaan.test.js`.

**Interfaces:**
- Consumes: hasil `turunan(s)` (tim Liga, hasil cocok didanai/insentif/simbelmawa), `departemenDariNrp`, `departemenDariProdi`, `cariDepartemen`, `kodeHmd`, `RUJUKAN`.
- Produces: `bahanPenghargaan(s, d) -> Bahan` yang mengumpulkan per tim (didanai, insentif, akun, Liga): HMD, skema, nilai Liga, anggota (NRP), dan nilai nasional; serta per HMD: data HMD. Dipisah supaya bisa dites dan direkonsiliasi tanpa UI.
- Produces: `juaraUmum(Bahan)`, `terbanyakPerSkema(Bahan)`, `mahasiswaTerbanyak(Bahan)`, `terkontributif(Bahan)`, `terprogresif(Bahan)`, `medali(Bahan)`. Masing-masing mengembalikan `{peringkat: {peringkat, hmd|tim, nilai, rincian}[], pengecualian: string[]}`. `rincian` memuat angka-angka langkah hitung untuk ditampilkan. Untuk per skema dan medali, hasilnya berupa objek per skema.
- Produces: `skorTerkontributif({proposal, mahasiswa, totalNilai, kuantitasTertinggi}) -> {kuantitas, kualitas, skor}`, diekspor untuk tes contoh panduan.

- [ ] **Step 1: Tulis tes**, masing-masing dengan `Bahan` buatan:
  - contoh panduan → `skor` dibulatkan 1 desimal = **73,6**;
  - Juara Umum seri dipecah nilai Liga;
  - per skema dengan seri → peringkat sama;
  - mahasiswa terbanyak menghitung departemen tiap anggota, dan satu HMD dua departemen dijumlahkan;
  - terprogresif: capaian 9 → dibatasi 1 dan diperingatkan; data HMD kosong → "data belum lengkap", HMD lain tetap dihitung;
  - kuantitas terkontributif dengan mahasiswa 0 → dikecualikan, bukan Infinity;
  - medali hanya dari tim didanai + insentif yang punya nilai nasional; tim tanpa nilai → pengecualian.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Commit** — `git commit -m "perhitungan enam kategori penghargaan Liga"`

### Task 5: State, unggah, dan halaman Penghargaan

**Files:** Create `js/ui/penghargaan.js`. Modify `js/state.js`, `js/ui/unggah.js`, `js/main.js`, `index.html`, `tests/ui.test.js`, `tests/state.test.js`.

**Interfaces:**
- State: `dataHmd: {berkas, jenis, hmd, peringatan} | null` dan `penilaian: {berkas, tahun, proposal, peringatan} | null`. `prosesWorkbook` mengenali templat/form Data HMD. `prosesPdf` mengenali Hasil Penilaian **sebelum** pengumuman.
- Halaman `#penghargaan` (menu "Penghargaan", sebelum Unggah Data):
  1. Daftar kelengkapan bahan (✓/✗ per sumber), dengan tautan ke Unggah Data.
  2. Tiap kategori: kartu juara 1–3 dan tabel peringkat lengkap (bisa diunduh ke Excel), dengan rincian langkah hitung per HMD di dalam `<details>`. Untuk Terkontributif: kuantitas, kuantitas ÷ tertinggi, kualitas, dan skor. Untuk Terprogresif: capaian dan nilai per poin.
  3. "Unduh templat Data HMD": Excel `TEMPLAT_KOLOM` berisi semua HMD di rujukan, sudah diisi dari Data HMD yang dimuat (bila ada).
  4. Catatan: rumus mengikuti panduan; perbedaan dengan cara hitung 2025 dirujuk ke dokumen aturan.

- [ ] **Step 1: Tulis tes UI.** Isinya: ajakan bila Data Tim belum ada; dengan fixture, enam bagian kategori muncul; kelengkapan menandai Data HMD ✗ sebelum diunggah; unduh templat memanggil `unduhExcel` dengan kolom `TEMPLAT_KOLOM` (disadap lewat `URL.createObjectURL` seperti tahap sebelumnya).
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Verifikasi di browser** (fixture, CSP, konsol).
- [ ] **Step 4: Commit** — `git commit -m "halaman Penghargaan dan templat Data HMD"`

### Task 6: Rekonsiliasi penghargaan 2025, dokumen, dan demo

**Files:** Modify `tests/rekonsiliasi.js`, `docs/aturan-2025.md`, spec §8.

- [ ] **Step 1: Bangun `Bahan` 2025** dari jalur yang sama dengan aplikasi:
  - Data Tim, Review BENAR, tempelan Simbelmawa (simulasi tahap 4), dan PDF pendanaan/insentif;
  - Data HMD dari sheet `HMD Terprogresif` (sebagai templat; poin 1–2 = kolom C, E);
  - nilai nasional dari `acuan.penghargaan.nilaiNasional2025`, karena PDF Hasil Penilaian 2025 tidak tersedia.

  Lalu cocokkan:
  - Juara Umum = Teknik Elektro;
  - Mahasiswa terbanyak = HIMKA, HIMATEKTRO, HMTF;
  - skema K = HMSI, HIMATEKK, HIMAIDE;
  - medali per skema = judul `Rekap All` (atau dijelaskan bila nilai Liga berbeda snapshot);
  - Terkontributif dan Terprogresif = `rumusPanduan`;
  - bahan Terkontributif per departemen (jumlah proposal ber-akun) dibandingkan dengan sheet `Juara Umum`.

  Ketidakcocokan yang berasal dari perbedaan sumber dicatat sebagai **info** berisi alasannya. Ketidakcocokan karena logika diperbaiki di task pemilik kodenya.
- [ ] **Step 2: Jalankan rekonsiliasi.** Harapan: `GAGAL: 0`.
- [ ] **Step 3: Dokumen.** Tambah bagian (i) di `docs/aturan-2025.md` (rumus, sumber bahan, dan perbedaan dengan cara hitung 2025 per kategori). Perbarui spec §8.
- [ ] **Step 4: Commit** — `git commit -m "rekonsiliasi penghargaan Liga 2025"`
- [ ] **Step 5: Demo ke pemilik.**
