# MVP Dashboard PKM ITS — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Website statis yang menerima ekspor "Data Tim" dan "Laporan Review" SIM Puspresnas, lalu menampilkan laporan pembersihan, funnel tahap 1–4, dan rincian per bidang/departemen/fakultas, lengkap dengan unduhan Excel dan PNG.

**Architecture:** Logika inti berupa fungsi murni di `js/core/` (tanpa DOM), dites lewat `tests/index.html` dengan runner buatan sendiri. UI di `js/ui/` membaca state dari `js/state.js`. File dibaca dengan SheetJS di browser. Skrip Python di `tools/` hanya dipakai lokal: server pengembangan dan penurunan aturan/angka acuan dari data asli 2025.

**Tech Stack:** HTML/CSS/JS (ES modules, tanpa build), SheetJS 0.20.3 (`https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs`), Apache ECharts 5.5.1 (`https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.esm.min.js`), Python 3.13 (`openpyxl` sudah terpasang).

**Spec:** `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md`

## Global Constraints

- Tanpa langkah build dan tanpa Node.js. Semua JS berupa ES module yang dimuat langsung oleh browser.
- Pustaka CDN memakai versi yang dikunci persis seperti di Tech Stack. Hash SRI diambil dari `https://data.jsdelivr.com/v1/package/npm/<paket>@<versi>` (ECharts) dan dari halaman rilis SheetJS. ES module tidak mendukung atribut `integrity` pada `import`, jadi tambahkan `<link rel="modulepreload" href="…" integrity="…" crossorigin>` di `index.html`.
- `index.html` memuat CSP: `default-src 'self'; script-src 'self' https://cdn.sheetjs.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'`.
- Tidak ada data pribadi asli di repo. `.gitignore` memuat: `local/`, `*.xlsx`, `*.xls`, `*.pdf`, `!demo/**`. Fixture tes hanya berisi nama dan NRP buatan.
- Data asli dibaca dari folder `_spreadsheets` milik pemilik di laptopnya. Path ini hanya ditulis di `local/config.json`, tidak pernah di kode yang di-commit.
- Teks UI berbahasa Indonesia. Kode bidang (10 kode): `RE, RSH, K, PM, PI, KC, KI, VGK, GFT, AI`.
- Angka 2025 yang wajib direproduksi di MVP: pendaftar 2.244, setelah uji coba dibuang 2.223, setelah duplikat dibuang 2.182, bernilai 2.183, nilai ≥300 sebanyak 1.531.
- Atribusi departemen: seluruh angka tingkat tim masuk ke departemen ketua. Ketua adalah anggota di baris pertama blok tim pada Laporan Review.
- Setiap commit diakhiri dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **Workbook hasil olahan berisi banyak sheet bersignatur sama** (misalnya `Data Tim` dan `Hapus Test` di file yang sama). Harapannya: yang dipakai sheet pertama yang cocok, dan muncul peringatan yang menyebut sheet lain yang diabaikan. → tes di Task 4.
- **Nilai berupa teks dengan koma desimal ("567,5"), "#N/A", atau kosong.** Harapannya: koma dibaca sebagai desimal, sedangkan "#N/A" dan sel kosong dianggap tidak bernilai, tanpa crash. → tes di Task 5.
- **Nama bidang atau departemen dengan variasi penulisan** (spasi ganda, huruf besar, awalan "Departemen ", akhiran " - [PKM-VGK]"). Harapannya: tetap dikenali. Yang benar-benar tidak dikenal dikumpulkan sebagai peringatan dan dimasukkan ke kategori "Tidak dikenal", bukan dibuang diam-diam. → tes di Task 3 dan Task 6.
- **File yang sama diunggah dua kali, atau Laporan Review diunggah tanpa Data Tim.** Harapannya: data jenis yang sama diganti, bukan dijumlahkan, dan tahap funnel tanpa data tampil dengan `nilai: null`. → tes di Task 7 dan Task 8.
- **Sel berisi spasi atau baris kosong di tengah ekspor.** Harapannya: baris kosong dilewati, dan sel spasi diperlakukan sama dengan sel kosong. → tes di Task 4 dan Task 5.

---

## Struktur File

