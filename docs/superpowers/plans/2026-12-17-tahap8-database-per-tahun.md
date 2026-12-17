# Tahap 8 — Database per Tahun: Rencana Kerja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dashboard bisa menyimpan data satu tahun sebagai arsip Excel bertabel, menggabungkan banyak tahun menjadi satu database (di memori, opsional disimpan di laptop), menampilkan halaman **Database** berfilter dan **Perbandingan** antar-tahun, serta mengimpor riwayat pendanaan dan PIMNAS 2022–2024 dari database manual KSN. Pengurus juga bisa memakai Google Sheets KSN sebagai database bersama lewat Apps Script.

**Architecture:** Model tabel relasional ("siap SQL") di JS: satu tabel per entitas, berkunci `tahun` + ID. Arsip = workbook Excel dengan sheet `meta` dan sheet `<tahun>_<tabel>`; database gabungan = sheet `<tabel>` berkolom `tahun`. Fungsi inti murni (bangun, baca, tulis, gabung, saring, rekap) diuji; IndexedDB hanya dipakai bila pengguna menyalakan "simpan di laptop ini". Tidak ada pengiriman data: Google Sheets dipakai lewat unggah/unduh manual dan Apps Script di spreadsheet KSN.

**Tech Stack:** Vanilla ES modules, SheetJS (sudah ada), ECharts (sudah ada), IndexedDB bawaan browser, Google Apps Script (V8). Python untuk acuan lokal.

**Spec:** `docs/superpowers/specs/2026-12-13-pengembangan-lanjutan-design.md` §3 (keputusan 1 dan 5), §4 (pendekatan data), §5 (tahap 8).

## Global Constraints

- Semua pengolahan di browser; CSP tidak dilonggarkan (`connect-src 'none'`). IndexedDB diizinkan karena tidak keluar dari laptop.
- Penyimpanan di laptop **mati secara bawaan**; tombol "Hapus semua data tersimpan" selalu ada di halaman Database.
- Tidak ada data asli di repo. Data contoh multi-tahun seluruhnya sintetis (NRP urut 9000–9999).
- Arsip berisi data pribadi (nama, NRP anggota) dan hanya untuk internal KSN; dashboard menuliskannya di layar saat menyimpan.
- Skema arsip berversi: `meta` memuat `skema = dashboard-pkm-its`, `versi = 1`.
- Departemen tim = departemen ketua (anggota pertama), dari kode NRP dulu, teks sebagai cadangan (aturan §c2).
- Bidang AI dan GFT pada daftar didanai dihitung sebagai **skema insentif** (sejak 2023).
- Teks antarmuka bahasa Indonesia, kalimat biasa, tanpa panah di tombol/tautan.

## Review Focus

- **Mengimpor tahun yang sudah ada di database.** Harapannya: data tahun itu diganti seluruhnya (tidak dobel), dan pengguna diberi tahu "data 2024 diganti". → tes `gabungArsip` di Task 2.
- **Database manual KSN dengan nama bidang tidak seragam** (`PKM-RE`, `PKM RE`, `RE1`, `KC2`, `PKM-KC1`). Harapannya: semua dinormalkan ke bidang baku; kelas PIMNAS (angka) disimpan terpisah. → tes di Task 3.
- **Arsip dari versi skema lain atau workbook bukan arsip** yang kebetulan punya sheet `tim`. Harapannya: ditolak dengan pesan jelas, data yang sudah dimuat tidak berubah. → tes di Task 2.
- **Browser menolak IndexedDB** (mode privat, kuota). Harapannya: dashboard tetap jalan di memori dan memberi pesan, tanpa galat merah. → tes di Task 5 (IndexedDB palsu yang melempar galat).
- **Tahun tanpa data Liga (2022–2024 hanya pendanaan/PIMNAS).** Harapannya: di Perbandingan, kolom Liga tampil "—", bukan 0, dan grafik tidak menggambar 0. → tes di Task 4.

---

### Task 1: Acuan riwayat dari database manual KSN

**Files:**
- Modify: `tools/turunkan_aturan.py` (fungsi `acuan_riwayat`)
- Modify: `local/config.json` (lokal, gitignore): `berkas_asli.riwayatKsn` → `Database Pendanaan & PIMNAS 3 Tahun Terakhir.xlsx`

