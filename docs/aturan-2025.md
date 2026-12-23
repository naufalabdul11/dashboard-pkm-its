# Aturan Pembersihan dan Penilaian (diturunkan dari data Liga PKM ITS 2025)

Aturan ini diimplementasikan identik di `js/core/` dan `tools/turunkan_aturan.py`.
Dokumen ini hanya berisi aturan dan angka, tanpa data pribadi.

## (a) Entri uji coba

Sebuah tim dianggap uji coba jika **seluruh judulnya** berbentuk kata yang diawali `test`
(tanpa membedakan huruf besar/kecil), diikuti paling banyak 2 kata lain.
Ekspresi reguler: `^\s*test\w*(\s+\w+){0,2}\s*$` (case-insensitive; `\w` hanya huruf/angka ASCII dan garis bawah, sama di JS dan Python).

Contoh yang dibuang: "Testtt", "test upload", "TEST2 part 1", "Test 2".
Contoh yang **tidak** dibuang: "Strip Test Biosensor …" (tidak diawali "test"),
judul panjang yang memuat kata "test" di tengah.

2025: tepat **21** entri, identik dengan sheet `Hapus Test` olahan manual.

## (b) Duplikat judul + bidang

- Judul dinormalisasi: semua spasi, baris baru, dan spasi tak-putus diringkas jadi satu spasi,
  dipangkas di kedua ujung, lalu diubah ke huruf kecil.
- Dua tim adalah duplikat jika judul ternormalisasi **dan** bidang (setelah normalisasi ke kode) sama.
- Yang dipertahankan: baris **pertama yang sudah dinilai** (nilai rata-rata di Laporan Review > 0); bila tidak ada
  yang dinilai atau Laporan Review belum diunggah, baris **pertama** menurut urutan ekspor Data Tim. Sisanya dibuang.
  (Diperbaiki 14 Des 2026: di 2025 ada 16 kelompok duplikat yang nilainya tercatat di baris kedua; dengan aturan
  lama tim itu tampak "belum dinilai". Jumlah tim bersih tidak berubah.)
- Judul sama dengan bidang berbeda **tetap dihitung**, tetapi ditandai di laporan pembersihan.

2025: **54** duplikat → **2.169** tim bersih.
Olahan manual membuang 41 (→ 2.182). Seluruh 41 itu ikut terbuang dengan aturan ini.
Tambahannya 13 pasangan yang judulnya hanya beda huruf kapital/spasi, bidangnya sama,
dan ketuanya juga sama — pendaftaran ganda yang terlewat saat olahan manual.
(Keputusan pemilik, 12 Des 2026: pakai aturan ini.)

## (c) Bernilai dan ≥300

- Sumber: ekspor Laporan Review SIM Puspresnas. Untuk 2025 dipakai `BISMILLAH INI BENAR.xlsx`
  sheet `Data Review PKM` — versi paling lengkap (3.871 nilai reviewer terisi, dibanding 3.792 di
  `RANKING LIGA.xlsx`). Keputusan pemilik, 13 Des 2026.
- Kolom dipetakan dari baris subjudul, bukan posisi tetap (posisi kolom berbeda antar-file).
- Hanya tim bersih (lolos aturan a dan b) yang dihitung. Jika satu ID muncul di dua blok, blok pertama yang dipakai.
- **Bernilai** = kolom `Nilai Rata-rata` berupa angka **> 0**. Nilai 0, kosong, atau `#N/A` = belum bernilai
  (umumnya proposal belum diunggah atau belum dinilai).
- **≥300** = bernilai dan `Nilai Rata-rata` ≥ 300 (batas kewajiban PKM, Panduan §4.2).

2025: **2.060** bernilai (109 tim bersih bernilai 0), **1.530** ≥300 (74,3% dari yang bernilai).

## (c2) Departemen ketua tim Liga

- Departemen ketua (dipakai untuk rincian per departemen/fakultas/HMD di halaman Liga dan Penghargaan) diambil dari
  **4 digit awal NRP** ketua lewat tabel kode prodi (`js/data/kodeNrp.js`), sama seperti aturan (g) untuk PDF.
  Teks departemen dari SIM Puspresnas hanya **cadangan** bila kode NRP belum dipetakan (mis. prodi baru Sains Data).