```
index.html                  kerangka aplikasi, CSP, navigasi
css/app.css                 gaya
js/main.js                  routing hash (#ringkasan, #unggah, #liga), render halaman
js/state.js                 penyimpanan data di memori + subscribe
js/core/teks.js             normalisasi teks (judul, departemen, angka)
js/core/bidang.js           10 kode bidang + normalisasi nama bidang
js/core/deteksi.js          mengenali jenis sheet dari header
js/core/dataTim.js          parser ekspor Data Tim
js/core/bersih.js           pembersihan (uji coba, duplikat judul+bidang)
js/core/review.js           parser Laporan Review (bertingkat)
js/core/rujukan.js          lookup departemen → fakultas → HMD
js/core/agregasi.js         funnel tahap 1–4 + rincian per kunci
js/data/rujukan.js          tabel rujukan bawaan (dibuat oleh tools/buat_rujukan.py)
js/io/bacaFile.js           File → {namaSheet: baris[][]} via SheetJS
js/io/unduh.js              unduh Excel dan PNG
js/ui/unggah.js             halaman Unggah Data + laporan pembersihan
js/ui/ringkasan.js          halaman Ringkasan (kartu + funnel)
js/ui/liga.js               halaman Liga (rincian bidang/departemen/fakultas)
js/ui/komponen.js           tabel(), grafik(), tombolUnduh()
tests/index.html            menjalankan semua *.test.js
tests/runner.js             test(), sama(), hasil ke DOM + window.__HASIL
tests/fixtures/*.js         baris sintetis
tests/*.test.js
tests/rekonsiliasi.html     LOKAL: bandingkan dengan local/acuan.json memakai data asli
tools/serve.py              server 127.0.0.1:8000; /_asli/ → folder _spreadsheets (dari local/config.json)
tools/turunkan_aturan.py    menurunkan aturan dan angka acuan dari data 2025 → local/acuan.json
tools/buat_rujukan.py       membuat js/data/rujukan.js dari sheet "Data HMD"
docs/aturan-2025.md         aturan hasil penurunan (tanpa data pribadi)
.claude/launch.json         konfigurasi preview: python tools/serve.py
.gitignore, README.md (singkat; versi lengkap di tahap 6)
```

**Cara menjalankan tes (dipakai di semua task):** jalankan preview `dev` (`.claude/launch.json` → `python tools/serve.py`), buka `http://127.0.0.1:8000/tests/`, lalu baca teks halamannya. Tes dianggap lulus jika baris terakhir berbunyi `GAGAL: 0`. Tes yang sengaja gagal harus menampilkan nama tesnya di daftar gagal.

---

### Task 1: Kerangka repo, server pengembangan, dan runner tes

**Files:**
- Create: `.gitignore`, `README.md`, `.claude/launch.json`, `tools/serve.py`, `tests/index.html`, `tests/runner.js`, `tests/runner.test.js`, `local/config.json` (tidak di-commit)

**Interfaces:**
- Produces: `test(nama: string, fn: () => void | Promise<void>)`, `sama(aktual, harapan, pesan?)` (perbandingan dalam/deep-equal), `benar(kondisi, pesan?)` dari `tests/runner.js`. `tests/index.html` meng-import setiap file di `const BERKAS_TES = [...]` lalu memanggil `jalankan()`. Hasilnya ditulis ke `#hasil` dan `window.__HASIL = {lulus, gagal, detail: [{nama, ok, pesan}]}`, dengan baris terakhir `LULUS: n` / `GAGAL: m`.
- Produces: `tools/serve.py` melayani root repo di `127.0.0.1:8000`, dan memetakan `/_asli/<path>` ke `config["folder_asli"]/<path>` hanya jika `local/config.json` ada. Server tidak mengikat ke 0.0.0.0.

