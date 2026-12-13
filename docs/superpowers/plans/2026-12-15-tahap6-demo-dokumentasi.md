# Tahap 6: Ringkasan PDF, Data Contoh, Tentang & Panduan, README, GitHub Pages — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menyiapkan dashboard untuk diserahkan dan dipamerkan: ringkasan satu halaman yang bisa disimpan sebagai PDF, data sintetis dengan tombol "Muat data contoh", halaman Tentang & Panduan, README dan panduan pengguna berbahasa Indonesia, pemeriksaan privasi repo, dan kesiapan GitHub Pages.

**Architecture:** Melanjutkan branch `mvp-dashboard-pkm`.
- Ringkasan PDF memakai **cetak browser**: tata letak khusus cetak dan `window.print()`, lalu "Simpan sebagai PDF". Tidak perlu pustaka baru, dan CSP tetap.
- Data contoh dibuat oleh `tools/buat_data_sintetis.py` (seed tetap) menjadi file asli di `demo/` (xlsx, pdf, teks tempel). File yang sama juga dibungkus sebagai modul JS base64 `demo/data-contoh.js`, karena CSP `connect-src 'none'` melarang `fetch`. Tombol "Muat data contoh" memasukkan berkas itu ke **pipeline unggah yang sama** dengan file asli.
- Halaman `#tentang` memuat atribusi, privasi, panduan singkat, dan unduhan file contoh.

**Tech Stack:** sama; generator memakai Python 3.13, openpyxl, dan pymupdf (sudah terpasang).

**Spec:** `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md` §1, §7 (Ringkasan, Tentang & Panduan), §10, §11.6.

## Global Constraints

- Semua Global Constraints tahap sebelumnya tetap berlaku. Repo **tidak boleh** memuat data asli: nama, NRP, NIDN/NUPTK, HP, email, maupun judul asli.
- **Atribusi apa adanya** (spec §1), dipakai sama persis di README dan halaman Tentang:
  > Dashboard ini dibuat pada Desember 2026 sebagai proyek mandiri untuk Kesatria Sepuluh Nopember (KSN) ITS, berdasarkan pengalaman penulis mengelola data PKM 2025 sebagai Kepala Divisi Database KSN ITS. Portal SIM Puspresnas ITS dibangun oleh DPTSI ITS, bukan oleh penulis. Dashboard ini tidak berafiliasi resmi dengan Kemdiktisaintek, Simbelmawa, maupun DPTSI ITS.
- **Data sintetis:**
  - nama dari daftar nama buatan;
  - NRP memakai kode prodi asli (4 digit) + angkatan + urut **9000–9999**, rentang yang tidak dipakai NRP asli;
  - NIDN berawalan `99`;
  - judul disusun dari daftar kata;
  - tanpa email dan nomor HP;
  - PT lain bernama "Universitas Contoh NNN" dengan kode `9NNNNN`;
  - setiap PDF dan sheet bertanda **"DATA SINTETIS – CONTOH"**;
  - PDF tanpa kop surat atau logo resmi.

  Distribusi meniru 2025 dalam skala kecil, sekitar 600 pendaftar.
- **Ringkasan PDF** muat di **1 halaman A4 tegak**. Isinya: judul + tanggal cetak + daftar sumber data yang dimuat; kartu funnel; hasil akhir (didanai/insentif/PIMNAS + peringkat ITS); 5 besar per bidang dan per departemen (pendaftar, ≥300, didanai); juara 1 tiap kategori penghargaan bila bahannya ada; catatan privasi. Bagian yang datanya belum ada ditulis "belum diunggah", tidak dihilangkan.

## Review Focus

- **Ringkasan dicetak dengan data sebagian** (mis. hanya Data Tim). Harapannya: tetap 1 halaman; bagian kosong bertuliskan "belum diunggah"; tidak ada galat. → tes di Task 1 dan cek PDF di Task 1.
- **Data contoh dimuat setelah pengguna mengunggah data asli** (atau sebaliknya). Harapannya: muncul konfirmasi bahwa data yang ada akan diganti; spanduk "DATA CONTOH" tampil selama data contoh aktif dan hilang setelah "Hapus semua data". → tes di Task 3.
- **File di `demo/` diunggah manual lewat Unggah Data** (bukan tombol). Harapannya: dikenali sama seperti ekspor asli, dengan angka sama dengan `demo/acuan-demo.json`. → tes di Task 2.
- **NRP sintetis kebetulan sama dengan NRP asli, atau nama/judul asli bocor ke repo.** Harapannya: `tools/cek_privasi.py` (lokal) gagal bila ada satu saja nama, NRP, NIDN, email, atau judul dari `_spreadsheets` yang muncul di file yang dilacak git. → Task 5.
- **Situs dibuka dari subfolder GitHub Pages** (`user.github.io/repo/`). Harapannya: semua path relatif, tanpa `/` di depan; data contoh dan unduhan file contoh tetap jalan. → cek di Task 5.

---