- Alasan: SIM Puspresnas 2025 mencatat ketua prodi Teknologi Kedokteran sebagai "Departemen Teknik Biomedik" (38 ketua)
  atau "Departemen Kedokteran" (20 ketua). Keputusan pemilik, 14 Des 2026.

2025 (tim bersih): Teknik Biomedik 30, Teknologi Kedokteran 43, Kedokteran 23; dicocokkan dengan skrip Python independen.

Prodi baru 2023–2025 dipetakan ke departemen induk menurut situs resmi ITS (dicek 13 Des 2026):

| Kode NRP | Prodi | Departemen induk |
|---|---|---|
| 2058 | S.Tr. Analitika Logistik Terapan | Statistika Bisnis (Vokasi) |
| 5051 | S1 Inovasi Digital | Sistem Informasi |
| 5052 | S1 Sains Data | Statistika |
| 5053 | S1 Rekayasa Perangkat Lunak | Teknik Informatika |
| 5054 | S1 Rekayasa Kecerdasan Artifisial | Teknik Informatika |
| 5056 | S1 Bisnis Digital | Manajemen Bisnis |
| 5057 | S1 Rekayasa Keselamatan Proses | Teknik Mesin (host) |
| 5059 | S1 Sains Komunikasi | Studi Pembangunan |
| 5060 | S1 Bioteknologi | Biologi |
| 5061 | S1 Teknik Pertambangan | Teknik Geomatika |

Data Tim ringkas 2025: 24 tim bersih tidak memiliki baris ketua sama sekali di ekspor SIM, sehingga departemennya tetap
"Tidak dikenal".

## (d) Selisih dengan angka 2025 yang pernah dilaporkan

Angka lama 2.183 bernilai dan 1.531 ≥300 tidak dapat direproduksi dari file mana pun di folder
olahan manual; kemungkinan dihitung dari ekspor pada waktu yang berbeda. Angka resmi dashboard
memakai aturan di atas. Ringkasan:

| Tahap | Olahan manual 2025 | Dashboard | Sebab selisih |
|---|---|---|---|
| Pendaftar | 2.244 | 2.244 | — |
| Setelah uji coba dibuang | 2.223 | 2.223 | — |
| Setelah duplikat dibuang | 2.182 | 2.169 | 13 pendaftaran ganda beda kapital/spasi (b) |
| Bernilai | 2.183 | 2.060 | definisi nilai > 0 pada tim bersih (c) |
| ≥300 | 1.531 | 1.530 | sumber ekspor berbeda (c) |

## (e) Progres review, selisih nilai, dan ranking

- Dihitung hanya untuk **tim bersih**.
- **Penugasan** = setiap entri di grup "Review Dosen" sebuah tim. **Sudah** = nilainya > 0; **belum** = kosong atau 0.
  "Belum unggah" = penugasan yang belum dinilai pada tim berstatus upload selain `SUDAH`.
- **Selisih** = nilai tertinggi − terendah di antara reviewer dosen yang nilainya > 0 (minimal 2 nilai).
  Diperingatkan bila **> 100** (batas bisa diubah di dashboard).
- **Ranking per bidang**: tim bernilai, urut `Nilai Rata-rata` menurun; nilai sama = peringkat sama (1, 2, 2, 4).

2025: 4.197 penugasan, 3.852 sudah dinilai, 54 dosen, 109 tim bersih tanpa reviewer,
927 tim dengan selisih > 100. (Sheet manual `Auk dah (2)` mencatat 823 "LEBIH" dari snapshot dan
cakupan yang berbeda — semua tim, hanya dua reviewer pertama.)

## (f) Calon akun Simbelmawa

- Sumber: Excel pengumuman ITS "calon penerima akun Simbelmawa" (sheet berheader
  `Bidang PKM, Judul PKM, Nama Ketua, Departemen Ketua`). Sheet berformat lain (mis. "Lampiran 2",
  saran pindah bidang) diabaikan dengan peringatan.
- Tahap funnel "Calon akun" = jumlah baris calon (yang judulnya terisi).
- Pencocokan ke tim bersih, berurutan: (1) judul ternormalisasi + kode bidang, (2) judul saja,
  (3) nama ketua + kode bidang (hanya bila nama ketua terisi). Setiap cara dijalankan untuk semua calon
  sebelum cara berikutnya. Satu tim hanya dipakai sekali. Yang tidak cocok tetap dihitung dan didaftar.
