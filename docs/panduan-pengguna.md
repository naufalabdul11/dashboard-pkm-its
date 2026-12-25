# Panduan Pengguna — Dashboard PKM ITS

Panduan ini untuk pengurus KSN ITS. Tidak perlu pengetahuan pemrograman: cukup buka situs dashboard di Chrome atau Edge.

## Sebelum mulai

- **Privasi.** File yang Anda pilih **tidak diunggah ke server**. Semuanya diolah di browser Anda dan hilang saat tab
  ditutup. Karena itu, simpan sendiri hasil unduhan (Excel, PNG, PDF) yang ingin dipakai lagi.
- **Mencoba dulu.** Klik **Muat data contoh** di halaman Ringkasan atau Tentang. Data contoh sepenuhnya buatan, dan selama
  aktif ada spanduk kuning "DATA CONTOH". Klik **Hapus data contoh** sebelum memakai data asli.
- **Satu file per jenis.** Mengunggah file sejenis lagi akan **mengganti** data sebelumnya, tidak menambah. Pengecualiannya
  tempelan Simbelmawa (ditambahkan per bidang) dan PDF Hasil Penilaian tahun yang sama (digabung).

## Alur per tahap PKM

### 1. Liga PKM ITS (Januari–Februari)

1. Dari **SIM Puspresnas ITS** (akun admin), unduh tiga ekspor Excel. **Pilih dulu Filter Kompetisi tahun yang
   diinginkan**, karena ekspor tidak mencantumkan tahun:
   - menu **Daftar Tim PKM → Unduh Data Tim** (daftar tim, ketua, pembimbing);
   - menu **Daftar Berkas Tim → Unduh Perangkingan** (nilai 2 reviewer per tim; wajib pilih tahun, tahapan kompetisi
     "LIGA PKM ITS <tahun>", dan tahapan pelatihan "Upload Proposal");
   - menu **Alokasi Reviewer → Unduh Laporan Berkas** (Laporan Review: anggota tim lengkap dan semua reviewer).

   Lalu isi **Tahun data** di halaman Unggah Data bila belum tepat.
   Nama menu bisa berubah antar-tahun. Yang penting, file Data Tim berkolom *ID Tim, Judul Luaran, Nama Ketua, Bidang
   Kompetisi, …* dan Laporan Review berisi blok tim dengan kolom Mahasiswa, Dosen, Review Dosen, dan Nilai Rata-rata.
2. Buka **Unggah Data**, lalu seret kedua file ke kotak unggah. Jenis file dikenali otomatis.
3. Baca **Laporan Pembersihan**. Dashboard membuang entri uji coba (judul seperti "test", "Testtt") dan pendaftaran ganda
   (judul dan bidang sama, tanpa memperhatikan huruf besar dan spasi). Dari pendaftaran ganda, yang disimpan adalah yang
   sudah dinilai. Semua yang dibuang didaftar beserta alasannya.
4. Pantau halaman **Review**:
   - progres per dosen (sudah dan belum dinilai);
   - daftar proposal yang belum dinilai;
   - peringatan **selisih nilai** antar-reviewer. Batas awalnya 100 dan bisa diubah.
5. Halaman **Liga** menampilkan jumlah per bidang, departemen, dan fakultas, persentase ≥300, serta ranking per bidang.
   Departemen tim mengikuti **ketua tim**, dan ditentukan dari 4 digit awal NRP-nya.

### 2. Akun Simbelmawa

1. Unggah Excel **pengumuman calon penerima akun Simbelmawa** dari panitia Liga. Tahap "Calon akun" di funnel akan terisi.
2. Di **Simbelmawa** (akun operator PT), salin tabel dari halaman berikut — seleksi seluruh tabel dengan mouse, tekan
   **Ctrl+C**:
   - **Beranda** → Rekap Tahapan (ringkasan per bidang dan kuota);
   - **Usulan Baru → Identitas Usulan**, per bidang (ubah "Per Halaman" agar semua tim tampil);
   - **Usulan Didanai → Pelaksanaan Kegiatan** dan **Pelaporan Kegiatan** (setelah pendanaan);
   - **PIMNAS → Registrasi Peserta** (menjelang PIMNAS).
3. Di **Unggah Data**, klik kotak **Tempel dari Simbelmawa** dan tekan **Ctrl+V**. Ulangi untuk setiap bidang. Tim yang
   sama tidak digandakan.
4. Di halaman **Simbelmawa**, isi **tenggat** untuk melihat sisa waktu dan daftar tim yang tertinggal beserta kekurangannya
   (misalnya "Harap melengkapi luaran").
5. Untuk memantau laporan kemajuan atau akhir, salin tabel dari menu **Pelaporan Kegiatan** dengan cara yang sama.

> Bentuk tabel Simbelmawa bisa berubah. Kalau tempelan ditolak, coba seleksi ulang tabelnya, termasuk baris judul kolom.
> Kalau masih gagal, laporkan ke pengelola repositori.

### 3. Pengumuman pendanaan dan PIMNAS