- [ ] **Step 1: Inisialisasi git di folder repo, lalu buat `.gitignore` sesuai Global Constraints dan `local/config.json` berisi `{"folder_asli": "<path _spreadsheets>"}`.**
- [ ] **Step 2: Tulis `tests/runner.test.js` dengan tes `runner: sama membandingkan objek dalam` (`sama({a:[1,2]}, {a:[1,2]})` lulus) dan tes `runner: sengaja gagal` yang memanggil `sama(1, 2)`.**
- [ ] **Step 3: Implementasikan `tests/runner.js`, `tests/index.html`, `tools/serve.py`, dan `.claude/launch.json` (nama konfigurasi `dev`, port 8000).**
- [ ] **Step 4: Jalankan tes.** Harapan: `LULUS: 1`, `GAGAL: 1`, dan yang gagal adalah `runner: sengaja gagal`. Setelah itu hapus tes yang sengaja gagal dan jalankan ulang. Harapan: `GAGAL: 0`.
- [ ] **Step 5: Pastikan `http://127.0.0.1:8000/_asli/` menampilkan daftar folder 1./2./3. Fase dan `git status` tidak memperlihatkan `local/`.**
- [ ] **Step 6: Commit** — `git commit -m "kerangka repo, server lokal, dan runner tes"`

### Task 2: Turunkan aturan dan angka acuan dari data 2025 (lokal)

**Files:**
- Create: `tools/turunkan_aturan.py`, `docs/aturan-2025.md`; menghasilkan `local/acuan.json` (tidak di-commit)

**Interfaces:**
- Produces: `local/acuan.json` dengan kunci `pendaftar, setelahUjiCoba, setelahDuplikat, bernilai, minimal300, perBidangBersih {kode: n}, perDepartemenBersih {departemen: n}, idUjiCoba [id], idDuplikat [id]`. Isinya hanya ID tim (UUID) dan angka, tanpa nama.
- Produces: `docs/aturan-2025.md` berisi aturan tertulis yang diimplementasikan Task 4 dan Task 5: (a) kriteria entri uji coba, (b) normalisasi judul dan baris yang dipertahankan saat duplikat, (c) definisi "bernilai" dan "≥300" (kolom yang dipakai, perlakuan nilai 0 dan kosong), (d) penjelasan selisih 2.183 vs 2.182.

- [ ] **Step 1: Tulis skrip yang membaca `1. Fase 1 (Liga PKM ITS)/Rekap Pendaftar Liga PKM 2025.xlsx`.** Dari sheet `Data Tim` (mentah), `Hapus Test`, dan `Hapus Duplicate Judul dan Bidan` (hasil manual), skrip menghitung himpunan ID yang dibuang di tiap langkah.
- [ ] **Step 2: Uji beberapa kandidat aturan terhadap himpunan itu.** Kandidat untuk uji coba: pola judul/nama seperti `test`, `coba`, `uji`, judul sangat pendek. Kandidat untuk duplikat: judul dinormalisasi + kode bidang; mempertahankan baris dengan `Tanggal Dibuat` paling awal atau paling akhir. Skrip mencetak, untuk setiap kandidat, jumlah ID yang cocok, kurang, dan lebih.
- [ ] **Step 3: Dari `BISMILLAH INI BENAR.xlsx` sheet `Data Review PKM`, temukan definisi "bernilai" dan "≥300" yang menghasilkan tepat 2.183 dan 1.531,** lalu tunjukkan ID tim yang menjelaskan selisih dengan 2.182.
- [ ] **Step 4: Jalankan `python -I tools/turunkan_aturan.py`.** Harapan: tercetak `pendaftar=2244 setelahUjiCoba=2223 setelahDuplikat=2182 bernilai=2183 minimal300=1531`, dan aturan yang dipilih cocok 100% dengan himpunan manual. Jika tidak ada kandidat yang cocok 100%, **berhenti dan laporkan ke pemilik** beserta ID-ID yang berbeda (hanya ID, tanpa nama).
- [ ] **Step 5: Tulis `docs/aturan-2025.md`.** Isinya aturan dan angka saja, tanpa judul, nama, atau NRP.
- [ ] **Step 6: Commit** — `git commit -m "turunkan aturan pembersihan dan penilaian dari data 2025"`

### Task 3: Normalisasi teks dan bidang

**Files:**
- Create: `js/core/teks.js`, `js/core/bidang.js`, `tests/bidang.test.js`

**Interfaces:**
- Produces: `normTeks(s: any) -> string` (trim, spasi ganda dirapikan, `null` jadi `""`); `normJudul(s) -> string` mengikuti aturan (b) di `docs/aturan-2025.md`; `parseAngka(v: any) -> number | null` (menerima angka atau teks dengan koma/titik desimal; `"#N/A"`, `""`, dan spasi menjadi `null`).
- Produces: `BIDANG: {kode, nama, skemaPendanaan: boolean}[]` (10 entri; `skemaPendanaan` bernilai false untuk GFT dan AI); `normBidang(nama: string) -> kode | null`.

