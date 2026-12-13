# Tahap 4: Tempelan Teks Simbelmawa — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pengurus menyalin tabel dari Simbelmawa (daftar usulan per bidang, atau halaman pelaporan) lalu menempelkannya ke dashboard. Dashboard kemudian menampilkan progres unggah per bidang terhadap tenggat, daftar tim yang tertinggal, progres laporan, dan mengisi tahap funnel "Akun Simbelmawa".

**Architecture:** Melanjutkan branch `mvp-dashboard-pkm`. `js/core/tempelan.js` mengubah isi clipboard (HTML atau teks biasa) menjadi baris tabel. `js/core/simbelmawa.js` menormalkan baris, menggabungkan beberapa tempelan, dan meringkas. UI: kotak tempel di halaman Unggah, dan halaman baru `#simbelmawa`. Tidak ada login, scraping, atau permintaan jaringan.

**Tech Stack:** sama dengan tahap sebelumnya. DOMParser bawaan browser dipakai untuk membaca HTML clipboard; tanpa pustaka baru.

**Spec:** `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md` (§2, §5, §7). Aturan: `docs/aturan-2025.md`.

## Global Constraints

- Semua Global Constraints tahap sebelumnya tetap berlaku: tanpa build, CSP `connect-src 'none'`, tanpa data asli di repo, teks UI bahasa Indonesia, dan baris `Co-Authored-By` di setiap commit.
- **Cara mengambil data:** pengurus menyeleksi baris tabel di Simbelmawa, menekan Ctrl+C, lalu menempel ke kotak tempel. Kotak tempel membaca `text/html` lebih dulu (sel bermultibaris tetap utuh), dan `text/plain` sebagai cadangan.
- **Jenis tempelan** dikenali dari header atau isinya:
  - `usulan`: kolom memuat `Isian identitas` dan `Status Submit`, atau baris berisi "Isian identitas…" / "Sudah Submit|Belum Submit";
  - `pelaporan`: memuat `Validasi Dosen Pendamping`, atau `Laporan Kemajuan|Laporan Akhir` dan `Skema`.
- **Sel Pengusul** = `NAMA - NIM` lalu baris prodi (usulan), atau `NAMA`⏎`NIM`⏎`prodi` (pelaporan). NIM = deretan angka ≥ 8 digit pertama di sel itu.
- **Status usulan**:
  - `isianLengkap` = teks diawali "Isian identitas sudah lengkap"; selain itu `kekurangan` = daftar butir "n. …";
  - `submit` = "Sudah Submit";
  - `validasiDosen` dan `validasiPimpinan` ∈ {`Disetujui`, `Belum Diproses`, teks lain apa adanya}.
- **Status pelaporan**: `validasiDosen` (kolom Validasi Dosen Pendamping). Kolom laporan disimpan apa adanya; status unggah laporan tidak ditebak dari ikon.
- **Penggabungan:** tempelan berikutnya ditambahkan ke tempelan sebelumnya, karena Simbelmawa menampilkan per bidang. Tim yang sama (kunci: NIM ketua; bila kosong, judul ternormalisasi + bidang) **diganti** dengan versi terbaru, bukan digandakan. Ada tombol "Kosongkan tempelan".
- **Funnel "Akun Simbelmawa"** = jumlah tim unik di tempelan `usulan`. Angka 2025 dari rekap tracking adalah **310**; catatan internal KSN 311 (satu tim tidak tercatat mendaftarkan judul).
- **Tenggat:** isian tanggal dan jam (awal kosong). Sisa waktu = tenggat − waktu sekarang (zona waktu browser), ditampilkan dalam hari dan jam. Bila tenggat lewat, tampil "Tenggat terlewat".
- **Departemen tim** di halaman Simbelmawa = dari NIM ketua lewat kode NRP (aturan (g)). Pencocokan ke tim Liga memakai `cocokkanKeTim` (NIM ketua, NIM anggota, judul + bidang, judul, ketua + bidang).
- **Angka 2025 yang wajib direproduksi** (dari olahan manual, Task 1):
  - Rekap tracking final: per bidang PI 24, K 29, PM 23, KC 41, AI 30, GFT 40, KI 20, RE 60, RSH 24, VGK 19 = **310**, semua sudah lengkap, submit, dan disetujui dosen serta pimpinan.
  - Snapshot tengah proses `Sheet21` (berkas Lampiran Berita Acara): 40 tim, Belum Submit 39 / Sudah Submit 1, Belum Diproses 40 (dosen dan pimpinan), isian lengkap 15.
  - Validasi laporan akhir (`Monitoring Upload Simbel.xlsx`, sheet `Validasi`): 177 tim, Disetujui 145, Belum Diproses 32.

