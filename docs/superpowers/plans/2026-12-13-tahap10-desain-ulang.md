# Tahap 10: Desain Ulang UI/UX — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menerapkan tampilan baru dari prototipe `docs/desain/prototipe.html` ke seluruh dashboard: identitas KSN (logo, biru zirah–emas), navigasi samping per fase, ikon garis, pita "Perjalanan PKM" di Ringkasan, komponen yang konsisten, dan keadaan kosong dengan siluet lambang. Semua fungsi dan angka tetap sama.

**Architecture:** Hanya lapisan tampilan (`css/`, `index.html`, `js/ui/`). Logika `js/core/` tidak berubah. Ikon berupa sprite SVG buatan sendiri (`js/ui/ikon.js`), tanpa pustaka luar. Kelas CSS yang dipakai tes (`.kartu-baris`, `.kartu-nilai`, `#…`) dipertahankan, atau tesnya diperbarui di task yang sama.

**Spec:** `docs/superpowers/specs/2026-12-13-pengembangan-lanjutan-design.md` §5 (tahap 10). Prototipe yang disetujui: `docs/desain/prototipe.html`.

## Global Constraints

- **Token warna** (dari logo KSN):

  | Nama | Nilai | Dipakai untuk |
  |---|---|---|
  | zirah | `#0C2D5E` | header, judul |
  | kesatria | `#1F5FBF` | interaktif, grafik utama |
  | langit | `#EDF2F9` | latar |
  | garis | `#D6E0EE` | batas panel |
  | baja | `#56667D` | teks sekunder |
  | emas | `#C99A2E` | **hanya** pencapaian: PIMNAS, medali, juara, tahap puncak |
  | emas-muda | `#F6EBCF` | latar sorotan emas |
  | tinta | `#14233B` | teks utama |
  | hijau | `#1F7A55` | status baik |
  | merah | `#B4412E` | status buruk |

- **Huruf:** Plus Jakarta Sans (OFL, buatan Tokotype, Indonesia) dibundel lokal di `assets/font/`, karena CSP tidak mengizinkan font dari CDN. Cadangan: Segoe UI dan system-ui. Angka memakai `tabular-nums`. Skala ukuran: 28 / 20 / 15 / 13,5 / 12,5 px.
- **Bentuk:** radius panel 10 px, kontrol 7 px, perisai tahap 0. Batas 1 px `garis`, tanpa bayangan abu-abu. Rata kiri.
- **Larangan dari panduan desain:** label huruf kapital semua, panah di teks tombol/tautan ("→"), string meta bertitik tengah ("A · B · C"), dan animasi masuk di setiap bagian. Satu-satunya animasi otomatis adalah pengisian garis di pita Perjalanan PKM, dan hanya bila `prefers-reduced-motion` tidak aktif.
- **Navigasi per fase:**
  - Ringkasan
  - Liga PKM: Pendaftar Liga, Review dan ranking
  - Simbelmawa: Unggah dan laporan
  - Pendanaan dan PIMNAS: Pendanaan nasional (Awarding PIMNAS menyusul di tahap 9)
  - Penghargaan: Penghargaan Liga
  - Data: Unggah data, Tentang (Database dan Perbandingan menyusul di tahap 8)

  Pada lebar < 860 px, navigasi menjadi baris yang bisa digeser horizontal. Rute hash tetap sama (`#liga`, `#review`, dst.).
- **Aksesibilitas:** fokus keyboard terlihat (garis emas 3 px); kontras teks ≥ 4,5:1 (baja di atas putih/langit diperiksa); ikon dekoratif `aria-hidden`; gambar lambang memakai `alt`.
- **Logo:** `assets/lambang-ksn.png` (header, siluet keadaan kosong) dan `assets/favicon.png`, dibuat dari `Logo Organisasi KSN ITS.png` milik pemilik. Atribusi KSN di halaman Tentang.

## Review Focus

- **Layar 375 px (ponsel).** Harapannya: tidak ada guliran horizontal selain baris navigasi dan tabel lebar di dalam wadahnya; pita Perjalanan tetap terbaca. → tangkapan layar di Task 5.
- **Tahap yang datanya belum diunggah** di pita Perjalanan. Harapannya: perisai abu-abu, angka "—", keterangan "belum diunggah", garis berhenti di tahap terakhir yang ada. → tes di Task 3.
- **Cetak ringkasan PDF** setelah gaya baru diterapkan. Harapannya: tetap 1 halaman; header, navigasi, dan pita layar tidak ikut tercetak. → `jalankan_tes.py --cetak` di Task 5.
- **Navigasi keyboard.** Harapannya: Tab bergerak urut di navigasi samping, halaman aktif ditandai `aria-current`, dan fokus terlihat. → tes UI di Task 1.
- **Data contoh dan spanduk DATA CONTOH** tetap tampil benar di tata letak baru. → Task 5.

---

### Task 1: Kerangka — token, huruf, header, navigasi per fase