- [ ] **Step 1: Tulis tes.**
```js
sama(normBidang('PKM Video Gagasan Kreatif'), 'VGK');
sama(normBidang('PKM Video Gagasan Konstruktif - [PKM-VGK]'), 'VGK');
sama(normBidang('PKMVGK'), 'VGK');
sama(normBidang('  pkm  penerapan ilmu pengetahuan & teknologi '), 'PI');
sama(normBidang('PKM Penerapan IPTEK - [PKM-PI]'), 'PI');
sama(normBidang('PKM Pengabdian Kepada Masyarakat - [PKM-PM]'), 'PM');
sama(normBidang('PKM-RSH'), 'RSH');
sama(normBidang('K'), 'K');
sama(normBidang('PKM Riset Sosial Humaniora'), 'RSH');
sama(normBidang('Lomba Lain'), null);
sama(parseAngka('567,5'), 567.5);
sama(parseAngka('#N/A'), null);
sama(parseAngka(' '), null);
sama(parseAngka(420), 420);
sama(BIDANG.filter(b => b.skemaPendanaan).map(b => b.kode), ['RE','RSH','K','PM','PI','KC','KI','VGK']);
```
- [ ] **Step 2: Jalankan tes.** Harapan: gagal karena modul belum ada.
- [ ] **Step 3: Implementasikan.** `normBidang` mengecek kode di dalam kurung siku atau tanda hubung terlebih dahulu (`[PKM-VGK]`, `PKM-RSH`, `PKMVGK`, `K`), lalu mencocokkan nama lengkap yang sudah dinormalisasi dengan daftar alias per kode. Kode `K` harus dicocokkan sebagai token utuh supaya tidak tertukar dengan `KC`/`KI`.
- [ ] **Step 4: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 5: Commit** — `git commit -m "normalisasi teks, angka, dan bidang"`

### Task 4: Deteksi sheet, parser Data Tim, dan pembersihan

**Files:**
- Create: `js/core/deteksi.js`, `js/core/dataTim.js`, `js/core/bersih.js`, `tests/fixtures/dataTim.js`, `tests/dataTim.test.js`

**Interfaces:**
- Consumes: `normTeks`, `normJudul`, `normBidang` (Task 3).
- Produces: `deteksiWorkbook(sheets: {[nama]: any[][]}) -> {jenis: 'dataTim'|'review'|null, sheet: string|null, peringatan: string[]}`. `dataTim` dikenali dari header yang memuat `ID Tim`, `Judul Luaran`, dan `Bidang Kompetisi`. `review` dikenali dari header yang memuat `Tim/Judul`, `Review Dosen`, dan `Nilai Rata-rata`. Baris header dicari di 15 baris pertama.
- Produces: `parseDataTim(baris: any[][]) -> {tim: TimDaftar[], peringatan: string[]}` dengan `TimDaftar = {id, judul, ketua, bidang: kode|null, bidangAsli, tahapan, dibuat, diperbarui}`. Kolom dicari berdasarkan nama header, bukan posisi.
- Produces: `bersihkan(tim: TimDaftar[]) -> {bersih: TimDaftar[], dibuang: {tim: TimDaftar, alasan: 'uji-coba'|'duplikat', keterangan: string}[], judulBedaBidang: TimDaftar[][]}` sesuai aturan (a) dan (b) di `docs/aturan-2025.md`.