## Review Focus

- **Tempelan teks biasa tanpa HTML** (sel Pengusul terpecah ke baris baru). Harapannya: cadangan heuristik tetap menyusun satu baris per tim. Baris baru dimulai pada baris yang diawali nomor ("1." atau "1" lalu tab), dan baris lanjutan digabung ke tim sebelumnya. → tes di Task 2.
- **Tempelan yang ikut menyalin header, judul halaman, tombol "Aksi", atau baris kosong.** Harapannya: hanya baris tim yang masuk, tanpa tim palsu. → tes di Task 2.
- **Tempelan bidang yang sama dua kali, atau tempelan berstatus lebih baru.** Harapannya: tim diganti, jumlah tetap. → tes di Task 3.
- **Teks yang bukan tabel Simbelmawa** (misalnya isi email atau Excel lain). Harapannya: ditolak dengan pesan, dan tempelan sebelumnya tidak berubah. → tes di Task 4.
- **Tenggat kosong, tidak valid, atau sudah lewat.** Harapannya: kartu sisa waktu menampilkan "—" atau "Tenggat terlewat", tanpa angka negatif. → tes di Task 3 dan Task 5.

---

## Struktur File

```
js/core/tempelan.js         bacaTempelan({html, teks}) -> {kolom: string[]|null, baris: string[][]}
js/core/simbelmawa.js       kenaliTempelan(), normalkanBaris(), gabungTempelan(), ringkasUsulan(), ringkasPelaporan(), sisaWaktu()
js/state.js                 + simbelmawa: {usulan: Baris[], pelaporan: Baris[]} | null, tenggat: string|null
js/core/agregasi.js         hitungFunnel: tahap 'akun' dari tempelan usulan
js/ui/unggah.js             kotak tempel + tombol Kosongkan tempelan
js/ui/simbelmawa.js         halaman #simbelmawa
js/ui/turunan.js            hasil.simbelmawa (pencocokan ke tim Liga)
tests/fixtures/tempelan.js  HTML & teks tempelan SINTETIS
tests/tempelan.test.js, tests/simbelmawa.test.js (+ ui, state)
tools/turunkan_aturan.py    acuan tahap 4
tests/rekonsiliasi.js       + tempelan simulasi dari sheet manual
docs/aturan-2025.md         (h) Simbelmawa
```

---

### Task 1: Acuan tahap 4 dari olahan manual

**Files:** Modify `tools/turunkan_aturan.py`.

**Interfaces:**
- Produces: `local/acuan.json` → `simbel`, berisi:
  - `rekapFinal {kode: {usulan, isian, unggah, validasiDosen, validasiPimpinan}}` dari `Tracking Tim Upload Simbelmawa.xlsx` sheet `Rekap`;
  - `perSheet {kode: n}` (jumlah baris tim di sheet PKM-xx), `totalFinal = 310`;
  - `snapshot21 {tim, submit: {Sudah, Belum}, dosen: {...}, pimpinan: {...}, isianLengkap}` dari sheet `Sheet21`;
  - `laporanAkhir {tim, Disetujui, Belum Diproses}` dari sheet `Validasi`.
  Ditambah daftar sheet sumber (nama sheet dan rentang kolom) agar rekonsiliasi bisa mensimulasikan tempelan HTML.

