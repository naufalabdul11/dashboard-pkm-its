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
- Yang dipertahankan: baris **pertama** menurut urutan ekspor Data Tim. Sisanya dibuang.
- Judul sama dengan bidang berbeda **tetap dihitung**, tetapi ditandai di laporan pembersihan.

2025: **54** duplikat → **2.169** tim bersih.
Olahan manual membuang 41 (→ 2.182). Seluruh 41 itu ikut terbuang dengan aturan ini.
Tambahannya 13 pasangan yang judulnya hanya beda huruf kapital/spasi, bidangnya sama,
dan ketuanya juga sama — pendaftaran ganda yang terlewat saat olahan manual.
(Keputusan pemilik, 12 Des 2026: pakai aturan ini.)

## (c) Bernilai dan ≥300

- Sumber: ekspor Laporan Review SIM Puspresnas. Untuk 2025 dipakai `RANKING LIGA.xlsx`
  sheet `Data Review PKM` (file yang dipakai untuk perangkingan akun Simbelmawa).
- Hanya tim bersih (lolos aturan a dan b) yang dihitung. Jika satu ID muncul di dua blok, blok pertama yang dipakai.
- **Bernilai** = kolom `Nilai Rata-rata` berupa angka **> 0**. Nilai 0, kosong, atau `#N/A` = belum bernilai
  (umumnya proposal belum diunggah atau belum dinilai).
- **≥300** = bernilai dan `Nilai Rata-rata` ≥ 300 (batas kewajiban PKM, Panduan §4.2).

2025: **2.044** bernilai (125 tim bersih bernilai 0), **1.534** ≥300 (75,0%).

## (d) Selisih dengan angka 2025 yang pernah dilaporkan

Angka lama 2.183 bernilai dan 1.531 ≥300 tidak dapat direproduksi dari file mana pun di folder
olahan manual; kemungkinan dihitung dari ekspor pada waktu yang berbeda. Angka resmi dashboard
memakai aturan di atas. Ringkasan:

| Tahap | Olahan manual 2025 | Dashboard | Sebab selisih |
|---|---|---|---|
| Pendaftar | 2.244 | 2.244 | — |
| Setelah uji coba dibuang | 2.223 | 2.223 | — |
| Setelah duplikat dibuang | 2.182 | 2.169 | 13 pendaftaran ganda beda kapital/spasi (b) |
| Bernilai | 2.183 | 2.044 | definisi nilai > 0 pada tim bersih (c) |
| ≥300 | 1.531 | 1.534 | sumber ekspor berbeda (c) |
