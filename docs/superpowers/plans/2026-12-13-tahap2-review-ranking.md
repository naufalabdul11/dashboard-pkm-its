# Tahap 2: Review, Selisih Nilai, Ranking, dan Calon Akun Simbelmawa — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan halaman Review (progres per dosen, peringatan selisih nilai, ranking per bidang) dan tahap funnel "Calon akun Simbelmawa" dari Excel pengumuman ITS. Angka acuan 2025 dipindah ke file review final `BISMILLAH INI BENAR.xlsx`.

**Architecture:** Melanjutkan MVP (branch `mvp-dashboard-pkm`). Logika baru berupa fungsi murni di `js/core/` (`review.js` diperluas, `ranking.js`, `calonAkun.js`), dites lewat `tests/index.html`. UI baru `js/ui/review.js`. Acuan rekonsiliasi dihitung ulang secara independen oleh `tools/turunkan_aturan.py`.

**Tech Stack:** sama dengan MVP (ES modules tanpa build, SheetJS 0.20.3, ECharts 5.5.1, Python 3.13 + openpyxl).

**Spec:** `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md` (diperbarui di Task 1). Aturan: `docs/aturan-2025.md`.

## Global Constraints

- Semua Global Constraints rencana MVP (`docs/superpowers/plans/2026-12-12-mvp-dashboard-pkm.md`) tetap berlaku: tanpa build, CSP `connect-src 'none'`, tanpa data asli di repo, teks UI bahasa Indonesia, commit diakhiri `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Keputusan pemilik (13 Des 2026): file review final 2025 = `BISMILLAH INI BENAR.xlsx`. Tahap funnel ke-5 = **Calon akun Simbelmawa** dari Excel pengumuman ITS. Angka akun final (311) baru muncul di tahap 4 dari teks tempelan Simbelmawa.
- Funnel menjadi 5 tahap, dengan kunci berurutan: `pendaftar`, `bersih`, `bernilai`, `minimal300`, `calonAkun`.
- Hitungan review hanya untuk **tim bersih**. Penugasan = setiap entri di grup "Review Dosen". **Sudah** = nilai > 0. **Belum** = nilai kosong atau 0.
- **Selisih** sebuah tim = nilai tertinggi − nilai terendah di antara reviewer dosen yang nilainya > 0, hanya bila ada ≥ 2 nilai. Tim **diperingatkan** bila selisih > batas. Batas awal **100** dan bisa diubah pengguna.
- **Ranking per bidang**: tim bersih yang bernilai, diurutkan menurut `nilaiRata` menurun. Nilai sama mendapat peringkat sama (1, 2, 2, 4). Di dalam nilai yang sama, urutan tampilan mengikuti judul (A→Z).
- **Pencocokan calon akun ke tim bersih**, berurutan: (1) `normJudul` + kode bidang; (2) `normJudul` saja; (3) nama ketua (huruf kecil, spasi dirapikan) + kode bidang. Calon yang tidak cocok tetap dihitung dalam tahap funnel, tetapi didaftar sebagai "tidak cocok".
- Angka acuan 2025 yang wajib direproduksi: bernilai **2.044**, ≥300 **1.516**, calon akun **426**. Angka lain (progres dosen, selisih, ranking, calon cocok) diambil dari `local/acuan.json` hasil Task 1.

## Review Focus

- **Tim tanpa reviewer, atau dengan 3–4 reviewer** (2025: 223 tim tanpa reviewer dan 78 tim dengan lebih dari 2 reviewer). Harapannya: tim tanpa reviewer dihitung terpisah, bukan crash. Selisih untuk 3–4 reviewer = nilai tertinggi − terendah. → tes di Task 2.
- **Nama dosen yang sama ditulis sedikit berbeda** (spasi ganda, spasi di ujung). Harapannya: tetap digabung menjadi satu dosen setelah `normTeks`. Beda gelar tidak digabung. → tes di Task 2.
- **Batas selisih diubah ke nilai tidak valid** (kosong, huruf, negatif). Harapannya: kembali ke 100 dan diberi pesan, tanpa daftar kosong yang menyesatkan. → tes di Task 5.
- **File pengumuman calon akun dengan baris judul di atas header, dan sheet "Lampiran 2" berformat lain.** Harapannya: header ditemukan, dan Lampiran 2 diabaikan dengan peringatan yang menyebut namanya. → tes di Task 4.
- **Calon akun diunggah sebelum Data Tim.** Harapannya: tahap calon akun tetap menampilkan jumlah calon, dan pencocokan muncul begitu Data Tim tersedia. → tes di Task 4.

---

## Struktur File

```
js/core/review.js        + progresDosen(), selisihNilai()
js/core/ranking.js       rankingPerBidang()
js/core/calonAkun.js     parseCalonAkun(), cocokkanCalon()
js/core/deteksi.js       + jenis 'calonAkun'
js/core/agregasi.js      hitungFunnel() 5 tahap; rincian() + kolom calonAkun
js/state.js              + jenis 'calonAkun'
js/ui/unggah.js          prosesWorkbook() menangani calonAkun; laporan "calon tidak cocok"
js/ui/ringkasan.js       funnel 5 tahap, kartu ke-5
js/ui/liga.js            kolom "Calon akun" di tabel rincian
js/ui/review.js          halaman #review: progres dosen, selisih, ranking
js/main.js, index.html   rute + tautan navigasi "Review"
tests/fixtures/calonAkun.js, tests/review2.test.js, tests/ranking.test.js, tests/calonAkun.test.js, tests/ui.test.js (+)
tools/turunkan_aturan.py acuan tahap 2
tests/rekonsiliasi.js    + pemeriksaan tahap 2
docs/aturan-2025.md, spec   diperbarui
```

Cara menjalankan tes sama dengan MVP. Unit: `python tools/jalankan_tes.py`. Rekonsiliasi: `python tools/jalankan_tes.py http://127.0.0.1:8000/tests/rekonsiliasi.html`. Keduanya harus diakhiri `GAGAL: 0`.