- [ ] **Step 1: Tambahkan pembacaan dan hitungan.**
- [ ] **Step 2: Jalankan skrip.** Harapan: tercetak `simbel final=310` dan per bidang sesuai Global Constraints, `snapshot21 tim=40 submit=1 lengkap=15`, `laporanAkhir 177 (145/32)`. Bila berbeda, **berhenti dan laporkan**.
- [ ] **Step 3: Commit** — `git commit -m "acuan tahap 4 dari olahan manual Simbelmawa"`

### Task 2: Membaca isi clipboard menjadi tabel

**Files:** Create `js/core/tempelan.js`, `tests/fixtures/tempelan.js`, `tests/tempelan.test.js`.

**Interfaces:**
- Produces: `bacaTempelan({html, teks}) -> {kolom: string[]|null, baris: string[][]}`.
  - **Jalur HTML:** `DOMParser` → `<table>` pertama yang memuat ≥ 1 `<td>`. Baris `<tr>` yang hanya berisi `<th>` menjadi `kolom`. Isi sel = teks dengan `<br>` dan blok dijadikan `\n`, lalu tiap baris di-trim. Baris tanpa teks dibuang. HTML tidak pernah disisipkan ke DOM halaman; DOMParser tidak menjalankan skrip.
  - **Jalur teks:** baris dipisah `\n`, sel dipisah `\t`. Baris pertama yang memuat ≥ 3 label kolom yang dikenal (No., Pengusul, Judul, Isian identitas, Bidang, Status Submit, Validasi dosen, Validasi pimpinan, Skema, Laporan Kemajuan, Laporan Akhir, Validasi Dosen Pendamping) menjadi `kolom`. Baris tim dimulai pada baris yang sel pertamanya `^\d+\.?$`. Baris lain sebelum tim berikutnya digabung ke tim terakhir: sel pertamanya disambung ke sel terakhir yang tidak kosong dengan `\n`, sisa selnya mengisi kolom berikutnya.

- [ ] **Step 1: Buat fixture SINTETIS:** (a) HTML tabel usulan dengan `<thead>`, 3 tim, sel Pengusul memakai `<br>`, dan kolom Aksi berisi `<button>`; (b) teks biasa dari tabel yang sama, sel Pengusul terpecah dua baris; (c) HTML pelaporan dengan Pengusul tiga baris; (d) teks bukan tabel.
- [ ] **Step 2: Tulis tes.**
```js
const h = bacaTempelan({ html: fx.htmlUsulan });
sama(h.kolom.slice(0, 3), ['No.', 'Pengusul', 'Judul']);
sama(h.baris.length, 3);
sama(h.baris[0][1], 'ANDI CONTOH - 5001219001\nS1 Fisika');
const t = bacaTempelan({ teks: fx.teksUsulan });
sama(t.baris.length, 3);
sama(t.baris[0][1], 'ANDI CONTOH - 5001219001\nS1 Fisika');
sama(t.baris.map((b) => b[0]), ['1.', '2.', '3.']);
sama(bacaTempelan({ teks: 'Halo, ini email biasa.\nTerima kasih.' }).baris, []);
```
- [ ] **Step 3: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 4: Commit** — `git commit -m "membaca tempelan clipboard (HTML dan teks) menjadi tabel"`

### Task 3: Normalisasi, penggabungan, dan ringkasan Simbelmawa

**Files:** Create `js/core/simbelmawa.js`, `tests/simbelmawa.test.js`.