**Interfaces:**
- Produces: `local/acuan.json` → `riwayat: { "<tahun>": { didanai, insentif, pimnas, perBidang: {didanai:{…}, pimnas:{…}}, perDepartemen: {didanai:{…}} } }` untuk 2022–2024.

- [ ] **Step 1:** Tulis `acuan_riwayat()` yang membaca sheet `Pendanaan YYYY` dan `PIMNAS YYYY`: tim = baris yang kolom Judul-nya terisi; ketua = baris tim itu; bidang dinormalkan dengan aturan Task 3 (ditulis ulang di Python, independen); AI/GFT di sheet Pendanaan → insentif.
- [ ] **Step 2:** Jalankan `python -I tools/turunkan_aturan.py`. Expected: baris `riwayat 2022: didanai 59 insentif 0 pimnas 30`, `2023: didanai 172 insentif 33 pimnas 35`, `2024: didanai 147 insentif 0 pimnas 44`. Bila beda, cek ulang aturan dan catat Ruling.
- [ ] **Step 3:** Commit `tools/turunkan_aturan.py`.

### Task 2: Skema arsip — bangun, tulis, baca, gabung

**Files:**
- Create: `js/core/arsip.js`
- Test: `tests/arsip.test.js`, fixture `tests/fixtures/arsip.js`

**Interfaces:**
- Consumes: `gabungTim`, `hasilAkhir` (`js/core/agregasi.js`), `turunan(s)` / `timReview(s)` / `akunSimbelmawa(s)` / `tahunDataset(s)` (`js/ui/turunan.js`), `departemenDariNrp`, `namaFakultas` (`js/core/rujukan.js`).
- Produces:
  - `TABEL = { tim: [...kolom], anggota: [...], pt: [...] }` dengan kolom:
    - `tim`: `tahun, id, judul, bidang, departemen, fakultas, hmd, sumber, liga, nilai, minimal300, calonAkun, akun, didanai, insentif, pimnas, dana`. (`liga..pimnas` bernilai `true/false/null`; `null` = tahap itu tidak ada datanya tahun itu.)
    - `anggota`: `tahun, id, urutan, nama, nrp, departemen` (urutan 1 = ketua).
    - `pt`: `tahun, jenis ('pendanaan'|'insentif'|'pimnas'), kodePT, pt, total, perBidang (JSON teks)`.
  - `bangunArsip(s: State) → Arsip` — `Arsip = { tahun: number, tim: Baris[], anggota: Baris[], pt: Baris[] }`. Tim didanai/insentif/PIMNAS yang tidak cocok dengan tim Liga tetap masuk dengan `id = 'P-<kode PDF atau urutan>'` dan `sumber = 'pengumuman'`.
  - `keSheet(arsip) → { meta: Baris[], '<tahun>_tim': Baris[], … }` dan `dbKeSheet(db) → { meta, tim, anggota, pt }` (semua tahun, kolom `tahun`).
  - `dariSheet(sheets) → { ok: true, db: Map<number, Arsip> } | { ok: false, pesan: string }` — menerima kedua bentuk; menolak bila `meta.skema` bukan `dashboard-pkm-its` atau `versi` > 1.
  - `gabungArsip(db: Map, arsip: Arsip) → { db: Map, diganti: boolean }` — tahun yang sama diganti seluruhnya.

- [ ] **Step 1: Tes gagal dulu** di `tests/arsip.test.js`:
  - `bangunArsip` dari fixture Data Tim + Review + 3 PDF: jumlah `tim` = jumlah tim bersih + tim pengumuman tak cocok; `tim.filter(t => t.didanai).length === hasilAkhir(s)` didanai; kolom `liga` true untuk semua tim Liga; `anggota` urutan 1 untuk setiap tim.
  - Tanpa PDF: `didanai/insentif/pimnas === null` di semua baris (bukan `false`).
  - Bolak-balik: `dariSheet(keSheet(a)).db.get(a.tahun)` deep-equal `a`; begitu juga `dariSheet(dbKeSheet(db))`.
  - `dariSheet({ tim: [...] })` tanpa `meta` → `{ ok:false }` dengan pesan memuat "bukan arsip dashboard"; `versi: 2` → pesan memuat "versi".
  - `gabungArsip` tahun sama dua kali → `db.size` tetap, `diganti === true`, isi = arsip kedua.