1. Unduh PDF pengumuman resmi Kemdiktisaintek: **skema pendanaan**, **skema insentif**, dan **peserta PIMNAS**.
2. Seret PDF ke **Unggah Data**. Dari daftar judul se-Indonesia, hanya baris ITS (kode PT 002002) yang disimpan.
3. Halaman **Pendanaan & PIMNAS** menampilkan:
   - peringkat ITS secara total dan per bidang;
   - 10 besar perguruan tinggi;
   - daftar tim ITS yang dicocokkan ke tim Liga, lewat NIM ketua, NIM anggota, atau judul.
4. Kalau dashboard memberi peringatan bahwa jumlah tidak sama dengan Grand Total, kemungkinan PDF berubah format. Periksa
   angkanya secara manual.

### 3b. Awarding PIMNAS (di lokasi PIMNAS)

- Buka **Awarding PIMNAS**. Unggah dulu PDF peserta PIMNAS supaya nama perguruan tinggi bisa dipilih dari daftar.
- Saat pengumuman, isi peraih Emas, Perak, Perunggu, dan Favorit setiap kelas (presentasi dan poster). Nama boleh
  diketik singkat (UGM, ITS, UNAIR): dashboard menyeragamkannya. Bila peraihnya ITS, pilih timnya.
- Peringkat mengikuti aturan juara umum tahun yang dipilih: 2025 memakai skor 3-2-1 (presentasi 80%, poster 20%); mulai 2026 emas dulu
  (presentasi 85%, poster 15%), lalu perak dan perunggu. Pastikan tahun data benar, dan cocokkan dengan pedoman PIMNAS yang berlaku.
  Favorit dicatat, tidak masuk skor. Peringkat diperbarui setiap kali satu kotak selesai diisi.
- Isian tersimpan otomatis di browser yang dipakai (per tahun), jadi tidak hilang bila tab tertutup. Isian hanya ada
  di satu browser: bagikan hasilnya dengan **Unduh Excel**, atau impor template Excel dari rekan.
- Jumlah kelas per bidang bisa diubah bila PIMNAS tahun itu berbeda dari PIMNAS 38.
- Rekap prestasi kontingen tahun lalu (Excel berkolom "Bidang dan Kelas" … "Juara") bisa diseret ke Unggah data;
  medalinya masuk database dan tampil di Perbandingan.

### 4. Penghargaan Liga

1. Di halaman **Penghargaan**, klik **Unduh templat Data HMD**. Isi untuk setiap HMD: mahasiswa aktif, total pengurus,
   pengurus yang ikut PKM, database PKM (Ya/Tidak), dan **nilai poin 1–2** dari panitia (0–1). Lalu unggah kembali.
   Ekspor Google Form "Pengumpulan Data HMD" juga bisa diunggah langsung; angka yang meragukan ditandai "perlu dicek".
2. Unggah PDF **Hasil Penilaian** Simbelmawa untuk nilai juri nasional, yang dipakai di kategori medali.
3. Periksa daftar **Kelengkapan bahan** (✓/✗) di bagian atas. Setiap kategori menampilkan juara 1–3, tabel lengkap, dan
   langkah hitung per HMD. Rumusnya mengikuti Panduan Liga PKM ITS (lihat [aturan-2025.md](aturan-2025.md) bagian i).

### 5. Laporan

- **Unduh Excel** di setiap tabel dan **Unduh PNG** di setiap grafik. Halaman PKM ITS dan PKM Nasional juga punya
  **Unduh Excel** di sebelah pilihan tahun: PKM ITS berisi semua tahun, PKM Nasional berisi tahun yang sedang dipilih.
- ID tim yang panjang diringkas di layar. Arahkan kursor untuk melihat ID utuh; berkas Excel selalu memuat ID utuh.
- **Unduh ringkasan PDF** di halaman Ringkasan membuka dialog cetak. Pilih printer **Simpan sebagai PDF**. Ringkasannya
  muat dalam satu halaman A4.

### 6. Database antar-tahun

- Di akhir setiap tahun, buka **Unggah data** dan tekan **Simpan arsip <tahun> (Excel)**. Simpan berkasnya di
  penyimpanan internal KSN: berkas ini berisi nama dan NRP anggota tim.
- Tekan **Masukkan <tahun> ke database** untuk membandingkannya dengan tahun lain. Arsip tahun lalu dan database manual
  KSN (sheet `Pendanaan 2023`, `PIMNAS 2023`, ...) cukup diseret ke halaman Unggah data.
- Halaman **Database** menampilkan semua tim dari semua tahun. Saring per tahun, bidang, fakultas, atau tahap
  (misalnya semua tim yang lolos PIMNAS), cari judul atau nama anggota, lalu unduh hasilnya ke Excel.
- Halaman **Perbandingan** menampilkan jumlah tim per tahap dari tahun ke tahun. Tanda "—" berarti data tahap itu
  tidak ada untuk tahun tersebut.