**Interfaces:**
- Produces: `kenaliTempelan(tabel) -> 'usulan'|'pelaporan'|null` sesuai Global Constraints. Bila `kolom` null, jenis dikenali dari isi.
- Produces: `normalkanBaris(jenis, tabel) -> {baris: UsulanSimbel[] | LaporanSimbel[], peringatan}`. Kolom dipetakan dari `kolom`. Tanpa header, dipakai urutan bawaan: usulan = No, Pengusul, Judul, Isian, (kosong), Bidang, Submit, ValDosen, ValPimpinan; pelaporan = No, Pengusul, Judul, Skema, Laporan, ValDosen.
  - `UsulanSimbel = {ketua, nim, prodi, judul, bidang, isianLengkap, kekurangan: string[], submit, validasiDosen, validasiPimpinan}`.
  - `LaporanSimbel = {ketua, nim, prodi, judul, bidang, laporan: string, validasiDosen}`.
- Produces: `gabungTempelan(lama, baru) -> baris[]` dengan kunci `nim || normJudul(judul)+'|'+bidang`. Versi baru menggantikan versi lama; urutan lama dipertahankan dan baris baru ditambahkan di akhir.
- Produces: `ringkasUsulan(baris) -> {total, perBidang: {[kode]: {total, isian, submit, validasiDosen, validasiPimpinan}}, tertinggal: UsulanSimbel[]}`. `tertinggal` = belum disetujui pimpinan, diurutkan menurut tahap terjauh yang tercapai (paling awal dulu).
- Produces: `ringkasPelaporan(baris) -> {total, disetujui, belum, perBidang}`.
- Produces: `sisaWaktu(tenggatIso, sekarang = new Date()) -> {lewat: boolean, hari: number, jam: number} | null`. `null` bila tenggat kosong atau tidak valid.

- [ ] **Step 1: Tulis tes.** Isinya:
  - pengusul usulan → `{ketua: 'ANDI CONTOH', nim: '5001219001', prodi: 'S1 Fisika'}`, dan pengusul pelaporan tiga baris;
  - kekurangan `'1. Harap melengkapi luaran, 2. Harap melengkapi biaya proposal'` → 2 butir;
  - bidang `'PKM Riset Eksakta'` → `RE`;
  - gabung dua kali tempelan yang sama → jumlah tetap, dan status versi baru dipakai;
  - ringkasan per bidang pada fixture;
  - `sisaWaktu('2025-02-28T23:59', new Date('2025-02-27T20:59'))` → `{lewat: false, hari: 1, jam: 3}`;
  - tenggat lewat → `lewat: true`;
  - tenggat `'abc'` → `null`.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Commit** — `git commit -m "normalisasi, penggabungan, dan ringkasan tempelan Simbelmawa"`

### Task 4: State, kotak tempel, dan funnel tahap akun

**Files:** Modify `js/state.js`, `js/ui/unggah.js`, `js/core/agregasi.js`, `js/ui/turunan.js`, `tests/state.test.js`, `tests/agregasi.test.js`.

**Interfaces:**
- Produces:
  - state `simbelmawa: {usulan: [], pelaporan: []} | null` dan `tenggat: string | null`;
  - `setelTenggat(iso)`;
  - `prosesTempelan({html, teks}) -> {jenis, jumlah, peringatan}` di `unggah.js`, yang menggabungkan ke state. Tempelan yang tidak dikenali ditolak dengan pesan `Teks yang ditempel bukan tabel Simbelmawa (daftar usulan atau pelaporan).`, dan state tidak berubah;
  - `kosongkanTempelan()`.
- Produces: `hitungFunnel({…, akun})` dengan `akun = jumlah tim unik usulan` atau `null`. `turunan(s).hasil.simbelmawa` = `cocokkanKeTim(usulan, bersih, {nrpKetua, nrpAnggota})`.
- UI Unggah: bagian "Tempel dari Simbelmawa" berisi:
  - area `contenteditable` / `textarea` yang menangkap event `paste` (memakai `clipboardData.getData('text/html')` dan `'text/plain'`, lalu `preventDefault`, sehingga isi tidak pernah dirender);
  - petunjuk singkat cara menyalin;
  - ringkasan "n tim usulan, m tim pelaporan";
  - tombol "Kosongkan tempelan".