- [ ] **Step 2:** `python tools/jalankan_tes.py` → Expected: tes arsip GAGAL (modul belum ada).
- [ ] **Step 3:** Implementasi di `js/core/arsip.js`. Kolom `perBidang` disimpan sebagai JSON teks supaya satu sel per nilai di Excel/Sheets.
- [ ] **Step 4:** `python tools/jalankan_tes.py` → Expected: `GAGAL: 0`.
- [ ] **Step 5:** Commit.

### Task 3: Impor riwayat dari database manual KSN

**Files:**
- Create: `js/core/riwayat.js`
- Modify: `js/core/deteksi.js` (jenis `riwayatKsn`, `arsip`)
- Test: `tests/riwayat.test.js`, fixture sintetis `tests/fixtures/riwayatKsn.js`

**Interfaces:**
- Consumes: `normBidang` (`js/core/bidang.js`), `departemenDariNrp`, `cariDepartemen`, `namaFakultas`, `TABEL` (Task 2).
- Produces: `parseRiwayatKsn(sheets) → { db: Map<number, Arsip>, peringatan: string[] }`; `bidangKelas(teks) → { bidang: string|null, kelas: string|null }`.
  - Sheet dikenali dengan nama `/^(Pendanaan|PIMNAS)\s+(\d{4})$/`.
  - Kolom dicari dari judul (variasi nyata: `Bidang PKM`, `Bidang PKM 2`, `Bidang`, `Kelas PIMNAS`, `Nama`, `Nama `, `Mahasiswa`, `Nama Mahasiswa`, `NRP`, `NIM`, `Departemen`, `Judul`, `Judul PKM`, `Kode Tim`).
  - Blok tim dimulai pada baris ber-Judul; baris berikutnya tanpa judul = anggota.
  - Tim pendanaan dan PIMNAS tahun yang sama digabung bila judulnya sama (huruf kecil, spasi dirapikan); kalau tidak, menjadi tim sendiri.
  - Arsip riwayat: `liga/nilai/minimal300/calonAkun/akun = null`.

- [ ] **Step 1: Tes gagal dulu:**
  - `bidangKelas('RE2')` → `{bidang:'PKM-RE', kelas:'2'}`; `'PKM-KC1'` → `{'PKM-KC','1'}`; `'PKM K 3'` → `{'PKM-K','3'}`; `'PKM-K (4)'` → `{'PKM-K','4'}`; `'PKM GFT'` → `{'PKM-GFT', null}`; `'xyz'` → `{null,null}`.
  - Fixture (2 tahun, 6 tim, satu tim didanai sekaligus PIMNAS, satu tim AI): `db.get(2023).tim` → didanai 2, insentif 1, pimnas 2; tim ganda tergabung; ketua = anggota urutan 1; departemen dari NRP sintetis.
  - Sheet `Pendanaan 2023` tanpa kolom Judul → peringatan "kolom Judul tidak ditemukan", tahun itu dilewati.
  - `deteksiWorkbook` mengenali workbook riwayat (`riwayatKsn`) dan arsip (`arsip`, lewat sheet `meta`), dan tidak salah mengenali workbook lama (Data Tim, Review, Perangkingan tetap terdeteksi seperti sebelumnya).
- [ ] **Step 2:** Jalankan → GAGAL.
- [ ] **Step 3:** Implementasi.
- [ ] **Step 4:** Jalankan → `GAGAL: 0`.
- [ ] **Step 5:** Commit.

### Task 4: Kueri database — saring dan rekap antar-tahun

**Files:**
- Create: `js/core/basisData.js`
- Test: `tests/basisData.test.js`

**Interfaces:**
- Consumes: `Arsip`, `Map<number, Arsip>` (Task 2).
- Produces:
  - `TAHAP = ['liga','minimal300','akun','didanai','insentif','pimnas']`
  - `saringTim(db, { tahun?: number[], bidang?: string[], fakultas?: string[], departemen?: string[], tahap?: string, cari?: string }) → Baris[]` — `tahap` = tim yang mencapai tahap itu (`=== true`); `cari` mencocokkan judul, ID, atau nama anggota (huruf kecil). Urut: tahun turun, bidang, judul.
  - `rekapTahunan(db) → { tahun, pendaftar, minimal300, akun, didanai, insentif, pimnas }[]` urut tahun naik; nilai `null` bila semua baris tahun itu `null` untuk tahap tersebut.
  - `rekapPer(db, kunci: 'bidang'|'fakultas'|'departemen', tahap) → { kategori: string[], tahun: number[], nilai: (number|null)[][] }`.