- Angka akun final (311 pada 2025) datang dari teks tempelan Simbelmawa (tahap 4).

2025: **426** calon; 415 cocok lewat judul + bidang, 10 lewat ketua + bidang, 1 tidak cocok.

## (g) PDF pengumuman Kemdiktisaintek (pendanaan, insentif, PIMNAS)

- **Jenis PDF** dikenali dari teksnya: "Daftar Rekap Perguruan Tinggi" + "Skema Pendanaan" / "Skema Insentif",
  atau "Daftar Perguruan Tinggi Peserta PIMNAS". PDF lain (mis. "Hasil Penilaian") ditolak dengan pesan.
- **Membaca tabel**: teks PDF dikelompokkan per baris; isi sel yang terbungkus di atas/bawah baris bernomor
  diberikan ke baris bernomor terdekat; baris "… Total" (subtotal) dipisah dan tidak masuk data. Batas kolom =
  posisi kata header + geseran per jenis lampiran (angka rata kanan, sel PIMNAS rata tengah).
- **Data pribadi**: dari daftar judul hanya baris milik PT kita (awal: kode 002002, ITS) yang disimpan.
- **Peringkat**: jumlah judul menurun; nilai sama = peringkat sama (1, 2, 2, 4); total dan per bidang,
  per bidang hanya di antara PT yang punya judul di bidang itu.
- **Pencocokan judul PT kita ke tim Liga**, berurutan (tiap cara untuk semua judul dulu, satu tim sekali):
  NIM ketua di PDF = NRP ketua Liga → NIM ketua di PDF = NRP anggota Liga (ketua berganti) → judul + bidang →
  judul → nama ketua + bidang.
- **Departemen untuk Didanai/Insentif/PIMNAS** = departemen **ketua saat pengumuman**, dari 4 digit awal NIM
  ketua di PDF lewat tabel kode prodi (`js/data/kodeNrp.js`); bila tak bisa, departemen ketua tim Liga yang cocok;
  selain itu "Tidak dikenal". (SIM Puspresnas 2025 mencatat 2 ketua prodi Teknologi Kedokteran sebagai
  "Teknik Biomedik"; kode NRP-nya 5049 = Teknologi Kedokteran.) Prodi baru yang induk departemennya belum
  diketahui (mis. Sains Data, Bisnis Digital) dibiarkan "Tidak dikenal" sampai diisi di `js/data/rujukan.js`.

2025 (cocok dengan olahan manual):

| PDF | PT di rekap | ITS | Peringkat ITS | Cocok ke tim Liga |
|---|---|---|---|---|
| Skema pendanaan | 357 (1.590 judul, Rp11.195.000.000) | 44 judul, Rp320.060.000 | 3 dari 357 | 42 (NIM 39, NIM anggota 3) |
| Skema insentif | 162 | 13 (AI 8, GFT 5), Rp19.500.000 | 2 dari 162 | 11 |
| Peserta PIMNAS 38 | 170 | 12 | — | 12 (NIM 10, NIM anggota 2) |

Satu baris insentif ITS di PDF resmi tidak mencantumkan NIM ketua.

## (h) Tempelan Simbelmawa

- **Cara mengambil:** di Simbelmawa seleksi baris tabel (daftar usulan per bidang, atau halaman pelaporan),
  Ctrl+C, lalu tempel di kotak "Tempel dari Simbelmawa" (halaman Unggah Data). Tidak ada login otomatis atau scraping.
- Kotak tempel membaca **HTML clipboard** lebih dulu (sel Pengusul "NAMA - NIM" + prodi tetap utuh); teks biasa
  sebagai cadangan: baris tim diawali nomor ("1."), baris lanjutan disambung ke tim sebelumnya.
- **Jenis:** usulan (kolom Isian identitas + Status Submit) atau pelaporan (Validasi Dosen Pendamping / Laporan + Skema).
- **Tahap usulan:** isian lengkap ("Isian identitas sudah lengkap") → Sudah Submit → Disetujui dosen →
  Disetujui pimpinan. Kekurangan ("1. Harap melengkapi …") ditampilkan per tim.