- [ ] **Step 1: Buat fixture sintetis** dengan 12 baris: 2 entri uji coba yang memenuhi aturan (a); satu pasangan duplikat judul+bidang yang berbeda kapital dan spasi; satu judul sama dengan bidang berbeda; satu baris kosong di tengah; dan satu bidang tidak dikenal.
- [ ] **Step 2: Tulis tes.**
```js
// deteksi
sama(deteksiWorkbook({'Data Tim': fx.dataTim, 'Hapus Test': fx.dataTim}).sheet, 'Data Tim');
benar(deteksiWorkbook({'Data Tim': fx.dataTim, 'Hapus Test': fx.dataTim}).peringatan[0].includes('Hapus Test'));
sama(deteksiWorkbook({'X': [['a','b']]}).jenis, null);
// parser
const p = parseDataTim(fx.dataTim);
sama(p.tim.length, 11);                       // baris kosong dilewati
benar(p.peringatan.some(w => w.includes('Lomba Lain')));
// pembersihan
const b = bersihkan(p.tim);
sama(b.dibuang.filter(d => d.alasan === 'uji-coba').length, 2);
sama(b.dibuang.filter(d => d.alasan === 'duplikat').length, 1);
sama(b.bersih.length, 8);
sama(b.judulBedaBidang.length, 1);
```
- [ ] **Step 3: Jalankan tes.** Harapan: gagal.
- [ ] **Step 4: Implementasikan `deteksi.js`, `dataTim.js`, dan `bersih.js`.**
- [ ] **Step 5: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 6: Commit** — `git commit -m "deteksi sheet, parser Data Tim, pembersihan"`

### Task 5: Parser Laporan Review

**Files:**
- Create: `js/core/review.js`, `tests/fixtures/review.js`, `tests/review.test.js`

**Interfaces:**
- Consumes: `normTeks`, `normBidang`, `parseAngka` (Task 3).
- Produces: `parseReview(baris: any[][]) -> {tim: TimReview[], peringatan: string[]}` dengan `TimReview = {id, judul, bidang, statusUpload: 'SUDAH'|'BELUM'|string, anggota: {nrp, nama, departemen}[], ketua: {nrp, nama, departemen} | null, pembimbing: {nidn, nama, departemen} | null, reviewDosen: {nama, nilai: number|null, catatan}[], reviewKsn: {nama, nilai: number|null, catatan}[], nilaiRata: number|null}`.
- Produces: `bernilai(t: TimReview) -> boolean` dan `lulus300(t: TimReview) -> boolean` sesuai aturan (c) di `docs/aturan-2025.md`.

Algoritma pemetaan kolom (tidak bisa diturunkan dari signature saja):
```
baris 0 = header grup; baris 1 = subjudul.
Posisi grup: cari 'Bidang','Tim/Judul','Status Upload','Mahasiswa','Dosen','Review Mahasiswa',
'Review Dosen','Nilai Rata-rata','ID Tim' di baris 0. Sebuah grup mencakup kolom dari posisinya
sampai sebelum grup berikutnya.
Di dalam grup Mahasiswa: subjudul NRP/Nama/Departemen. Grup Dosen: NIDN/Nama/Departemen.
Grup Review*: Nama/Nilai/Catatan. Kolom dengan subjudul kosong diabaikan.
Data mulai baris 2. Baris dengan 'Tim/Judul' terisi membuka blok tim baru. Baris berikutnya
yang kolom Tim/Judul-nya kosong menambah anggota, reviewer dosen, atau reviewer KSN ke blok
itu (hanya grup yang terisi). Anggota pertama blok = ketua.
```

- [ ] **Step 1: Buat fixture** dengan 3 tim. Tim 1 punya 3 anggota, 2 reviewer dosen dengan nilai `'567,5'` dan `600`, dan 1 reviewer KSN. Tim 2 punya nilai rata-rata `'#N/A'` dan status `BELUM`. Tim 3 punya kolom tambahan bersubjudul kosong di dalam grup Mahasiswa (seperti kolom ke-7 di file 2025) dan satu baris kosong di akhir.
- [ ] **Step 2: Tulis tes.**
```js
const r = parseReview(fx.review);
sama(r.tim.length, 3);
sama(r.tim[0].anggota.length, 3);
sama(r.tim[0].ketua.departemen, r.tim[0].anggota[0].departemen);
sama(r.tim[0].reviewDosen.map(x => x.nilai), [567.5, 600]);
sama(r.tim[0].reviewKsn.length, 1);
sama(r.tim[1].nilaiRata, null);
sama(bernilai(r.tim[1]), false);
sama(r.tim[2].anggota[0].departemen, 'Departemen Contoh Tiga'); // kolom subjudul kosong tidak menggeser pemetaan
```
- [ ] **Step 3: Jalankan tes.** Harapan: gagal.
- [ ] **Step 4: Implementasikan `review.js`.**
- [ ] **Step 5: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 6: Commit** — `git commit -m "parser Laporan Review bertingkat"`

