# Tahap 3: PDF Pengumuman Pendanaan, Insentif, dan PIMNAS — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membaca tiga PDF resmi Kemdiktisaintek (pengumuman skema pendanaan, skema insentif, dan peserta PIMNAS) di browser, menghitung posisi ITS dibanding perguruan tinggi lain, mencocokkan judul ITS ke tim Liga, lalu menampilkan semuanya di halaman baru "Pendanaan & PIMNAS".

**Architecture:** Melanjutkan branch `mvp-dashboard-pkm`. Alurnya:
1. `js/io/bacaPdf.js` (pdf.js) mengubah PDF menjadi butir teks berkoordinat.
2. Fungsi murni `js/core/tabelPdf.js` menyusun butir itu menjadi baris dan kolom.
3. `js/core/pengumuman.js` mengenali jenis PDF dan membaca rekap per perguruan tinggi serta daftar judul.
4. `js/core/peringkat.js` menghitung peringkat.

Acuan rekonsiliasi diambil dari olahan manual 2025, yang merupakan sumber independen dari parser PDF.

**Tech Stack:** seperti MVP, ditambah pdf.js `pdfjs-dist@4.10.38` (`https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs` dan `.../build/pdf.worker.min.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md`. Aturan: `docs/aturan-2025.md`.

## Global Constraints

- Semua Global Constraints MVP dan tahap 2 tetap berlaku: tanpa build, CSP `connect-src 'none'`, SRI lewat modulepreload, tanpa data asli di repo, teks UI bahasa Indonesia, dan baris `Co-Authored-By` di setiap commit.
- **"PT kita"** = kode PT yang dipakai untuk peringkat dan daftar tim. Nilai awal `002002` (ITS). Bisa diubah di halaman Pendanaan, tapi tidak disimpan.
- **Minimalkan data pribadi perguruan tinggi lain.** Dari daftar judul (Lampiran 2 / Lampiran-4), simpan **hanya baris milik PT kita**. Baris PT lain dibuang saat parsing dan tidak pernah masuk state.
- **Jenis PDF** dikenali dari teks halaman, bukan nama file:
  - `pendanaan` bila memuat `Skema Pendanaan` dan `Daftar Rekap Perguruan Tinggi`;
  - `insentif` bila memuat `Skema Insentif` dan `Daftar Rekap Perguruan Tinggi`;
  - `pimnas` bila memuat `Daftar Perguruan Tinggi Peserta PIMNAS`.
- **Peringkat**: diurutkan menurut jumlah judul menurun. Jumlah sama mendapat peringkat sama (1, 2, 2, 4). Dihitung untuk total dan per bidang. Peringkat per bidang hanya mencakup PT yang punya ≥ 1 judul di bidang itu.
- **Pencocokan judul PT kita ke tim bersih**, berurutan dan tiap cara dijalankan untuk semua baris dulu:
  1. NIM ketua (dari PDF) = NRP ketua di Laporan Review, bila tersedia;
  2. judul + kode bidang;
  3. judul saja;
  4. nama ketua (tidak kosong) + kode bidang.

  Satu tim hanya dipakai sekali. Fungsi `cocokkanCalon` dari tahap 2 digeneralisasi menjadi `cocokkanKeTim`, dengan opsi cara NIM.
- **Ringkasan**: funnel tetap sampai "Calon akun" (ditambah "Akun Simbelmawa", yang bernilai `null` sampai tahap 4). Hasil akhir **Didanai, Insentif, PIMNAS** tampil sebagai kartu dan grafik batang terpisah, bukan bagian funnel. Alasannya: insentif tidak berasal dari tahap didanai, dan peserta PIMNAS berasal dari keduanya (2025: 2 tim GFT ikut PIMNAS).
- **Angka 2025 yang wajib direproduksi:**

  | PDF | PT | Total judul ITS | Rincian ITS | Grand total | Dana ITS |
  |---|---|---|---|---|---|
  | Pendanaan | 357 | 44 | K4 KC10 KI3 PI2 PM5 RE13 RSH3 VGK4 | 1.590 judul | Rp320.060.000 |
  | Insentif | 162 | 13 | AI8 GFT5 | — | Rp19.500.000 |
  | PIMNAS | — | 12 | — | — | — |

  Daftar judul ITS: 44 / 13 / 12 baris. Peringkat ITS dan angka lain diambil dari `local/acuan.json` (Task 1).

## Review Focus

- **Teks sel yang terbungkus di atas dan di bawah baris bernomor** (judul panjang, nama PT dua baris, kode PT `(002002)` di baris terpisah). Harapannya: tiap potongan masuk ke baris bernomor terdekat secara vertikal, dan judul tersambung utuh. → tes di Task 3.
- **Baris subtotal tanpa nomor** (`141010 Total`, `dikti Total`, `XIV Total`, `Grand Total`). Harapannya: tidak bercampur ke baris tim mana pun. Grand Total dibaca terpisah untuk pemeriksaan jumlah. → tes di Task 3.
- **Header kolom berulang di setiap halaman, nomor halaman "Page n of m", dan halaman surat tanpa tabel.** Harapannya: diabaikan tanpa menghasilkan baris palsu. → tes di Task 3 dan Task 4.
- **PDF hasil scan atau PDF lain** (misalnya "Hasil Penilaian" per proposal, atau duplikat). Harapannya: ditolak dengan pesan "jenis PDF tidak dikenali", tanpa crash. → tes di Task 4.
- **PT kita tidak ada di PDF, atau kode PT diubah ke nilai asing.** Harapannya: kartu menampilkan 0 / "tidak ditemukan" dan peringkat "—", bukan galat. → tes di Task 5 dan Task 8.

---

## Struktur File

```
js/io/bacaPdf.js            File/ArrayBuffer -> {halaman: {teks: string, butir: {s, x, y, w}[]}[]} (pdf.js)
js/core/tabelPdf.js         susunBaris(), barisTabel()  — penyusun tabel generik dari butir berkoordinat
js/core/pengumuman.js       deteksiPdf(), parsePengumuman(jenis, halaman, kodePT)
js/core/peringkat.js        peringkatPT()
js/core/calonAkun.js        cocokkanKeTim() (generalisasi), cocokkanCalon() tetap ada
js/core/agregasi.js         hitungFunnel() + 'akun' (null); hasilAkhir()
js/state.js                 + jenis 'pendanaan' | 'insentif' | 'pimnas', + kodePT
js/ui/unggah.js             menerima .pdf
js/ui/pendanaan.js          halaman #pendanaan
js/ui/ringkasan.js          funnel 6 tahap + kartu & grafik hasil akhir
js/lib.js, index.html       pdf.js + SRI + CSP worker
tests/fixtures/pdf*.js      butir sintetis meniru tata letak asli
tests/tabelPdf.test.js, tests/pengumuman.test.js, tests/peringkat.test.js (+ calonAkun, ui, agregasi)
tools/turunkan_aturan.py    acuan tahap 3 dari olahan manual
tests/rekonsiliasi.js       + pemeriksaan PDF asli
docs/aturan-2025.md         (g) PDF pengumuman
```

---

### Task 1: Acuan tahap 3 dari olahan manual

**Files:** Modify `tools/turunkan_aturan.py`.

**Interfaces:**
- Produces: `local/acuan.json` ditambah `pdf: {pendanaan, insentif, pimnas}`. Isinya diambil dari olahan manual Excel, bukan dari PDF:
  - **Pendanaan** (`Rekap Pendanaan.xlsx`): `jumlahPT`, `its {perBidang, total, dana}`, `peringkatTotal` (dihitung dari sheet `1. Rekap Semua Dikti`), `peringkatPerBidang`. Dari sheet `2. Rekap ITS`: `nimIts` (daftar NIM ketua) dan `deptIts {departemen: n}`.
  - **Insentif** (`Rekap Insentif.xlsx`): `jumlahPT`, `its {AI, GFT, total}`, `peringkatTotal` dari sheet `Sheet1`, `nimIts` dari sheet `Rekap ITS`.
  - **PIMNAS** (`3. Fase 3 (PIMNAS 38)/Rekap PIMNAS 38.xlsx`): `jumlahJudulIts` (judul unik) dan `perBidangIts`.

  Nama file PDF ditulis ke `sumber.pdf`. Isi acuan hanya angka, NIM, dan nama departemen.

- [ ] **Step 1: Tambahkan pembacaan ketiga file manual dan perhitungan peringkat** sesuai Global Constraints.
- [ ] **Step 2: Jalankan `python -I tools/turunkan_aturan.py`.** Harapan: tercetak `pendanaan PT=357 ITS=44 dana=320060000`, `insentif PT=162 ITS=13 (AI 8, GFT 5)`, `pimnas ITS=12`, beserta peringkat ITS. Bila jumlah PT berbeda dari Global Constraints, **berhenti dan laporkan**.
- [ ] **Step 3: Commit** — `git commit -m "acuan tahap 3 dari olahan manual"`

### Task 2: pdf.js di browser di bawah CSP

**Files:**
- Create: `js/io/bacaPdf.js`
- Modify: `js/lib.js`, `index.html`

**Interfaces:**
- Produces: `bacaPdf(sumber: File | ArrayBuffer) -> Promise<{halaman: {teks: string, lebar: number, butir: {s: string, x: number, y: number, w: number}[]}[]}>`. `y` diukur dari atas halaman (`tinggi − transform[5]`) dan `x = transform[4]`. Butir kosong atau berisi spasi saja dibuang.

- [ ] **Step 1: Uji coba (spike) di halaman aplikasi.** Jalankan pdf.js dari CDN dengan worker. Worker lintas-origin tidak bisa dibuat langsung, jadi pastikan salah satu cara berikut berjalan dengan CSP terpasang: (a) pdf.js jatuh ke *fake worker* lewat `import()` (script-src); atau (b) `worker-src https://cdn.jsdelivr.net`. Pilih cara yang memuat PDF pendanaan 114 halaman tanpa pelanggaran CSP, lalu catat waktunya. **Bila tidak ada cara yang berjalan tanpa melonggarkan `connect-src`, berhenti dan laporkan.**
- [ ] **Step 2: Hitung SRI** kedua file pdf.js (seperti di MVP), tambahkan `modulepreload`, dan perbarui CSP seperlunya.
- [ ] **Step 3: Implementasikan `bacaPdf`.**
- [ ] **Step 4: Verifikasi di browser.** PDF pendanaan menghasilkan 114 halaman; halaman 7 memuat `Daftar Rekap Perguruan Tinggi`; konsol bebas pelanggaran CSP.
- [ ] **Step 5: Commit** — `git commit -m "pdf.js: baca PDF di browser di bawah CSP"`

### Task 3: Penyusun tabel dari butir berkoordinat

**Files:** Create `js/core/tabelPdf.js`, `tests/fixtures/pdfButir.js`, `tests/tabelPdf.test.js`.

**Interfaces:**
- Produces: `susunBaris(butir, toleransi = 2.5) -> {y: number, butir: Butir[]}[]`. Butir dengan selisih y ≤ toleransi digabung menjadi satu baris, lalu diurutkan menurut x.
- Produces: `barisTabel(halaman: {butir}[], spek) -> {baris: {[kolom: string]: string}[], total: {[kolom]: string}[]}`. `spek = { kolom: {nama, x0}[], kolomNomor: string, batasAtas: (baris)=>boolean }`:
  - `kolom` berisi batas kiri tiap kolom, urut menurut x; satu butir masuk ke kolom dengan `x0` terbesar yang ≤ `x + 1`.
  - `kolomNomor` adalah kolom yang berisi nomor urut.
  - `batasAtas` mengenali baris header tabel di setiap halaman.

Algoritma (tidak bisa diturunkan dari signature saja):
```
per halaman: baris = susunBaris(butir); buang baris sampai dan termasuk baris header (batasAtas) terakhir.
jangkar = baris yang sel kolomNomor-nya bilangan bulat murni.
baris "Total" = baris yang memuat kata Total (tanpa jangkar) -> masuk `total` (dipotong per kolom), lalu jadi PEMBATAS.
setiap baris lain diberikan ke jangkar terdekat secara vertikal, TANPA melewati pembatas atau jangkar lain
  (cari jangkar terdekat di atas dan di bawah di dalam segmen antara dua pembatas; pilih yang |dy| terkecil, seri -> yang di bawah).
isi sel = potongan per kolom dari semua baris milik jangkar, disambung spasi, urut y lalu x.
```

- [ ] **Step 1: Buat fixture butir sintetis** dengan tata letak meniru Lampiran 2 insentif (judul di atas jangkar, nama PT di antaranya, angka di baris jangkar), ditambah satu baris `000000 Total`, satu baris `Page 1 of 4`, dan header yang berulang.
- [ ] **Step 2: Tulis tes.**
```js
const b = susunBaris([{s:'a',x:10,y:100},{s:'b',x:50,y:101.5},{s:'c',x:10,y:110}]);
sama(b.map((r) => r.butir.map((x) => x.s).join(' ')), ['a b', 'c']);
const t = barisTabel(fx.halaman, fx.spek);
sama(t.baris.length, 3);
sama(t.baris[0].judul, 'Judul Panjang Sekali Yang Terbungkus Dua Baris');   // potongan atas + bawah tersambung
sama(t.baris[0].pt, 'Universitas Contoh Satu');
sama(t.baris[1].no, '2');
sama(t.total.length, 1);                                              // subtotal tidak bocor ke baris
benar(!t.baris.some((r) => Object.values(r).join(' ').includes('Total')));
benar(!t.baris.some((r) => Object.values(r).join(' ').includes('Page')));
```
- [ ] **Step 3: Jalankan tes.** Harapan: gagal.
- [ ] **Step 4: Implementasikan.**
- [ ] **Step 5: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 6: Commit** — `git commit -m "penyusun tabel dari butir PDF"`

### Task 4: Pengenalan dan parser tiga jenis pengumuman

**Files:** Create `js/core/pengumuman.js`, `tests/fixtures/pdfPengumuman.js`, `tests/pengumuman.test.js`.

**Interfaces:**
- Consumes: `barisTabel`, `normTeks`, `parseAngka`, `normBidang`.
- Produces: `deteksiPdf(halaman) -> 'pendanaan'|'insentif'|'pimnas'|null`.
- Produces: `parsePengumuman(jenis, halaman, kodePT = '002002') -> {rekap: {kodePT, nama, perBidang: {[kode]: number}, total: number, dana: number|null}[], judulKita: {bidang, judul, ketua, nim, dana: number|null}[], grandTotal: {judul: number|null, dana: number|null}, peringatan: string[]}`. Spek kolom dibangun ulang di setiap halaman dari posisi x kata header tabel (header diulang tiap halaman), bukan dari konstanta posisi. Lampiran rekap dan lampiran daftar judul dibedakan dari judul halaman: `Daftar Rekap` / `Daftar Perguruan Tinggi Peserta` versus `Daftar Judul`. Detail per jenis:
  - **Pendanaan:** kode PT ada di kolomnya sendiri; bidang `PKMRE` dsb. dinormalkan lewat `normBidang`; dana dari teks `"320.060.000"` (titik ribuan dihapus, bukan desimal).
  - **Insentif:** bidang AI dan GFT; `dana` = kolom Insentif (Rp.).
  - **PIMNAS:** nama dan kode PT ada di satu sel (`… (002002)`), lalu dipisah lewat regex `\((\d{6})\)`. Di Lampiran-4, NIM ada di dalam `Nama Ketua (NIM)`.
  - **Semua jenis:** `judulKita` hanya berisi baris dengan kode PT = `kodePT`.

- [ ] **Step 1: Buat fixture** berupa halaman butir sintetis untuk tiap jenis: 1 halaman surat tanpa tabel, 1 halaman rekap dengan 3 PT (salah satunya `002002`) dan Grand Total, serta 1 halaman daftar judul dengan 3 baris (1 milik `002002`). Tambahkan juga satu "PDF lain" (teks `Hasil Penilaian`).
- [ ] **Step 2: Tulis tes** untuk tiap jenis: `deteksiPdf` benar; untuk PDF lain hasilnya `null`; `rekap.length === 3`; `perBidang` PT kita persis; `judulKita.length === 1` dengan `nim` dan `bidang` benar; dan `grandTotal` terbaca. Tambahkan tes `kodePT` asing yang menghasilkan `judulKita = []` tanpa galat.
- [ ] **Step 3: Jalankan tes.** Harapan: gagal.
- [ ] **Step 4: Implementasikan.**
- [ ] **Step 5: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 6: Commit** — `git commit -m "parser PDF pengumuman pendanaan, insentif, PIMNAS"`

### Task 5: Peringkat PT dan pencocokan judul ke tim

**Files:**
- Create: `js/core/peringkat.js`, `tests/peringkat.test.js`
- Modify: `js/core/calonAkun.js`, `tests/calonAkun.test.js`

**Interfaces:**
- Produces: `peringkatPT(rekap, kodePT) -> {total: {peringkat: number|null, dari: number, nilai: number}, perBidang: {[kode]: {peringkat, dari, nilai}}, teratas: {kodePT, nama, total, peringkat}[]}`. `teratas` = 10 baris pertama, ditambah PT kita bila tidak termasuk 10 besar. PT kita yang tidak ada di rekap mendapat `peringkat: null, nilai: 0`.
- Produces: `cocokkanKeTim(daftar, bersih, opsi = {nrpKetua: Map<string, TimDaftar>|null}) -> {cocok: {item, tim, cara: 'nim'|'judul+bidang'|'judul'|'ketua+bidang'}[], takCocok: item[]}`. `cocokkanCalon(calon, bersih)` tetap ada dan memanggil `cocokkanKeTim` tanpa opsi; hasilnya memakai field `calon` agar UI tahap 2 tidak berubah.

- [ ] **Step 1: Tulis tes.**
```js
const r = peringkatPT([pt('A',10),pt('B',8),pt('C',8),pt('002002',5)], '002002');
sama([r.total.peringkat, r.total.dari, r.total.nilai], [4, 4, 5]);
sama(peringkatPT([pt('A',10)], '002002').total, { peringkat: null, dari: 1, nilai: 0 });
// cocokkanKeTim: NIM didahulukan walau judul berubah; tanpa nrpKetua cara 'nim' dilewati
```
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0` (termasuk tes calon akun tahap 2).
- [ ] **Step 3: Commit** — `git commit -m "peringkat PT dan pencocokan judul ke tim"`

### Task 6: State, unggah PDF, dan hasil akhir

**Files:** Modify `js/state.js`, `js/ui/unggah.js`, `js/core/agregasi.js`, `js/ui/turunan.js`, `tests/state.test.js`, `tests/agregasi.test.js`.

**Interfaces:**
- Produces: state baru:
  - jenis `pendanaan`, `insentif`, dan `pimnas`, masing-masing `{berkas, rekap, judulKita, grandTotal, peringatan} | null`;
  - `kodePT` (awal `'002002'`), diubah lewat `setelKodePT(kode)`. Mengganti kode PT memerlukan PDF diunggah ulang, karena `judulKita` disaring saat parsing. UI menyampaikan ini.
- Produces: `prosesPdf(namaBerkas, halaman)` di `unggah.js`. Untuk PDF yang tidak dikenali, keluar pesan `"<berkas>": jenis PDF tidak dikenali. Gunakan PDF pengumuman skema pendanaan, skema insentif, atau peserta PIMNAS dari Kemdiktisaintek.`
- Produces: `hitungFunnel` menambah tahap `akun` (label "Akun Simbelmawa", nilai `null`) setelah `calonAkun`. `hasilAkhir(state) -> {kunci: 'didanai'|'insentif'|'pimnas', label, nilai: number|null, dana: number|null}[]`.
- Produces: `turunan(s)` menambah `hasil: {didanai, insentif, pimnas}`. Isinya hasil `cocokkanKeTim` untuk `judulKita` masing-masing, dengan `nrpKetua` dari Laporan Review. TimGabung mendapat boolean `didanai`, `insentif`, dan `pimnas`.

- [ ] **Step 1: Tulis tes.** Isinya: funnel 6 kunci; `hasilAkhir` bernilai null sebelum PDF diunggah; `prosesPdf` dengan fixture Task 4 mengisi state yang tepat; PDF "Hasil Penilaian" ditolak dengan pesan di atas; dan unggah ulang mengganti data, bukan menambah.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Commit** — `git commit -m "state dan unggah PDF pengumuman"`

### Task 7: Halaman Pendanaan & PIMNAS dan pembaruan Ringkasan

**Files:**
- Create: `js/ui/pendanaan.js`
- Modify: `js/ui/ringkasan.js`, `js/ui/liga.js`, `js/main.js`, `index.html`, `tests/ui.test.js`

**Interfaces:**
- Halaman `#pendanaan` (menu "Pendanaan & PIMNAS", di antara Review dan Unggah Data). Bila belum ada PDF, tampil ajakan unggah. Isinya:
  1. Isian **Kode PT** (awal 002002) beserta nama PT yang ditemukan di rekap.
  2. Kartu: Didanai (n judul, dana), Insentif (n, dana), PIMNAS (n), dan peringkat total pendanaan (`#k dari N`).
  3. Tabel **peringkat per bidang** untuk ketiga PDF (Bidang, Judul PT kita, Peringkat, Dari).
  4. Grafik **10 besar PT** per PDF (batang, PT kita disorot), ditambah tabel `teratas`.
  5. Tabel **tim PT kita**: Status (Didanai/Insentif/PIMNAS), Bidang, Judul, Ketua, Departemen (dari pencocokan), Cara cocok. Bisa diunduh ke Excel.
  6. Rincian per departemen dan fakultas: Didanai, Insentif, PIMNAS.
  7. Daftar judul PT kita yang **tidak cocok** dengan tim Liga.
- Ringkasan: funnel 6 tahap, ditambah baris kartu hasil akhir dan grafik batang "Hasil akhir" (Didanai, Insentif, PIMNAS).
- Liga: tabel rincian mendapat kolom Didanai, Insentif, dan PIMNAS.

- [ ] **Step 1: Tulis tes UI.** Isinya: ajakan tanpa PDF; dengan fixture, 4 kartu dan tabel tim berisi baris PT kita; isian kode PT asing menampilkan "tidak ditemukan" tanpa galat; ringkasan menampilkan 6 kartu funnel dan 3 kartu hasil; Liga memiliki kolom `Didanai`.
- [ ] **Step 2: Jalankan tes.** Harapan: gagal. Implementasikan, lalu jalankan lagi. Harapan: `GAGAL: 0`.
- [ ] **Step 3: Verifikasi di browser** dengan fixture: konsol bersih, unduhan Excel tim PT kita berjalan.
- [ ] **Step 4: Commit** — `git commit -m "halaman Pendanaan & PIMNAS"`

### Task 8: Rekonsiliasi PDF asli, dokumen, dan demo

**Files:** Modify `tests/rekonsiliasi.js`, `docs/aturan-2025.md`, spec (§5, §7).

- [ ] **Step 1: Tambahkan pemeriksaan.** Ketiga PDF dibaca dari `/_asli_pdf/<kunci>`. `local/config.json` mendapat `pdf_asli: {pendanaan, insentif, pimnas}` berisi path lengkap tiap file, dan `tools/serve.py` hanya melayani ketiga file itu (daftar izin, bukan seluruh folder Downloads), dengan aturan Host yang sama. Lalu cocokkan dengan `acuan.pdf`:
  - jumlah PT;
  - baris ITS (per bidang, total, dana);
  - grand total (dibandingkan dengan jumlah `rekap`);
  - peringkat total dan per bidang;
  - jumlah `judulKita`;
  - himpunan NIM `judulKita` vs `nimIts`;
  - jumlah tim per departemen untuk yang didanai vs `deptIts`, lewat pencocokan.
- [ ] **Step 2: Jalankan rekonsiliasi.** Harapan: `GAGAL: 0`. Bila ada yang tidak cocok, perbaiki di task pemilik kodenya dengan tes sintetis baru.
- [ ] **Step 3: Perbarui dokumen.** Tambah bagian (g) di `docs/aturan-2025.md`: jenis PDF, cara membaca, peringkat, dan pencocokan. Perbarui spec §5 dan §7.
- [ ] **Step 4: Commit** — `git commit -m "rekonsiliasi PDF pengumuman 2025"`
- [ ] **Step 5: Demo ke pemilik**, lalu tunggu masukan sebelum tahap 4.
