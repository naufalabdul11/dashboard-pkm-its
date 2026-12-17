# Memakai Google Sheets KSN sebagai database bersama

Dashboard tidak pernah mengirim data ke Google. Google Sheets dipakai sebagai **tempat menyimpan database antar-tahun
milik KSN**, dan perpindahan data dilakukan manual lewat berkas Excel. Dengan begitu pengurus berikutnya cukup
membuka satu spreadsheet untuk melihat semua tahun, sementara dashboard tetap berjalan sepenuhnya di browser.

Spreadsheet berisi data pribadi mahasiswa (nama dan NRP). Bagikan hanya ke pengurus KSN yang membutuhkan.

## Menyiapkan spreadsheet (sekali saja)

1. Buat spreadsheet baru di Google Drive KSN, misalnya **Database PKM ITS (KSN)**.
2. Buka **Ekstensi → Apps Script**.
3. Hapus isi `Code.gs`, lalu tempel seluruh isi berkas [`apps-script/ArsipDashboard.gs`](../apps-script/ArsipDashboard.gs).
4. Simpan (ikon disket), lalu kembali ke spreadsheet dan muat ulang halaman.
5. Menu **Dashboard PKM** muncul di bilah menu. Saat pertama kali menjalankannya, Google meminta izin agar skrip
   boleh mengubah spreadsheet ini. Izin itu hanya untuk spreadsheet ini.

## Memasukkan data satu tahun

1. Di dashboard, buka **Unggah data**, muat berkas tahun itu, lalu tekan **Simpan arsip <tahun> (Excel)**.
   Hasilnya berkas `Arsip PKM <tahun>.xlsx`.
2. Di spreadsheet: **File → Impor → Unggah**, pilih berkas arsip, lalu pilih **Sisipkan sheet baru**.
   Muncul sheet seperti `2025_tim`, `2025_anggota`, `2025_pt`.
3. Jalankan **Dashboard PKM → Gabungkan arsip yang diimpor**. Isi sheet impor dipindahkan ke sheet `tim`,
   `anggota`, dan `pt`. Data tahun yang sama diganti seluruhnya, tahun lain tetap. Sheet impor lalu dihapus.

## Memuat database ke dashboard

1. Di spreadsheet: **File → Download → Microsoft Excel (.xlsx)**.
2. Di dashboard, buka **Unggah data** dan seret berkas itu. Semua tahun dimuat ke database.
3. Buka halaman **Database** atau **Perbandingan**.

## Riwayat sebelum dashboard ada

Database manual KSN yang berisi sheet `Pendanaan 2022`, `PIMNAS 2022`, `Pendanaan 2023`, dan seterusnya bisa langsung
diseret ke halaman Unggah data. Setelah dimuat, masukkan ke spreadsheet dengan cara yang sama: simpan database dari
dashboard lalu impor, atau impor langsung berkas database manual itu dan rapikan di spreadsheet.

## Bila ada masalah

- **"kolom arsip tidak sama"**: arsip dibuat oleh versi dashboard yang berbeda dari isi spreadsheet. Pakai dashboard
  versi terbaru untuk membuat ulang arsip.
- **Sheet `meta` ganda** setelah impor: dibersihkan otomatis saat menu Gabungkan dijalankan.
- Skrip ini belum diuji langsung di akun Google KSN. Logika penggabungannya diuji otomatis di
  `tests/appsScript.test.js`. Laporkan bila langkah di atas berbeda dengan tampilan Google Sheets.