- **Penggabungan:** tempelan per bidang ditambahkan; tim yang sama (NIM ketua, atau judul + bidang) diganti versi terbaru.
- **Funnel "Akun Simbelmawa"** = jumlah tim di tempelan daftar usulan. 2025: **310** (catatan internal KSN 311:
  satu tim punya akun tetapi tidak tercatat mendaftarkan judul).
- **Departemen** di halaman Simbelmawa: dari nama prodi di sel Pengusul; cadangan 4 digit awal NIM.

2025 (tempelan disimulasikan dari salinan manual, HTML maupun teks biasa): 310 tim (PI 24, K 29, PM 23, KC 41,
AI 30, GFT 40, KI 20, RE 60, RSH 24, VGK 19) seluruhnya lengkap, submit, dan disetujui; snapshot tengah proses
40 tim (1 submit, 15 isian lengkap); validasi laporan akhir 177 tim (145 disetujui, 32 belum).

## (i) Penghargaan Liga

Rumus mengikuti Panduan Liga PKM ITS 2025 §3.4 (keputusan pemilik, 12 Des 2026). HMD sebuah tim = HMD departemen
ketuanya: ketua saat Liga untuk proposal Liga dan proposal ber-akun; ketua di PDF pengumuman (lewat NIM) untuk tim
didanai dan insentif.

- **"Mendapat pendanaan"** = tim skema pendanaan **dan** skema insentif. Dipakai untuk Juara Umum dan Mahasiswa
  Terbanyak, mengikuti penetapan 2025 (judul sheet manual: "tim terbanyak mendapatkan pendanaan keseluruhan").
  Hanya dengan tafsiran ini Juara Umum 2025 (Teknik Elektro: 5 didanai + 3 insentif = 8, Kimia 7) terulang.
- **Juara Umum**: jumlah tim mendapat pendanaan per HMD; seri dipecah akumulasi nilai Liga.
- **Tim terbanyak per skema**: 8 skema pendanaan (panduan). Seri → peringkat sama; panduan tidak menyebut pemecahnya.
- **Mahasiswa terbanyak**: ketua + anggota (susunan tim saat Liga) dihitung ke HMD departemen masing-masing (NRP).
- **Terkontributif**: skor = [0,4 × (kuantitas ÷ kuantitas tertinggi) + 0,6 × kualitas] × 100; kuantitas = proposal
  ber-akun ÷ mahasiswa aktif; kualitas = total nilai Liga ÷ (700 × proposal ber-akun yang bernilai). Contoh panduan
  dihitung presisi penuh = 73,65 (panduan menulis 73,6 karena membulatkan langkah antara).
- **Terprogresif**: Σ bobot (15/20/20/10/10/25) × capaian 0–1; capaian > 1 dibatasi 1 dan diperingatkan.
  Poin 3 = proposal ber-akun ÷ proposal Liga (panduan), poin 4 = mahasiswa unik di tim Liga ÷ mahasiswa aktif.
- **Medali**: tim didanai + insentif; total = nilai Liga + "Total Nilai" PDF Hasil Penilaian Simbelmawa (NIM ketua).
- **Data HMD** (mahasiswa aktif, pengurus, database, nilai poin 1–2) dari templat dashboard atau ekspor Google Form.

2025 dicocokkan (`tests/rekonsiliasi.html`):

| Kategori | Dashboard | 2025 | Keterangan |
|---|---|---|---|
| Juara Umum | HIMATEKTRO | Teknik Elektro | cocok |
| Mahasiswa terbanyak | HIMKA 33, HMTF 30, HIMATEKTRO 27 | HIMKA, HIMATEKTRO, HMTF | tiga HMD sama; urutan 2–3 beda karena anggota diambil dari susunan saat Liga |
| Tim terbanyak PKM-K | HMSI; HIMAIDE = HIMATEKK (seri) | HMSI, HIMATEKK, HIMAIDE | cocok; 2025 memecah seri dengan cara yang tidak tercatat |
| Medali (bahan manual sheet `Tim`) | = `Rekap All` di 10 skema | | perunggu PI 2025 bukan tim didanai/insentif di sheet `Tim` |
| Medali (data dashboard) | sama di 2 dari 10 skema | | "Nilai Dosen ITS" 2025 sebagian tim berbeda dari rata-rata nilai Liga di file review final |
| Terkontributif | data dashboard: HIMATEKINS, HMTK, HMTF; bahan manual dengan rumus panduan: HIMATEKINS, HMTK, HIMKA | HMTI, HMDS, HMDM (cara 2025) | cara 2025 tidak membagi kuantitas tertinggi |
| Terprogresif | data dashboard: HMTL, HIMATEKK, HIMATEKLA (= bahan manual dengan rumus panduan) | Himatekk, HMTL, HMTB (cara 2025) | cara 2025 tanpa bobot; poin 3 memakai jumlah mahasiswa |