- [ ] **Step 1: Tulis tes.** Isinya: `prosesTempelan` dengan fixture HTML lalu teks bidang lain → total gabungan; tempelan ulang tidak menggandakan; teks bukan tabel → ditolak dan state tetap; funnel tahap `akun` = jumlah tim usulan; kosongkan tempelan → `null`.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Verifikasi di browser.** Kirim `ClipboardEvent('paste')` sintetis berisi `DataTransfer` HTML ke area tempel, lalu pastikan ringkasan bertambah dan konsol bersih.
- [ ] **Step 4: Commit** — `git commit -m "kotak tempel Simbelmawa dan tahap funnel akun"`

### Task 5: Halaman Simbelmawa

**Files:** Create `js/ui/simbelmawa.js`. Modify `js/main.js`, `index.html`, `js/ui/ringkasan.js`, `tests/ui.test.js`.

**Interfaces:**
- Halaman `#simbelmawa` (menu "Simbelmawa", di antara Review dan Pendanaan & PIMNAS). Bila belum ada tempelan, tampil ajakan dengan petunjuk menyalin. Isinya:
  1. Isian **tenggat** (`datetime-local`) dan kartu: Terdaftar, Isian lengkap, Submit, Disetujui dosen, Disetujui pimpinan, serta Sisa waktu ("n hari m jam", "Tenggat terlewat", atau "—").
  2. Grafik batang per bidang (5 tahap) dan tabel per bidang.
  3. **Tim tertinggal**: Bidang, Judul, Ketua, Departemen (dari NIM), Tahap terakhir, Kekurangan. Bisa diunduh ke Excel.
  4. **Pelaporan**, bila ada tempelan pelaporan: kartu Disetujui/Belum, tabel per bidang, dan daftar yang belum disetujui.
- Kartu "Akun Simbelmawa" di Ringkasan menjadi terisi, dengan catatan "dari tempelan Simbelmawa".

- [ ] **Step 1: Tulis tes UI.** Isinya: ajakan tanpa tempelan; dengan fixture, 6 kartu dan tabel tertinggal berisi tim yang belum disetujui; tenggat lewat → kartu "Tenggat terlewat"; tenggat kosong → "—"; Ringkasan kartu akun berisi jumlah tim usulan.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Verifikasi di browser** (fixture, CSP, konsol, unduh Excel tim tertinggal).
- [ ] **Step 4: Commit** — `git commit -m "halaman Simbelmawa"`

### Task 6: Rekonsiliasi, dokumen, dan demo

**Files:** Modify `tests/rekonsiliasi.js`, `docs/aturan-2025.md`, spec §5 dan §7.

- [ ] **Step 1: Simulasikan tempelan.** Untuk tiap sheet PKM-xx di `Tracking Tim Upload Simbelmawa.xlsx`, serta `Sheet21` dan `Validasi`, bangun `<table>` HTML dari sel-selnya (kolom sesuai urutan Simbelmawa), lalu proses lewat `prosesTempelan`. Cocokkan dengan `acuan.simbel`: total 310 dan per bidang, seluruh tahap final, statistik snapshot `Sheet21`, dan laporan akhir 145/32. Bila ada yang tidak cocok, perbaiki di task pemilik kodenya dengan tes sintetis baru.
- [ ] **Step 2: Jalankan rekonsiliasi.** Harapan: `GAGAL: 0`.
- [ ] **Step 3: Perbarui dokumen.** Tambah bagian (h) di `docs/aturan-2025.md` (cara menyalin, jenis tempelan, penggabungan, tahap akun = 310, catatan 311). Perbarui spec.
- [ ] **Step 4: Commit** — `git commit -m "rekonsiliasi tempelan Simbelmawa 2025"`
- [ ] **Step 5: Demo ke pemilik.**