### Task 6: Tabel rujukan departemen–fakultas–HMD

**Files:**
- Create: `tools/buat_rujukan.py`, `js/data/rujukan.js`, `js/core/rujukan.js`, `tests/rujukan.test.js`

**Interfaces:**
- Produces: `js/data/rujukan.js` → `export const RUJUKAN = [{departemen, fakultas, hmd, alias: string[]}]`, dibuat dari sheet `Data HMD` di `Link Rekap HMD.xlsx` (hanya kolom FAKULTAS, DEPARTEMEN, HMD). Data ini informasi organisasi publik, bukan data pribadi. `alias` diisi manual untuk variasi yang ditemukan di Laporan Review 2025 (misalnya awalan "Departemen ").
- Produces: `cariDepartemen(nama: string, rujukan = RUJUKAN) -> {departemen, fakultas, hmd} | null`.

- [ ] **Step 1: Jalankan `python -I tools/buat_rujukan.py`.** Skrip menulis `js/data/rujukan.js` dan mencetak daftar nama departemen dari ketua tim di Laporan Review 2025 yang belum terpetakan (hanya nama departemen).
- [ ] **Step 2: Tambahkan alias** sampai daftar "belum terpetakan" kosong, lalu jalankan ulang. Harapan: `belum terpetakan: 0`.
- [ ] **Step 3: Tulis tes.**
```js
sama(cariDepartemen('Departemen Teknik Fisika').departemen, 'Teknik Fisika');
sama(cariDepartemen('  teknik   fisika ').fakultas, cariDepartemen('Teknik Fisika').fakultas);
sama(cariDepartemen('Departemen Fiktif'), null);
benar(RUJUKAN.every(r => r.departemen && r.fakultas && r.hmd));
```
- [ ] **Step 4: Implementasikan `cariDepartemen`** dengan normalisasi: huruf kecil, tanpa awalan "departemen ", spasi dirapikan; lalu cocokkan dengan `departemen` dan `alias`.
- [ ] **Step 5: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 6: Commit** — `git commit -m "tabel rujukan departemen, fakultas, HMD"`

### Task 7: Agregasi funnel dan rincian

**Files:**
- Create: `js/core/agregasi.js`, `tests/agregasi.test.js`

**Interfaces:**
- Consumes: `bersihkan` (Task 4), `bernilai` dan `lulus300` (Task 5), `cariDepartemen` (Task 6).
- Produces: `gabungTim(bersih: TimDaftar[], review: TimReview[] | null) -> TimGabung[]` dengan `TimGabung = TimDaftar & {review: TimReview|null, departemen: string|null, fakultas: string|null, hmd: string|null}`. Kunci penggabungan adalah `id`. Departemen = `cariDepartemen(review.ketua.departemen)`; kalau tidak ditemukan, gunakan `'Tidak dikenal'`.
- Produces: `hitungFunnel({mentah: TimDaftar[]|null, bersih: TimDaftar[]|null, review: TimReview[]|null}) -> {kunci, label, nilai: number|null}[]` berisi 4 tahap: `pendaftar`, `bersih`, `bernilai`, `minimal300`. Tahap tanpa data bernilai `null`. Dua tahap terakhir dihitung dari data review sesuai aturan (c) (termasuk penjelasan 2.183).
- Produces: `rincian(tim: TimGabung[], kunci: 'bidang'|'departemen'|'fakultas') -> {nama, pendaftar, bernilai, minimal300, persen300: number}[]`, diurutkan menurun berdasarkan `pendaftar`.

- [ ] **Step 1: Tulis tes** memakai fixture Task 4 dan Task 5 dengan ID yang sama.
```js
const f = hitungFunnel({mentah: p.tim, bersih: b.bersih, review: null});
sama(f.map(x => x.kunci), ['pendaftar','bersih','bernilai','minimal300']);
sama(f[2].nilai, null);
const g = gabungTim(b.bersih, r.tim);
benar(g.every(t => t.departemen !== undefined));
const rb = rincian(g, 'bidang');
sama(rb.reduce((s, x) => s + x.pendaftar, 0), b.bersih.length);
// unggah ulang: memanggil hitungFunnel dua kali dengan input yang sama memberi hasil identik
sama(hitungFunnel({mentah: p.tim, bersih: b.bersih, review: r.tim}), hitungFunnel({mentah: p.tim, bersih: b.bersih, review: r.tim}));
```
- [ ] **Step 2: Jalankan tes.** Harapan: gagal.
- [ ] **Step 3: Implementasikan `agregasi.js`.**
- [ ] **Step 4: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 5: Commit** — `git commit -m "agregasi funnel dan rincian"`