**Files:** Create `assets/font/` (Plus Jakarta Sans), `js/ui/ikon.js`. Modify `css/app.css` (token + kerangka), `index.html` (header berlambang, navigasi dikelompokkan, favicon), `js/main.js` (`aria-current` di tautan baru), `tests/ui.test.js`.

**Interfaces:**
- `ikon(nama, opsi?) -> SVGElement` memakai sprite yang disisipkan sekali (`pasangSprite()`). Nama ikon: ringkasan, liga, review, simbel, dana, pimnas, penghargaan, database, banding, unggah, tentang, orang, saring, nilai, cetak.

- [ ] **Step 1: Unduh font** Plus Jakarta Sans variable TTF dari repositori resmi Google Fonts (`github.com/google/fonts`, lisensi OFL, sekitar 200 KB) ke `assets/font/`, beserta file lisensinya. Daftarkan dengan `@font-face`.
- [ ] **Step 2: Tes.**
  - Navigasi memuat 6 kelompok fase dan semua rute lama.
  - Tautan aktif memiliki `aria-current` setelah pindah hash.
  - `ikon('pimnas')` menghasilkan `<svg aria-hidden="true">` dengan `<use>`.
  - Header memuat gambar lambang ber-`alt`.
- [ ] **Step 3:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 4:** Commit.

### Task 2: Komponen bersama

**Files:** Modify `js/ui/komponen.js` (`kartu` → ubin berikon dengan `ket` dan tren opsional; `bagian(judul, ikon, …anak)` → panel berjudul berikon; `ajakan` → keadaan kosong dengan siluet lambang; tombol tanpa panah), `css/app.css` (tabel: kepala lengket, angka rata kanan, garis tipis; pesan peringatan/galat), dan tema warna ECharts (`grafik()` memakai palet token).

- [ ] **Step 1: Tes.**
  - `kartu(label, nilai, ket, { ikon })` menghasilkan `.kartu-nilai` dan ikon.
  - `ajakan` memuat gambar siluet dan tautan tanpa "→".
  - Tidak ada teks "→" di seluruh `js/ui`.
- [ ] **Step 2:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3:** Commit.

### Task 3: Ringkasan — pita Perjalanan PKM

**Files:** Modify `js/ui/ringkasan.js`, `css/app.css`, tests.

**Interfaces:**
- `tahapPerjalanan(s) -> {nama, angka: number|null, ket, puncak?: boolean}[]` (di `turunan.js`). Lima tahap: pendaftar bersih; nilai ≥300 (ket: % dari yang dinilai); akun Simbelmawa (ket: % dari pendaftar); didanai + insentif (ket: rinciannya); PIMNAS (ket: peringkat nasional pendanaan, bila ada).

- [ ] **Step 1: Tes.**
  - Data contoh: angka 600 / 490 / 149 / 31 / 7.
  - Hanya Data Tim: tahap 2–5 berangka `null` dengan ket "belum diunggah", dan garis terisi hanya sampai tahap 1.
  - Perisai tahap PIMNAS berkelas `puncak`.
- [ ] **Step 2:** Jalankan tes. Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`. Lalu susun Ringkasan seperti prototipe: judul halaman + tombol cetak, pita, baris ubin, panel per bidang + hasil akhir. Grafik funnel lama tetap tersedia di bawah sebagai "Funnel lengkap".
- [ ] **Step 3:** Commit.

### Task 4: Terapkan ke semua halaman

**Files:** Modify `js/ui/liga.js`, `review.js`, `simbelmawa.js`, `pendanaan.js`, `penghargaan.js`, `unggah.js`, `tentang.js`, dan tes yang bergantung pada markup.

- [ ] **Step 1:** Setiap halaman mendapat judul halaman (`h1` + kalimat penjelas satu baris + tahun data), panel berjudul berikon dari `bagian()`, ubin dari `kartu()`, dan keadaan kosong dari `ajakan()`. Kartu juara di Penghargaan memakai latar emas-muda. Zona unggah memakai ikon dan siluet.
- [ ] **Step 2:** Jalankan tes. Harapan: `GAGAL: 0`. Perbarui selektor tes yang berubah di task ini, dan catat setiap perubahan selektor di ledger.
- [ ] **Step 3:** Commit.

### Task 5: Responsif, aksesibilitas, cetak, dan demo

- [ ] **Step 1:** Ambil tangkapan layar Edge headless pada 1366 px dan 375 px untuk semua halaman dengan `?contoh=1`. Periksa tidak ada guliran horizontal (`document.documentElement.scrollWidth <= innerWidth`) di 375 px; tes otomatis di `tests/cetak.html`-mirip `tests/tata-letak.html`.
- [ ] **Step 2:** Periksa kontras token dengan skrip kecil (rasio WCAG). Harapan: teks ≥ 4,5:1.
- [ ] **Step 3:** Jalankan tes unit, cetak, rekonsiliasi, cek host, dan cek privasi. Harapan: semua lulus.
- [ ] **Step 4:** Perbarui tangkapan layar README, lalu hapus `docs/desain/prototipe.html` (atau pindahkan ke `docs/desain/`). Commit. Tinjauan akhir independen, lalu demo.