Proposal ber-akun per HMD sama dengan sheet `Rank HMD Terkontributif` untuk 13 dari 21 HMD (setelah aturan (c2)).
Selisih terbesar HIMASTA/HIMADATA (3/7 dan 7/3: tertukar di olahan manual; teks SIM dan kode NRP sama-sama menunjukkan
pembagian dashboard); sisanya selisih 1–2 proposal. Sheet `Juara Umum` tidak lengkap (240 proposal) sehingga tidak dipakai sebagai pembanding.

## (j) Ekspor SIM format terbaru dan tempelan Simbelmawa 2026

Ditemukan saat eksplorasi 13 Des 2026 (lihat `docs/superpowers/specs/2026-12-13-pengembangan-lanjutan-design.md`).

- **Unduh Data Tim** (`daftar-summary-pkm_<tanggal>.xlsx`, sheet "Data Tim PKM"): bertingkat, **satu baris per tim berisi
  ketua dan pembimbing** (anggota lain tidak ikut), **tanpa kolom tahun atau tahapan**. Ekspor mengikuti Filter Kompetisi
  di SIM: pilih tahun dulu, karena tanpa filter isinya semua tahun dan dashboard memberi peringatan bila > 3.500 tim.
  Pembersihan (a) dan (b) berlaku sama. Departemen ketua dihitung dari NRP (c2).
- **Unduh Perangkingan** (`template-rangking-pkm_<tanggal>.xlsx`, sheet "Data Review PKM"): datar, satu baris per tim,
  berisi nilai 2 reviewer dosen dan nilai rata-rata. Ekspor ini wajib difilter tahun + tahapan + pelatihan di SIM. Bila
  dimuat bersama Laporan Review, **nilai dari Perangkingan yang dipakai**, anggota lengkap dari Laporan Review, dan tim
  yang hanya ada di salah satu sumber tetap ikut. Dashboard menyebut jumlah ID yang nilainya berbeda.