### Task 8: Kerangka aplikasi dan halaman Unggah Data

**Files:**
- Create: `index.html`, `css/app.css`, `js/main.js`, `js/state.js`, `js/io/bacaFile.js`, `js/ui/komponen.js`, `js/ui/unggah.js`, `tests/state.test.js`

**Interfaces:**
- Consumes: `deteksiWorkbook`, `parseDataTim`, `bersihkan`, `parseReview`.
- Produces: `state.js` → `ambil() -> {dataTim: {berkas, sheet, mentah, bersih, dibuang, judulBedaBidang, peringatan} | null, review: {berkas, sheet, tim, peringatan} | null}`, `setel(jenis, isi)` (mengganti data jenis yang sama, tidak menambah), `langgan(fn)`, `kosongkan()`.
- Produces: `prosesWorkbook(namaBerkas: string, sheets: {[nama]: any[][]}) -> {jenis, peringatan: string[]}` di `js/ui/unggah.js`: mendeteksi jenis, mem-parse, membersihkan, lalu `setel()`. Fungsi ini dipakai oleh seret-lepas maupun oleh verifikasi otomatis.
- Produces: `bacaFile(file: File) -> Promise<{[namaSheet]: any[][]}>` memakai `XLSX.read(buffer, {cellDates: true})` + `sheet_to_json(ws, {header: 1, defval: null, raw: true})`.
- Produces: `komponen.js` → `tabel(kolom: {kunci, label}[], baris: object[], opsi?: {namaUnduh}) -> HTMLElement` (dengan tombol "Unduh Excel"), `kartu(label, nilai) -> HTMLElement`.
- Halaman `#unggah`: kotak seret-lepas dan tombol pilih file (boleh banyak file); daftar "Data yang sudah dimuat" (jenis, nama berkas, sheet, jumlah baris); peringatan; Laporan Pembersihan berupa tabel `ID, Judul, Bidang, Alasan, Keterangan` yang bisa diunduh; tombol "Hapus semua data".

- [ ] **Step 1: Tulis `tests/state.test.js`.**
```js
setel('dataTim', {berkas: 'a.xlsx'}); setel('dataTim', {berkas: 'b.xlsx'});
sama(ambil().dataTim.berkas, 'b.xlsx');
kosongkan(); sama(ambil().dataTim, null);
```
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan `state.js`, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Implementasikan `index.html`** (dengan CSP dan modulepreload+SRI dari Global Constraints; navigasi Ringkasan · Unggah Data · Liga; catatan kaki privasi "Data diproses di browser Anda dan tidak dikirim ke mana pun."), serta `bacaFile.js`, `komponen.js`, `unggah.js`, `main.js`, dan `app.css`.
- [ ] **Step 4: Verifikasi di browser.** Buka `http://127.0.0.1:8000/#unggah` dan pastikan konsol bebas galat dan bebas pelanggaran CSP (`read_console_messages`). Muat fixture lewat `javascript_tool`: `const u = await import('/js/ui/unggah.js'); const fx = await import('/tests/fixtures/dataTim.js'); u.prosesWorkbook('contoh.xlsx', {'Data Tim': fx.dataTim})`. Harapan: daftar data terisi (11 baris), dan Laporan Pembersihan menampilkan 3 baris (2 uji coba, 1 duplikat). Uji juga seret-lepas secara manual dengan satu `.xlsx` sintetis yang dibuat SheetJS dari fixture yang sama.
- [ ] **Step 5: Commit** — `git commit -m "kerangka aplikasi dan halaman Unggah Data"`

### Task 9: Halaman Ringkasan dan Liga dengan grafik dan unduhan

**Files:**
- Create: `js/ui/ringkasan.js`, `js/ui/liga.js`, `js/io/unduh.js`
- Modify: `js/ui/komponen.js` (tambah `grafik()`), `js/main.js` (rute)