- **Simpan di laptop ini** (halaman Database) menyimpan database di browser laptop Anda, sehingga tidak perlu diunggah
  ulang setiap membuka dashboard. Mati secara bawaan. Jangan nyalakan di komputer bersama. Tombol **Hapus semua data
  tersimpan** menghapusnya.
- Untuk database bersama pengurus, pakai Google Sheets KSN: lihat [google-sheets.md](google-sheets.md).

### 7. Menerbitkan statistik untuk mahasiswa

- Halaman publik **PKM ITS dalam Angka** (`publik.html`) menampilkan angka agregat per tahun, per bidang, dan per
  fakultas, ditambah tautan Linktree KSN. Tidak ada nama, NRP, judul, maupun departemen.
- Di halaman **Database**, bagian **Statistik untuk mahasiswa** menampilkan pratinjau dan hasil pemeriksaan privasi.
  Tekan **Terbitkan statistik** untuk mengunduh `statistik.js`. Tahun lain yang sudah terbit otomatis ikut di berkas itu.
- Di GitHub: buka repositori dashboard → folder `data` → **Add file → Upload files** → pilih `statistik.js` →
  **Commit changes**. Halaman publik diperbarui dalam beberapa menit.
- Bagikan alamat `…/publik.html` ke mahasiswa (misalnya lewat Linktree KSN). Alamat utama menyambut pengunjung baru dengan
  pilihan PKM ITS, PKM Nasional, dan demo; bagian unggah data tetap untuk pengurus.

### 8. Memperbarui data nasional tahun berikutnya

Halaman **PKM Nasional dalam Angka** (`nasional.html`) dan bagian "dari data nasional" di halaman Pendanaan memakai
`data/nasional.js`. Untuk menambah tahun baru (perlu Python 3 dan pustaka `pymupdf` serta `openpyxl`):

1. Unduh PDF pengumuman pendanaan, insentif, dan peserta PIMNAS dari situs Simbelmawa ke folder
   `Downloads\Pengumuman PKM Nasional` (atau folder lain yang ditulis di `local/config.json` sebagai `folder_nasional`).
2. Tambahkan satu baris per PDF di daftar `DOKUMEN` pada `tools/spek_nasional.py`: tahun, jenis, nama berkas, halaman
   tabel rekap per perguruan tinggi, nama kolom bidang, dan tautan resminya. Contoh baris tahun sebelumnya bisa disalin.
3. Jalankan `python -I tools/olah_nasional.py`. Setiap dokumen harus bertanda ✓ "cocok". Bila muncul ✘, kolom atau halaman
   di spek belum tepat; angka tidak ditulis sampai semuanya cocok.
4. Jalankan `python -I tools/unduh_logo_pt.py` untuk logo PT baru. Logo yang tidak bisa diunduh otomatis bisa disimpan
   sendiri dari situs resmi kampus sebagai `local/logo-pt/<kode PT>.png`, lalu jalankan skrip itu lagi.
5. Unggah `data/nasional.js` (dan `assets/logo-pt/`, `js/data/logoPt.js` bila berubah) ke repo GitHub.

Setiap kali berkas di `js/`, `css/`, `demo/`, atau `data/nasional.js` berubah, jalankan `python -I tools/versi_aset.py` sebelum
mengunggah. Perintah itu memberi penanda versi supaya browser pengunjung tidak mencampur berkas lama dan baru. `data/statistik.js`
tidak perlu.

## Arti angka utama

| Angka | Arti |
|---|---|
| Pendaftar | Semua baris Data Tim apa adanya. |
| Setelah pembersihan | Tanpa entri uji coba dan pendaftaran ganda. |
| Bernilai | Tim bersih dengan nilai rata-rata Liga lebih dari 0. |
| Nilai ≥ 300 | Tim bernilai dengan rata-rata minimal 300 (batas kewajiban PKM). Persentasenya dihitung dari yang bernilai. |
| Calon akun / Akun Simbelmawa | Dari Excel pengumuman / dari tempelan daftar usulan Simbelmawa. |
| Didanai / Insentif / PIMNAS | Dari PDF pengumuman Kemdiktisaintek untuk kode PT kita. |

## Pertanyaan umum

**Ada departemen atau HMD "Tidak dikenal".** Departemen, prodi, atau nama HMD itu belum ada di tabel rujukan. Pengelola
repositori bisa menambahkannya di `js/data/rujukan.js` atau `js/data/kodeNrp.js`. Peringatannya menyebut nama yang
tidak dikenal itu.

**Angkanya berbeda dengan olahan manual.** Periksa dulu Laporan Pembersihan. Perbedaan dengan olahan manual 2025
dijelaskan satu per satu di [aturan-2025.md](aturan-2025.md).

**Apakah aman memakai data asli?** Ya. Data tidak keluar dari browser Anda, dan halaman ini secara teknis dikunci supaya
tidak bisa mengirim data ke mana pun.

**Kode PT kita bukan 002002.** Ganti di halaman Pendanaan & PIMNAS. Dashboard bisa dipakai untuk perguruan tinggi lain,
tetapi tabel departemen dan kode NRP-nya tetap milik ITS.