---

### Task 1: Pindah ke file review final dan acuan tahap 2

**Files:**
- Modify: `tools/turunkan_aturan.py`, `tools/buat_rujukan.py` (sumber nama departemen), `docs/aturan-2025.md`, `docs/superpowers/specs/2026-12-12-dashboard-pkm-its-design.md`

**Interfaces:**
- Produces: `local/acuan.json` dengan kunci MVP, ditambah `tugasReview`, `sudahReview`, `timTanpaReviewer`, `jumlahDosen`, `selisihLebih100`, `peringkat1PerBidang {kode: id}`, `bernilaiPerBidang {kode: n}`, `calonAkun`, `calonCocok {judulBidang, judul, ketuaBidang}`, `calonTakCocok`, `sumber.calon`. Isinya hanya ID dan angka.

- [ ] **Step 1: Ubah `BERKAS_REVIEW` ke `BISMILLAH INI BENAR.xlsx` dan tambahkan perhitungan acuan tahap 2** mengikuti Global Constraints. Baca grup "Review Dosen" lewat pemetaan subjudul, bukan posisi tetap (posisi kolom berbeda antar-file). Calon akun dibaca dari `Data Mentah Pengumuman Calon Penerima Akun Simbelmawa.xlsx`, sheet `Lampiran 1`.
- [ ] **Step 2: Jalankan `python -I tools/turunkan_aturan.py`.** Harapan: `bernilai=2044 minimal300=1516 calonAkun=426`. Tercetak juga angka tahap 2 lainnya beserta perbandingan informatif dengan sheet manual `Auk dah (2)` (LEBIH 823) dan `Rekap Review`.
- [ ] **Step 3: Jalankan `python -I tools/buat_rujukan.py` dengan sumber BENAR.** Harapan: `belum terpetakan: 0`.
- [ ] **Step 4: Perbarui dokumen.** Di `docs/aturan-2025.md`: (c) sumber menjadi BENAR, ≥300 = 1.516 (74,2%), lalu tambah bagian (e) review, selisih, dan ranking, serta (f) calon akun beserta aturan pencocokan. Di spec: funnel di §2 dan §7 menjadi … ≥300 → calon akun → akun Simbelmawa (dari tempelan, tahap 4) → didanai → PIMNAS; sumber "Daftar akun Simbelmawa" di §5 menjadi Excel pengumuman calon akun ITS.
- [ ] **Step 5: Jalankan rekonsiliasi.** Harapan: `GAGAL: 0` dengan angka baru.
- [ ] **Step 6: Commit** — `git commit -m "acuan 2025 dari BISMILLAH INI BENAR dan acuan tahap 2"`

### Task 2: Progres review per dosen dan selisih nilai

**Files:**
- Modify: `js/core/review.js`
- Create: `tests/review2.test.js`