- [ ] **Step 1: Tes gagal dulu:** db sintetis 3 tahun (2023 hanya pendanaan, 2024–2025 lengkap):
  - `rekapTahunan` 2023 → `pendaftar === null`, `didanai === 2`; 2025 → angka lengkap.
  - `saringTim(db, {tahap:'pimnas', fakultas:['FTIRS']})` → hanya tim PIMNAS FTIRS; `{cari:'irigasi'}` cocok judul tanpa peka huruf besar.
  - `rekapPer(db,'bidang','didanai')` → baris PKM-RE berisi angka per tahun; kategori tanpa tim di semua tahun tidak muncul.
- [ ] **Step 2–4:** GAGAL → implementasi → `GAGAL: 0`.
- [ ] **Step 5:** Commit.

### Task 5: State, simpan di laptop, dan unggah arsip/riwayat

**Files:**
- Modify: `js/state.js` (kunci `basisData: Map|null`; `setelBasisData(db)`), `js/ui/unggah.js`, `js/main.js`
- Create: `js/io/simpanLokal.js`
- Test: `tests/simpanLokal.test.js`, tambahan di `tests/ui.test.js`

**Interfaces:**
- Produces:
  - `simpanLokal.js`: `aktif(): boolean` (dari `localStorage['pkm-simpan']==='ya'`), `setelAktif(ya)`, `simpan(db, idb = indexedDB) → Promise<{ok, pesan?}>`, `muat(idb) → Promise<Map|null>`, `hapusSemua(idb) → Promise<void>`. Database IndexedDB `dashboard-pkm-its`, store `arsip`, kunci = tahun.
  - Unggah: workbook `arsip` → `gabungArsip` ke `basisData` + pesan "Arsip 2025 dimuat (menggantikan data 2025 sebelumnya)" bila diganti; workbook `riwayatKsn` → semua tahunnya digabung.
  - Tombol di Unggah Data: **"Simpan arsip tahun ini (Excel)"** (`keSheet(bangunArsip(s))`, nama berkas `Arsip PKM <tahun>.xlsx`, peringatan data pribadi) dan **"Masukkan tahun ini ke database"**.
  - `main.js`: bila `aktif()`, muat database saat halaman dibuka.

- [ ] **Step 1: Tes gagal dulu:**
  - IndexedDB palsu sederhana di tes (objek dengan `open` yang memanggil `onupgradeneeded/onsuccess`): `simpan` lalu `muat` → Map sama; `hapusSemua` → `muat` mengembalikan `null`.
  - IndexedDB palsu yang `open` memicu `onerror` → `simpan` resolve `{ok:false, pesan}` memuat "tidak bisa menyimpan", tanpa melempar.
  - `prosesWorkbook` arsip → `ambil().basisData.get(2025)` ada; arsip kedua tahun sama → pesan "menggantikan".
  - `prosesWorkbook` workbook bukan arsip yang punya sheet `meta` asing → ditolak, `basisData` tidak berubah.
  - `keluarDariContoh()` juga membuang `basisData` contoh.
- [ ] **Step 2–4:** GAGAL → implementasi → `GAGAL: 0`.
- [ ] **Step 5:** Commit.

### Task 6: Halaman Database dan Perbandingan

**Files:**
- Create: `js/ui/database.js`, `js/ui/perbandingan.js`
- Modify: `index.html` (menu kelompok "Data": Database, Perbandingan, sebelum Unggah data), `js/main.js` (rute), `js/ui/ikon.js` (pakai ikon `database`, `banding` yang sudah ada), `css/app.css`
- Test: `tests/ui.test.js`, `tests/tata-letak.html` (tambah 2 rute)