- **Tahun dataset:** isian di Unggah Data. Bila kosong, diambil dari kolom Tahapan Data Tim format lama ("LIGA PKM ITS
  2025"); bila tidak ada, tahun berjalan (+1 mulai Oktober).
- **Tempelan Simbelmawa 2026:**
  - Rekap Tahapan (Beranda operator) — angka per bidang;
  - Pelaksanaan Kegiatan — persentase capaian, sisa dana, waktu kegiatan;
  - Pelaporan Kegiatan — status laporan kemajuan/akhir berupa **ikon centang**, sehingga hanya terbaca dari tempelan
    HTML; tempelan teks biasa diberi peringatan;
  - PIMNAS → Registrasi Peserta — keanggotaan, kehadiran, pendamping.

  Bila daftar usulan belum ditempel, funnel "Akun Simbelmawa" memakai total kolom Usulan di Rekap Tahapan.
- **PDF pengumuman** menyimpan daftar judul **semua PT** (data publik). Daftar PT kita dihitung dari kode PT yang sedang
  aktif, jadi mengganti kode PT tidak perlu unggah ulang.
- **Fakultas** ditampilkan dengan nama lengkap dan julukannya; FKK menjadi **MEDICS**.

2025 (dicocokkan dengan skrip Python independen):

| Ekspor | Hasil |
|---|---|
| Perangkingan (LIGA PKM ITS 2025, pelatihan Upload Proposal) | 1.644 tim; 1.453 bernilai; 935 ≥300; nilai sama dengan BISMILLAH INI BENAR untuk 1.469 dari 1.640 ID yang ada di keduanya |
| Data Tim ringkas (filter PKM 2025) | 2.303 tim (SUDAH 2.095, BELUM 208), mencakup semua 2.244 ID Data Tim format lama |
| PDF pengumuman | daftar judul semua PT = jumlah rekap (pendanaan 1.590) |

## (k) Database antar-tahun dan riwayat 2022–2024 (tahap 8)

- **Arsip tahunan** berisi tabel `tim` (satu baris per tim, tahap yang dicapai bernilai ya/tidak/kosong), `anggota`
  (urutan 1 = ketua), dan `pt` (rekap per perguruan tinggi dari PDF pengumuman). Kosong berarti data tahap itu tidak
  dimuat tahun itu, bukan "tidak lolos".
- Tim di PDF pengumuman yang tidak cocok dengan tim Liga tetap masuk arsip dengan ID `P-<NIM ketua>` dan sumber
  `pengumuman`.
- **Riwayat dari database manual KSN** (`Database Pendanaan & PIMNAS 3 Tahun Terakhir.xlsx`): tim = baris yang kolom
  Judul-nya terisi; baris berikutnya anggota. Bidang AI dan GFT di sheet Pendanaan dihitung skema insentif. Tim PIMNAS
  digabung ke tim pendanaan tahun yang sama lewat judul (huruf kecil, spasi dirapikan) atau NRP ketua.
- Hasil (dicocokkan otomatis dengan hitungan Python terpisah):

  | Tahun | Didanai | Insentif | PIMNAS |
  |---|---|---|---|
  | 2022 | 59 | 0 | 30 |
  | 2023 | 172 | 33 | 35 |
  | 2024 | 147 | 0 | 44 |

- Lima tim PIMNAS 2022–2024 tidak ditemukan di sheet Pendanaan tahun yang sama (judul berubah, atau tim skema insentif
  yang tidak tercatat di sheet Pendanaan). Tim itu tetap dihitung PIMNAS dengan status pendanaan "tidak", dan dashboard
  menampilkan peringatan saat mengimpor.
- Ekspor "Unduh Data Tim" SIM dengan filter tahun: PKM 2024 = 2.654 tim (2.491 setelah pembersihan), PKM 2026 =
  1.790 tim (1.696 setelah pembersihan).

## (l) Awarding PIMNAS, strategi, dan pelaksanaan (tahap 9)

- **Skor PT** = 0,8 × (3·Emas + 2·Perak + 1·Perunggu) presentasi + 0,2 × (3·Emas + 2·Perak + 1·Perunggu) poster.
  Favorit tidak dihitung (keputusan pemilik). Rumus ini sama dengan sheet `REAL TIME RANKING` template KSN PIMNAS 38;
  dicocokkan otomatis: 20 + 20 kelas, peringkat 1 Universitas Hasanuddin 32,4, ITS 11,4 (peringkat 5).
- Sheet `Sheet6` template memuat rumus keliru (`C23*C2` seharusnya `2*C2`; kolom Perak/Perunggu poster mengambil
  kolom Emas). Dashboard tidak memakai sheet itu.
- Di template, kelas GFT presentasi tertulis "2" walau hanya satu kelas; dashboard mengikuti isi template apa adanya.
- **Kelas PIMNAS 38**: RE 5, RSH 3, K 3, PM 3, KC 2, PI 1, KI 1, VGK 1, GFT 1 (presentasi dan poster).
- **Rekap prestasi PIMNAS 37 (2024)**: ITS 17 tim; presentasi 3 Emas, 2 Perak, 2 Perunggu; poster 3 Emas, 5 Perak,
  1 Perunggu. Tahun dibaca dari nama berkas.
- **Strategi**: perbandingan per bidang dari rekap per PT di PDF pengumuman; daftar judul dari lampiran judul. NIM
  mahasiswa PT lain tidak ditampilkan.
- **Pelaksanaan**: tim dengan capaian di bawah batas (awal 50%, bisa diubah 0–100); departemen dari prodi/NIM
  pengusul di tempelan Simbelmawa.

## (m) Data nasional 2018–2026 (tahap 13)

- **Sumber**: 35 PDF pengumuman resmi Kemdiktisaintek (Simbelmawa dan Pusat Prestasi Nasional), yaitu pendanaan, insentif, peserta PIMNAS,
  dan SK pemenang PIMNAS 2021–2022, ditambah rekap awarding KSN (Excel) untuk medali 2025 dan rekap medali di `data/sumber/` untuk 2020, 2023, 2024, dan 2026. Daftar dan tautannya ada di
  `tools/spek_nasional.py` dan di kaki halaman `nasional.html`.
- **Yang disimpan** (`data/nasional.js`): hanya angka per perguruan tinggi (total, per bidang, dana), kode PT, dan nama PT.
  Daftar tim (PIMNAS, SK pemenang) dihitung per PT lalu dibuang: tidak ada nama mahasiswa atau judul. Halaman memeriksa
  berkas dengan `periksaNasional` sebelum menampilkannya.
- **Kode PT yang berganti** (pemekaran wilayah LLDIKTI, menjadi PTN): 17 kampus punya dua kode di dokumen antartahun,
  misalnya Universitas Muhammadiyah Riau 101018 → 171018. Kampus dengan nama yang sama disatukan ke kode terbarunya, jadi
  riwayatnya utuh. Total judul tidak berubah. Pendanaan 2018 menjadi 429 PT (bukan 430 baris) karena Universitas
  Singaperbangsa Karawang tercantum dengan dua kode di surat itu. STIKES Hang Tuah Surabaya dan Pekanbaru tetap terpisah.
- **Kecocokan**: setiap kolom rekap wajib sama dengan Grand Total di PDF-nya. Kolom yang tidak terbaca di baris Grand Total
  juga menghentikan skrip, kecuali dikecualikan di spek (`tanpa_total_kolom`). Kolom yang dikecualikan wajib berjumlah
  sama dengan kolom Total di setiap baris PT (Insentif Vokasi 2024 hanya mencantumkan Grand Total gabungan).
- **Hitung ulang per PT** (23 Desember 2026): baris daftar judul di PDF dihitung ulang tanpa memakai tabel rekapnya, lalu
  dibandingkan per PT. Hasilnya sama untuk semua PT: pendanaan 2018 dan 2020–2026 (26.625 baris), insentif 2018 dan 2020–2026
  (3.920), peserta PIMNAS 2019–2021, 2025, dan 2026 (2.660). Yang tidak bisa dihitung ulang: pendanaan 2019 (PDF hanya memuat
  rekap) dan peserta PIMNAS 2022–2024 (angkanya memang dihitung langsung dari daftar tim, tanpa rekap pembanding).
- **Bidang lama**: PKM-M → PM, PKM-PE → RE, PKM-PSH → RSH, PKM-T → PI; PKM-GT dan PKM-GFK (2020–2021) dihitung sebagai GFT
  dan dicatat di catatan tahun itu.
- **Dikti dan Vokasi digabung per tahun.** Pendanaan Vokasi 2022–2024 dibaca dari tabel "Rekapitulasi per skema" (rincian
  bidang per PT; 2023 dan 2024 juga dana). Bila suatu dokumen hanya mencantumkan total per PT, judul itu masuk total PT
  tetapi tidak masuk total per bidang (ditandai di halaman).
- **Pendanaan Vokasi 2023** (surat 0598/D4/KM.01.00/2023) tidak lagi tersedia di Simbelmawa; diambil dari salinan yang
  diunggah Politeknik Negeri Sriwijaya. Angkanya cocok dengan Grand Total surat itu (403 judul, Rp2.783.355.000).
- **PT tanpa kode** di dokumen lama dicocokkan lewat nama baku dan alias ke kode dari tahun lain. Yang tetap tidak cocok
  disimpan dengan kunci `NAMA:<nama resmi>`. Potongan nama yang generik ("Universitas", "Negeri") tidak pernah ditebak.
- **Medali**: "Juara 1/2/3" di SK = Emas/Perak/Perunggu; skor sama dengan Awarding (bagian l). Tiap kategori wajib berjumlah
  emas = perak = perunggu (medali yang nama PT-nya tidak terbaca ikut dihitung dan dicatat); bila timpang, skrip berhenti.
  Di SK 2021 sel nama PT terpusat pada nomor juara, jadi baris-baris kolom PT digabung per sel lalu dipasangkan dengan nomor terdekat.
- **Pencocokan nama tanpa kode** lewat potongan atau gabungan nama ditulis ke `local/cocok-nama-pt.txt` untuk ditinjau.
- **Dana**: pendanaan Vokasi 2022 tidak mencantumkan dana per PT, jadi kartu dana 2022 diberi label "sebagian".
- **Peringkat juara umum** mengikuti aturan tahun itu, bukan satu rumus untuk semua tahun:
  - 2020–2024: nilai = 0,8 × 3 × emas presentasi + 0,2 × 3 × emas poster; bila sama, dilihat perak lalu perunggu (Pedoman PIMNAS
    ke-36 dan ke-37, "Penetapan Juara Umum").
  - 2025: 0,8 × (3E+2P+1B) presentasi + 0,2 × (3E+2P+1B) poster (template awarding KSN).
  - Mulai 2026: capaian emas = 0,85 × emas presentasi + 0,15 × emas poster; bila sama, capaian perak lalu perunggu dengan bobot
    yang sama (Panduan PIMNAS ke-39, 5.3). Peringkat 10 besar hasil hitungan sama persis dengan pengumuman situs resmi PIMNAS 39.
    Halaman Awarding memakai aturan ini untuk isian tahun 2026 ke atas (`js/core/aturanPimnas.js`).
  - Juara umum 2020–2026 cocok dengan daftar resmi "Jejak Peraih Piala Adikarta Kertawidya" di situs PIMNAS 39.
  - Diuji dengan peringkat yang diberitakan: juara umum UGM (2020, 2021, 2023), IPB (2022), Unhas (2024, 2025); ITS 4, 3, 3, 4, 3, 5
    untuk 2020–2025; Unhas ke-7 (2023); Undip ke-4 (2025). Pedoman 2025 belum ditemukan, jadi aturan 2025 disimpulkan dari
    peringkat yang diberitakan.
- **2018–2019** (era Ristekdikti): berkas asli Belmawa sudah tidak tersedia, jadi dibaca dari salinan di situs UMS, UII, Unsrat,
  dan arsip web (UMJ). Pendanaan 2018 4.183 judul/430 PT, insentif 2018 325/111, pendanaan 2019 3.621/550, PIMNAS 2019 460/126:
  semua sama dengan Grand Total di dokumen. Grand Total pendanaan hanya untuk kolom Total; per baris jumlah skema wajib = Total.
  Belum ditemukan: peserta dan medali PIMNAS 2018, insentif dan medali PIMNAS 2019.
- **PKM ITS dalam Angka** (`data/statistik.js`): dibangun `tools/buat_statistik_its.py`. Didanai, insentif, PIMNAS, per bidang,
  medali, dan peringkat dari data nasional; pendaftar, ≥300, akun, dan per fakultas dari berkas internal lokal (hanya jumlah).
  Tim yang fakultasnya tidak dikenali tidak masuk grafik dan jumlahnya ditulis di bawah grafik.
- **Medali 2020, 2023, 2024**: rekap staf KSN saat penganugerahan (arsip Drive KSN), disimpan per kelas di `data/sumber/` (hanya
  nama PT). Hitungan per PT sama dengan tabel peringkat buatan staf; tiga PT yang terlewat di tabel itu (Andalas dan UPI 2020,
  Al-Azhar Indonesia 2024) tetap dihitung. Medali 2024 ITS sama dengan Rekap Prestasi Kontingen PIMNAS 37. Dua sel medali 2020
  (PKM-T kelas 1, perak dan perunggu presentasi) kosong di sumbernya dan tercatat di catatan 2020; Favorit 2020 tidak diimpor.
- **Peserta PIMNAS 2021**: pengumuman 2200/J3/KM.02.13/2021; rekap per PT dicocokkan dengan daftar 735 tim di dokumen yang sama
  (108 PT, tanpa selisih).
- **Medali 2021** (SK resmi) sama dengan rekap staf, kecuali Undip: rekap staf kurang satu emas poster (34 dari 35 kelas); SK yang dipakai.
- **PIMNAS 2026 (ke-39)**: peserta dari pengumuman 3881/DST/B2/DT.01.02/2026 (420 tim, 100 PT); medali dari situs resmi PIMNAS 39,
  disimpan per kelas di `data/sumber/` tanpa nama orang. Mulai tahun ini ada tiga Favorit per kelas.
- **Belum ada data**: dana pendanaan 2026 (PDF tidak mencantumkan).
- **Acuan**: 2025 = 1.590 judul didanai dari 357 PT, ITS 44 (peringkat 3); insentif ITS 13; PIMNAS ITS 12; medali
  Unhas 32,4 dan ITS 11,4. Peserta PIMNAS ITS: 33 (2020), 30 (2022), 35 (2023), 44 (2024). Diuji di `tests/nasionalData.test.js`.