**Interfaces:**
- Consumes: `TimGabung` dari `gabungTim` (`review: TimReview|null`), `normTeks`.
- Produces: `progresDosen(tim: TimGabung[]) -> {dosen: {nama, tugas, sudah, belum, belumUnggah, persen}[], tanpaReviewer: number}`. Nama dosen dikunci dengan `normTeks`. `belumUnggah` = jumlah tugas yang belum dinilai dan `statusUpload !== 'SUDAH'`. `persen` = sudah ÷ tugas × 100, dibulatkan 1 desimal. Urutan: `persen` menaik, lalu `tugas` menurun, lalu nama.
- Produces: `selisihNilai(tim: TimGabung[], batas = 100) -> {id, judul, bidang, nilai: number[], selisih, nilaiRata}[]` berisi hanya tim yang selisihnya > batas, diurutkan menurut selisih menurun.

- [ ] **Step 1: Tulis tes** memakai TimGabung buatan sendiri di dalam file tes (helper `tim(id, reviewer[], status)`).
```js
// dua reviewer, satu belum menilai, satu tim belum unggah, satu tim tanpa reviewer
const p = progresDosen([
  tim('a', [['Dr. A', 500], ['Dr. B', 0]], 'SUDAH'),
  tim('b', [['Dr. A', null], ['Dr.  B ', 380]], 'BELUM'),
  tim('c', [], 'SUDAH'),
]);
sama(p.tanpaReviewer, 1);
sama(p.dosen.map((d) => [d.nama, d.tugas, d.sudah, d.belum, d.belumUnggah, d.persen]),
  [['Dr. A', 2, 1, 1, 1, 50], ['Dr. B', 2, 1, 1, 0, 50]]);
// selisih: hanya nilai > 0; 3 reviewer -> max - min; batas eksklusif
const s = selisihNilai([
  tim('x', [['A', 600], ['B', 450]]), tim('y', [['A', 500], ['B', 400]]),
  tim('z', [['A', 300], ['B', 0], ['C', 520]]), tim('w', [['A', 640]]),
]);
sama(s.map((t) => [t.id, t.selisih]), [['z', 220], ['x', 150]]);
sama(selisihNilai([tim('y', [['A', 500], ['B', 400]])], 99).length, 1);
```
- [ ] **Step 2: Jalankan tes.** Harapan: gagal karena fungsi belum diekspor.
- [ ] **Step 3: Implementasikan kedua fungsi di `js/core/review.js`.**
- [ ] **Step 4: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 5: Commit** — `git commit -m "progres review per dosen dan selisih nilai"`

### Task 3: Ranking per bidang

**Files:**
- Create: `js/core/ranking.js`, `tests/ranking.test.js`

**Interfaces:**
- Consumes: `TimGabung`, `bernilai` (review.js), `BIDANG`.
- Produces: `rankingPerBidang(tim: TimGabung[]) -> {[kode]: {peringkat, id, judul, ketua, departemen, nilaiRata}[]}`. Kuncinya hanya bidang yang punya tim bernilai, dengan urutan kode mengikuti `BIDANG`. `ketua` diambil dari `TimDaftar.ketua`.

- [ ] **Step 1: Tulis tes.**
```js
const r = rankingPerBidang([g('a','KC',500,'Beta'), g('b','KC',600,'Alfa'), g('c','KC',500,'Alfa'),
  g('d','KC',0,'Nol'), g('e','RE',300,'Satu'), g('f',null,700,'Tanpa bidang')]);
sama(Object.keys(r), ['RE', 'KC']);
sama(r.KC.map((t) => [t.peringkat, t.id]), [[1, 'b'], [2, 'c'], [2, 'a']]); // seri -> peringkat sama, urut judul; nilai 0 tidak ikut
sama(r.RE[0].peringkat, 1);
```
- [ ] **Step 2: Jalankan tes.** Harapan: gagal.
- [ ] **Step 3: Implementasikan.** Tim dengan bidang `null` tidak masuk ranking.
- [ ] **Step 4: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 5: Commit** — `git commit -m "ranking per bidang"`

### Task 4: Calon akun Simbelmawa (parser, pencocokan, funnel 5 tahap)

**Files:**
- Create: `js/core/calonAkun.js`, `tests/fixtures/calonAkun.js`, `tests/calonAkun.test.js`
- Modify: `js/core/deteksi.js`, `js/core/agregasi.js`, `js/state.js`, `tests/agregasi.test.js` (funnel 5 tahap)