### Task 1: Ringkasan satu halaman untuk dicetak/PDF

**Files:** Create `js/ui/cetak.js`, `tests/cetak.html`. Modify `js/ui/ringkasan.js`, `css/app.css`, `tests/ui.test.js`.

**Interfaces:**
- Produces: `isiCetak(s): HTMLElement` (`<section id="cetak">`) sesuai Global Constraints. Memakai `turunan`, `hitungFunnel`, `hasilAkhir`, `rincian`, `peringkatPT`, `bahanPenghargaan` dan keenam kategori (juara 1 saja).
- Produces: tombol `#tombol-cetak` "Unduh ringkasan PDF" di Ringkasan. Saat diklik: sisipkan `isiCetak(ambil())` ke `body`, `window.print()`, lalu hapus setelah `afterprint`.
- CSS `@media print`: `@page { size: A4 portrait; margin: 12mm }`; sembunyikan semua kecuali `#cetak`; font 9–10pt; tabel ringkas; tanpa grafik interaktif (angka saja).

- [ ] **Step 1: Tulis tes UI.**
  - Dengan fixture lengkap (`muatSemua` + `muatPdf`): `isiCetak` memuat judul, tanggal, enam angka funnel, dan "Didanai".
  - Hanya Data Tim: teks "belum diunggah" muncul minimal sekali, tanpa galat.
  - Ringkasan memuat `#tombol-cetak`.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Cek satu halaman.** `tests/cetak.html` memuat fixture lalu menampilkan `isiCetak` dengan gaya cetak. Jalankan Edge headless `--print-to-pdf` untuk dua skenario (lengkap dan hanya Data Tim). Hitung halamannya dengan pymupdf. Harapan: **1 halaman** untuk keduanya. Perintahnya ditambahkan ke `tools/jalankan_tes.py --cetak`.
- [ ] **Step 4: Commit** — `git commit -m "ringkasan satu halaman untuk dicetak/PDF"`

### Task 2: Generator data sintetis

**Files:** Create `tools/buat_data_sintetis.py`, `demo/` (keluaran: `Data Tim (contoh).xlsx`, `Laporan Review (contoh).xlsx`, `Calon Akun Simbelmawa (contoh).xlsx`, `Data HMD (contoh).xlsx`, `Pengumuman Pendanaan (contoh).pdf`, `Pengumuman Insentif (contoh).pdf`, `Peserta PIMNAS (contoh).pdf`, `Hasil Penilaian (contoh).pdf`, `Tempel Simbelmawa (contoh).html`, `acuan-demo.json`, `data-contoh.js`), `tests/demo.test.js`.

**Interfaces:**
- `python tools/buat_data_sintetis.py` bersifat deterministik (seed 2025). Struktur kolom dan header sama dengan ekspor asli:
  - Data Tim: kolom Data Tim, termasuk ±3% entri uji coba dan ±2% duplikat, sebagian duplikat dengan nilai di baris kedua;
  - Laporan Review: blok bertingkat, 2 dosen + KSN, sebagian belum dinilai, selisih > 100;
  - calon akun;
  - templat Data HMD (sebagian HMD, poin 1–2 terisi);
  - PDF pengumuman: rekap PT + daftar judul dengan susunan kolom yang dibaca `pengumuman.js`;
  - Hasil Penilaian: format blok;
  - tempelan Simbelmawa: tabel HTML daftar usulan.
- `acuan-demo.json` berisi angka yang dihitung **oleh generator** dari data buatannya sendiri: pendaftar, bersih, bernilai, ≥300, calon, akun, didanai, insentif, PIMNAS, peringkat ITS, dan juara tiap kategori.
- `data-contoh.js`: `export const BERKAS = [{ nama, jenis: 'xlsx'|'pdf'|'tempel', base64 }]`.

- [ ] **Step 1: Tulis tes** `tests/demo.test.js`. Tes ini mengimpor `demo/data-contoh.js` dan memproses setiap berkas lewat `prosesWorkbook` / `prosesPdf` (via `bacaPdf`) / `prosesTempelan`, lalu mencocokkan funnel, hasil akhir, dan juara penghargaan dengan `acuan-demo.json`. Daftarkan di `tests/index.html`.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal (modul belum ada). Tulis generator dan jalankan. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Unggah manual** keempat xlsx dan keempat PDF `demo/` lewat halaman Unggah Data di browser. Harapan: semuanya dikenali, tanpa peringatan galat.
- [ ] **Step 4: Commit** (termasuk `demo/`, yang dikecualikan dari `.gitignore`) — `git commit -m "data sintetis untuk demo"`

### Task 3: Tombol "Muat data contoh" dan spanduk

**Files:** Create `js/ui/contoh.js`. Modify `js/state.js` (+ `contoh: boolean`), `js/ui/unggah.js`, `js/ui/ringkasan.js` (ajakan), `index.html` (spanduk), `tests/ui.test.js`.

