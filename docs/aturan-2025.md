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

- Sumber: ekspor Laporan Review SIM Puspresnas. Untuk 2025 dipakai `BISMILLAH INI BENAR.xlsx`
  sheet `Data Review PKM` — versi paling lengkap (3.871 nilai reviewer terisi, dibanding 3.792 di
  `RANKING LIGA.xlsx`). Keputusan pemilik, 13 Des 2026.
- Kolom dipetakan dari baris subjudul, bukan posisi tetap (posisi kolom berbeda antar-file).
- Hanya tim bersih (lolos aturan a dan b) yang dihitung. Jika satu ID muncul di dua blok, blok pertama yang dipakai.
- **Bernilai** = kolom `Nilai Rata-rata` berupa angka **> 0**. Nilai 0, kosong, atau `#N/A` = belum bernilai
  (umumnya proposal belum diunggah atau belum dinilai).
- **≥300** = bernilai dan `Nilai Rata-rata` ≥ 300 (batas kewajiban PKM, Panduan §4.2).

2025: **2.044** bernilai (125 tim bersih bernilai 0), **1.516** ≥300 (74,2% dari yang bernilai).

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
| ≥300 | 1.531 | 1.516 | sumber ekspor berbeda (c) |

## (e) Progres review, selisih nilai, dan ranking

- Dihitung hanya untuk **tim bersih**.
- **Penugasan** = setiap entri di grup "Review Dosen" sebuah tim. **Sudah** = nilainya > 0; **belum** = kosong atau 0.
  "Belum unggah" = penugasan yang belum dinilai pada tim berstatus upload selain `SUDAH`.
- **Selisih** = nilai tertinggi − terendah di antara reviewer dosen yang nilainya > 0 (minimal 2 nilai).
  Diperingatkan bila **> 100** (batas bisa diubah di dashboard).
- **Ranking per bidang**: tim bernilai, urut `Nilai Rata-rata` menurun; nilai sama = peringkat sama (1, 2, 2, 4).

2025: 4.163 penugasan, 3.826 sudah dinilai, 54 dosen, 125 tim bersih tanpa reviewer,
922 tim dengan selisih > 100. (Sheet manual `Auk dah (2)` mencatat 823 "LEBIH" dari snapshot dan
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