**Interfaces:**
- Consumes: `ambil()`, `langgan()`, `hitungFunnel`, `gabungTim`, `rincian`, `tabel`, `kartu`.
- Produces: `unduhExcel(namaBerkas: string, lembar: {nama, kolom, baris}[])` via `XLSX.utils.json_to_sheet` + `XLSX.writeFile`; `unduhPng(chart, namaBerkas)` via `chart.getDataURL({pixelRatio: 2, backgroundColor: '#fff'})`.
- Produces: `grafik(opsiECharts, opsi?: {namaUnduh}) -> HTMLElement` dengan tombol "Unduh PNG".
- Halaman `#ringkasan`: 4 kartu (Pendaftar, Setelah pembersihan, Bernilai, ≥300 beserta persennya); funnel ECharts 4 tahap. Tahap `null` berwarna abu-abu dengan label "belum diunggah". Jika belum ada data sama sekali, tampil ajakan "Mulai dengan mengunggah Data Tim".
- Halaman `#liga`: tiga bagian (Bidang, Departemen, Fakultas). Tiap bagian berisi grafik batang (pendaftar dan ≥300) serta tabel `rincian()` yang bisa diunduh. Baris "Tidak dikenal" selalu ditaruh paling bawah.

- [ ] **Step 1: Implementasikan `unduh.js`, `grafik()`, `ringkasan.js`, `liga.js`, dan rutenya.**
- [ ] **Step 2: Verifikasi di browser memakai fixture sintetis.** Pastikan kartu menampilkan angka fixture (11 pendaftar / 8 bersih), dua tahap terakhir abu-abu sebelum review diunggah dan terisi sesudahnya, tombol "Unduh Excel" menghasilkan `.xlsx`, tombol "Unduh PNG" menghasilkan `.png`, dan konsol bebas galat.
- [ ] **Step 3: Jalankan seluruh tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 4: Commit** — `git commit -m "halaman Ringkasan dan Liga dengan unduhan"`

### Task 10: Rekonsiliasi dengan data asli 2025 dan demo ke pemilik

**Files:**
- Create: `tests/rekonsiliasi.html`, `tests/rekonsiliasi.js` (di-commit; tidak berisi data, hanya membaca `/_asli/` dan `/local/acuan.json` lewat server lokal)

**Interfaces:**
- Consumes: semua fungsi core, `local/acuan.json` (Task 2), dan `/_asli/` (Task 1).

- [ ] **Step 1: Implementasikan `rekonsiliasi.js`.** Skrip mengambil `/_asli/1. Fase 1 (Liga PKM ITS)/Rekap Pendaftar Liga PKM 2025.xlsx` dan `/_asli/1. Fase 1 (Liga PKM ITS)/BISMILLAH INI BENAR.xlsx`, menjalankan pipeline yang sama dengan aplikasi (`deteksiWorkbook` → parser → `bersihkan` → `hitungFunnel` → `rincian`), lalu membandingkan setiap kunci di `acuan.json`. Hasilnya tabel `Kunci | Dashboard | Manual | Status`, diakhiri baris `TIDAK COCOK: n`. Halaman memberi pesan jelas jika `acuan.json` tidak ada.
- [ ] **Step 2: Buka `http://127.0.0.1:8000/tests/rekonsiliasi.html`.** Harapan: `TIDAK COCOK: 0`, dengan pendaftar 2244, setelahUjiCoba 2223, setelahDuplikat 2182, bernilai 2183, minimal300 1531, dan semua angka per bidang/departemen cocok.
- [ ] **Step 3: Jika ada yang tidak cocok, perbaiki di task yang memiliki kode tersebut** (dengan tes baru yang mereproduksi kasusnya memakai data sintetis), lalu ulangi Step 2.
- [ ] **Step 4: Commit** — `git commit -m "halaman rekonsiliasi data 2025"`
- [ ] **Step 5: Demo ke pemilik.** Buka aplikasi di browser pane. Muat data asli dengan `javascript_tool`: ambil kedua file dari `/_asli/`, baca dengan `XLSX.read`, lalu panggil `prosesWorkbook`. Setelah itu, lalu tunjukkan Ringkasan, Liga, Laporan Pembersihan, dan hasil rekonsiliasi. Tunggu masukan sebelum menyusun rencana tahap 2.