**Interfaces:**
- `muatContoh(): Promise<void>`: impor dinamis `../../demo/data-contoh.js`, ubah base64 menjadi `ArrayBuffer`/teks, panggil pipeline unggah, lalu `setelContoh(true)`.
- Bila sudah ada data dan bukan data contoh: `confirm('Data yang sudah dimuat akan diganti dengan data contoh. Lanjutkan?')`.
- Spanduk `#spanduk-contoh` "DATA CONTOH — bukan data asli" tampil saat `s.contoh`. `kosongkan()` dan unggahan file asli mengembalikan `contoh` ke false.

- [ ] **Step 1: Tulis tes.**
  - `muatContoh()` membuat funnel Ringkasan sama dengan `acuan-demo.json` dan spanduk tampil.
  - `kosongkan()` menghilangkan spanduk.
  - Unggah file asli sesudahnya menghilangkan spanduk.
  - Ajakan di Ringkasan kosong memuat tombol "Muat data contoh".
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Verifikasi di browser:** semua halaman terisi dengan data contoh, konsol bersih, CSP tidak dilanggar.
- [ ] **Step 4: Commit** — `git commit -m "tombol Muat data contoh"`

### Task 4: Halaman Tentang & Panduan, README, panduan pengguna

**Files:** Create `js/ui/tentang.js`, `docs/panduan-pengguna.md`, `docs/gambar/*.png` (tangkapan layar dari data contoh). Modify `README.md`, `js/main.js`, `index.html` (menu "Tentang"), `tests/ui.test.js`.

**Interfaces:**
- Halaman `#tentang` memuat:
  - atribusi (teks Global Constraints, persis);
  - privasi (pengolahan di browser, CSP tanpa koneksi keluar, tidak ada penyimpanan);
  - panduan singkat 6 langkah: unduh dari SIM Puspresnas → unggah → tempel Simbelmawa → PDF pengumuman → Data HMD → cetak ringkasan;
  - tautan ke `docs/panduan-pengguna.md` di repo;
  - unduhan file contoh (`<a download href="demo/...">`);
  - versi pustaka.
- `docs/panduan-pengguna.md`: dari mana tiap file diunduh (menu SIM Puspresnas / Simbelmawa / Kemdiktisaintek), cara tempel, arti tiap halaman dan angka, aturan pembersihan dan penghargaan (merujuk `docs/aturan-2025.md`), pertanyaan umum, dan cara memperbarui tabel rujukan dan kode NRP.
- `README.md`: atribusi, fitur, tangkapan layar, privasi, cara pakai, cara menjalankan dan menguji lokal, struktur folder, cara memperbarui rujukan, lisensi (MIT, keputusan pembangun).
- Tangkapan layar dibuat dengan Edge headless dari data contoh.

- [ ] **Step 1: Tulis tes UI.** Isinya: `#tentang` memuat kalimat atribusi persis dan "DPTSI ITS"; tautan unduhan contoh menunjuk berkas yang ada di `BERKAS`; menu memuat "Tentang".
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Tulis README dan panduan, lalu buat tangkapan layar.**
- [ ] **Step 4: Commit** — `git commit -m "halaman Tentang & Panduan, README, panduan pengguna"`

### Task 5: Pemeriksaan privasi dan kesiapan GitHub Pages

**Files:** Create `tools/cek_privasi.py`, `.nojekyll`. Modify `tools/jalankan_tes.py` (bila perlu), `docs/aturan-2025.md` / spec (status §13).

- [ ] **Step 1: `tools/cek_privasi.py` (lokal).**
  - Kumpulkan dari seluruh `_spreadsheets`: nama orang (≥ 2 kata), NRP/NIM/NIDN/NUPTK (≥ 8 digit), email, nomor HP, dan judul proposal (≥ 6 kata).
  - Cari semuanya di setiap file yang dilacak git, termasuk biner xlsx/pdf `demo/` setelah diekstrak teksnya.
  - Keluaran: jumlah temuan saja, tanpa mencetak datanya. Exit 1 bila ada temuan.

  Harapan: 0 temuan.
- [ ] **Step 2: Path relatif.** `grep` memastikan tidak ada `src="/`, `href="/`, `import('/` di `index.html` dan `js/`. Uji dengan menyajikan repo dari subfolder (`python -m http.server` di folder induk, buka `/<repo>/`). Harapan: data contoh termuat, unduhan contoh jalan, konsol bersih.
- [ ] **Step 3:** tambah `.nojekyll`; perbarui spec §13 (semua butir sudah terjawab) dan §10 (nama file demo).
- [ ] **Step 4: Jalankan seluruh tes**, rekonsiliasi 2025, cek host, dan cek privasi. Harapan: semua lulus.
- [ ] **Step 5: Commit** — `git commit -m "cek privasi dan kesiapan GitHub Pages"`
- [ ] **Step 6: Demo ke pemilik.** Berikan langkah membuat repo GitHub dan mengaktifkan Pages. **Push dan pengaturan email git dilakukan setelah pemilik memberi nama repo, akun, dan email**, karena keduanya tindakan keluar.