**Interfaces:**
- Consumes: `saringTim`, `rekapTahunan`, `rekapPer`, `TAHAP` (Task 4); `simpanLokal` (Task 5); komponen `judulHalaman`, `bagian`, `kartu`, `tabel`, `grafik`, `ajakan`.
- Produces: rute `database`, `perbandingan`.
  - **Database:** isian filter (tahun, bidang, fakultas, departemen — `<select multiple>` sederhana atau kotak centang; tahap — pilihan tunggal; cari — teks); kartu jumlah hasil; tabel tim (tahun, ID, judul, bidang, departemen, ketua, tahap tertinggi) dengan Unduh Excel **dari hasil saringan**; panel "Simpan di laptop ini" (sakelar + keterangan + "Hapus semua data tersimpan" dengan konfirmasi); daftar tahun dalam database dan sumbernya.
  - **Perbandingan:** tabel `rekapTahunan` (sel `null` → "—"); grafik garis per tahap antar-tahun (seri `null` tidak digambar, `connectNulls:false`); pemilih tahap + kunci (bidang/fakultas/departemen) → grafik batang berkelompok per tahun dan tabel; emas hanya untuk seri PIMNAS.
  - Keadaan kosong: siluet + ajakan ke Unggah Data ("Unggah arsip tahunan atau database manual KSN").

- [ ] **Step 1: Tes gagal dulu:** navigasi memuat 10 rute (tes kerangka diperbarui: 6 fase tetap); halaman Database dengan db sintetis + filter tahap `pimnas` → baris tabel = jumlah dari `saringTim`; Perbandingan → tabel memuat "—" untuk Liga 2023; kedua halaman lolos tes judul halaman; tata letak 20/20.
- [ ] **Step 2–4:** GAGAL → implementasi → `GAGAL: 0`, tata letak `GAGAL: 0`.
- [ ] **Step 5:** Commit.

### Task 7: Apps Script, data contoh multi-tahun, rekonsiliasi, dokumen

**Files:**
- Create: `apps-script/ArsipDashboard.gs`, `docs/google-sheets.md`
- Modify: `tools/buat_data_sintetis.py` (arsip contoh 2023–2025 + database manual contoh), `demo/` (berkas baru), `js/ui/contoh.js`, `tests/rekonsiliasi.js`, `docs/panduan-pengguna.md`, `docs/aturan-2025.md`, `README.md`, `js/ui/tentang.js`
- Test: `tests/appsScript.test.js`

**Interfaces:**
- Produces:
  - `ArsipDashboard.gs`: `onOpen()` menambah menu **"Dashboard PKM" → "Gabungkan arsip yang diimpor"**; fungsi murni `gabungBaris_(master: any[][], impor: any[][], tahun: number) → any[][]` (buang baris master bertahun sama, tambah baris impor, kepala sama); `gabungkanArsip()` mencari sheet `/^(\d{4})_(tim|anggota|pt)$/`, menggabungkan ke sheet `tim/anggota/pt`, menghapus sheet impor, memperbarui `meta`.
  - Tes memuat teks `.gs` lewat `fetch` + `new Function(... 'return gabungBaris_')` dan menguji `gabungBaris_`.

- [ ] **Step 1: Tes gagal dulu:** `gabungBaris_` mengganti tahun yang sama dan mempertahankan tahun lain; kepala berbeda → melempar galat "kolom arsip tidak sama".
- [ ] **Step 2–4:** GAGAL → implementasi → `GAGAL: 0`.
- [ ] **Step 5:** Data contoh: arsip sintetis 2023–2025 dimuat oleh "Muat data contoh" ke `basisData`; tes demo diperbarui.
- [ ] **Step 6:** Rekonsiliasi data asli: impor `riwayatKsn` di browser → per tahun sama dengan `acuan.riwayat` (Task 1); `bangunArsip` 2025 dari berkas asli → `rekapTahunan` 2025 sama dengan funnel/hasil akhir yang sudah direkonsiliasi (2.207 bersih format ringkas / 2.169 format lama, 44 didanai, 13 insentif, 12 PIMNAS). Jalankan `python tools/jalankan_tes.py http://127.0.0.1:8000/tests/rekonsiliasi.html` → `GAGAL: 0`.
- [ ] **Step 7:** Dokumen: `docs/google-sheets.md` (langkah: buat spreadsheet KSN → Ekstensi → Apps Script → tempel kode → File → Impor arsip → menu Gabungkan → unduh .xlsx untuk dimuat ke dashboard), panduan pengguna, aturan riwayat, README.
- [ ] **Step 8:** Semua pemeriksaan: unit, tata letak, cetak, rekonsiliasi, host, privasi (`python -I tools/cek_privasi.py` → 0 temuan). Commit, tinjauan akhir independen, demo.