**Interfaces:**
- Produces: `JENIS.calonAkun = { label: 'Pengumuman calon akun Simbelmawa (ITS)', wajib: ['Bidang PKM', 'Judul PKM', 'Nama Ketua', 'Departemen Ketua'] }`. `deteksiWorkbook` juga mencatat sheet berformat **tak dikenal** di workbook yang sama hanya bila jenisnya `calonAkun`, dengan bunyi: `Sheet "<nama>" tidak dikenali dan diabaikan.`
- Produces: `parseCalonAkun(baris) -> {calon: {no, bidang, bidangAsli, judul, ketua, departemen, pembimbing}[], peringatan}`.
- Produces: `cocokkanCalon(calon, bersih: TimDaftar[]) -> {cocok: {calon, tim, cara: 'judul+bidang'|'judul'|'ketua+bidang'}[], takCocok: calon[]}` sesuai Global Constraints. Satu tim bersih hanya boleh dipakai sekali.
- Produces: `hitungFunnel({mentah, bersih, review, calon})` mengembalikan 5 tahap. `calonAkun.nilai = calon ? calon.length : null`. Parameter `calon` boleh `undefined`.
- Produces: `rincian()` menambah field `calonAkun` per kelompok, yaitu jumlah tim bersih yang cocok dengan calon. Untuk itu `gabungTim(bersih, review, rujukan, calonCocokIds?: Set<string>)` menambah field boolean `calonAkun` pada TimGabung.
- Produces: `state` jenis baru `calonAkun: {berkas, sheet, calon, peringatan} | null`.

- [ ] **Step 1: Buat fixture sintetis.** Isinya: dua baris judul di atas header; 5 calon (2 cocok lewat judul+bidang, 1 lewat judul saja dengan bidang berbeda, 1 lewat ketua+bidang dengan judul diubah, 1 tidak cocok); dan sheet kedua `Lampiran 2` berheader `No, Bidang Asal, Judul, Nama Ketua Tim, Saran Bidang`. Pakai ID dan judul dari `tests/fixtures/dataTim.js`.
- [ ] **Step 2: Tulis tes.**
```js
const d = deteksiWorkbook(fx.workbook);
sama([d.jenis, d.sheet], ['calonAkun', 'Lampiran 1']);
benar(d.peringatan.some((w) => w.includes('Lampiran 2')));
const c = parseCalonAkun(fx.workbook['Lampiran 1']).calon;
sama(c.length, 5);
const m = cocokkanCalon(c, bersih);
sama(m.cocok.map((x) => x.cara), ['judul+bidang', 'judul+bidang', 'judul', 'ketua+bidang']);
sama(m.takCocok.length, 1);
sama(hitungFunnel({ mentah: null, bersih: null, review: null, calon: c }).map((x) => x.nilai), [null, null, null, null, 5]);
sama(hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: null }).length, 5);
```
- [ ] **Step 3: Perbarui `tests/agregasi.test.js` ke 5 tahap** (kunci dan nilai ditambah `calonAkun`/`null`). Jalankan tes. Harapan: gagal.
- [ ] **Step 4: Implementasikan** `calonAkun.js`, perluasan `deteksi.js`, `agregasi.js`, dan `state.js`.
- [ ] **Step 5: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 6: Commit** — `git commit -m "calon akun Simbelmawa: parser, pencocokan, funnel 5 tahap"`

### Task 5: Halaman Review dan pembaruan Unggah, Ringkasan, Liga

**Files:**
- Create: `js/ui/review.js`
- Modify: `js/ui/unggah.js`, `js/ui/ringkasan.js`, `js/ui/liga.js`, `js/main.js`, `index.html`, `tests/ui.test.js`, `tests/state.test.js`

**Interfaces:**
- Consumes: `progresDosen`, `selisihNilai`, `rankingPerBidang`, `cocokkanCalon`, `gabungTim`, `tabel`, `grafik`, `kartu`, `isi`.
- Produces: `parseBatas(teks: string) -> {batas: number, pesan: string|null}` di `js/ui/review.js`: bilangan bulat ≥ 0 diterima; selain itu `{batas: 100, pesan: 'Batas tidak valid, memakai 100.'}`.
- Produces: `prosesWorkbook()` menangani `calonAkun`. Laporan pembersihan di halaman Unggah mendapat bagian "Calon akun yang tidak cocok dengan Data Tim" (No, Bidang, Judul, Ketua).
- Halaman `#review` (tautan navigasi "Review", diletakkan di antara Liga dan Unggah Data). Jika belum ada Laporan Review, tampil ajakan unggah. Isinya:
  1. Kartu: tugas review, sudah, belum, tim tanpa reviewer.
  2. Grafik batang bertumpuk sudah/belum per dosen, ditambah tabel `progresDosen` (kolom: Dosen, Tugas, Sudah, Belum, Belum unggah, % selesai).
  3. "Selisih nilai antar-reviewer": isian batas (awal 100) dan tabel `selisihNilai` (ID, Judul, Bidang, Nilai reviewer — digabung dengan " · " — Selisih, Rata-rata). Mengubah isian langsung menggambar ulang tabel.
  4. "Ranking per bidang": pilihan bidang (`<select>`, awalnya bidang pertama) dan tabel ranking (Peringkat, Judul, Ketua, Departemen, Nilai rata-rata, Calon akun ✓). "Unduh Excel" berisi satu lembar per bidang.
- Ringkasan: kartu ke-5 "Calon akun Simbelmawa" (catatan: `n cocok dengan Data Tim`) dan funnel 5 tahap. Liga: kolom "Calon akun" di ketiga tabel rincian.

- [ ] **Step 1: Tulis tes UI.**
```js
// parseBatas
sama(parseBatas('150'), { batas: 150, pesan: null });
sama(parseBatas('abc').batas, 100); benar(parseBatas('-5').pesan);
// halaman review tanpa data -> ajakan; dengan fixture -> 4 kartu, 3 tabel, select bidang berisi 'PKM Karsa Cipta'
// mengubah input batas ke 0 menambah baris selisih
// ringkasan: 5 kartu; liga: kolom 'Calon akun' ada
// state: prosesWorkbook calon sebelum Data Tim -> kartu ke-5 berisi jumlah calon
```
Tulis setiap baris komentar di atas sebagai `test()` sendiri dengan assersi konkret pada fixture (jumlah kartu, jumlah `table`, isi `option`, jumlah baris `tbody tr` sebelum dan sesudah batas 0).
- [ ] **Step 2: Jalankan tes.** Harapan: gagal.
- [ ] **Step 3: Implementasikan `review.js` dan perubahan UI lain.** Rute baru ditambahkan ke `RUTE` di `main.js`.
- [ ] **Step 4: Jalankan tes.** Harapan: `GAGAL: 0`.
- [ ] **Step 5: Verifikasi di browser dengan fixture.** Pastikan konsol bebas galat dan bebas pelanggaran CSP, mengubah batas langsung memperbarui tabel, dan Unduh Excel ranking berisi satu lembar per bidang (periksa `wb.SheetNames` lewat penyadapan `XLSX.writeFile`).
- [ ] **Step 6: Commit** — `git commit -m "halaman Review dan funnel calon akun"`

### Task 6: Rekonsiliasi tahap 2 dan demo

**Files:**
- Modify: `tests/rekonsiliasi.js`

**Interfaces:**
- Consumes: semua fungsi tahap 2 dan `local/acuan.json` dari Task 1.

- [ ] **Step 1: Tambahkan pemeriksaan.** Pemeriksaannya: `tugasReview`, `sudahReview`, `timTanpaReviewer`, `jumlahDosen`, `selisihLebih100`, `peringkat1PerBidang` (ID tim peringkat 1 per kode; bila seri, himpunan ID peringkat 1), `bernilaiPerBidang`, `calonAkun`, `calonCocok` per cara, dan `calonTakCocok`. Calon dibaca dari `/_asli/1. Fase 1 (Liga PKM ITS)/<acuan.sumber.calon>`.
- [ ] **Step 2: Jalankan rekonsiliasi.** Harapan: `GAGAL: 0`.
- [ ] **Step 3: Jika ada yang tidak cocok, perbaiki di task pemilik kodenya** dengan tes sintetis baru yang mereproduksi kasusnya, lalu ulangi Step 2.
- [ ] **Step 4: Commit** — `git commit -m "rekonsiliasi tahap 2"`
- [ ] **Step 5: Demo ke pemilik.** Muat data asli lewat halaman tes lokal seperti demo MVP, lalu tunjukkan Ringkasan (5 tahap), halaman Review, dan hasil rekonsiliasi. Tunggu masukan sebelum menyusun rencana tahap 3.
