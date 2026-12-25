// Halaman "Tentang & Panduan": atribusi, privasi, panduan singkat, dan unduhan file contoh.
import { el, isi, judulHalaman } from './komponen.js';
import { muatContoh } from './contoh.js';

import { tautanDok } from './tautanDok.js';

export const ATRIBUSI = 'Dashboard ini dibuat pada Desember 2026 sebagai proyek mandiri untuk Kesatria Sepuluh Nopember (KSN) ITS, '
  + 'berdasarkan pengalaman penulis mengelola data PKM 2025 sebagai Kepala Divisi Database KSN ITS. '
  + 'Dashboard dibangun dengan bantuan AI (Claude Code); kebutuhan, aturan perhitungan, sumber data, dan pemeriksaan hasil ditentukan oleh penulis. '
  + 'Portal SIM Puspresnas ITS dibangun oleh DPTSI ITS, bukan oleh penulis. '
  + 'Dashboard ini tidak berafiliasi resmi dengan Kemdiktisaintek, Simbelmawa, maupun DPTSI ITS.';

const CONTOH = [
  ['Data Tim (contoh).xlsx', 'ekspor "Unduh Data Tim" SIM Puspresnas (format terbaru, ketua per tim)'],
  ['Laporan Review (contoh).xlsx', 'ekspor "Unduh Laporan Berkas" (Laporan Review) SIM Puspresnas'],
  ['Perangkingan (contoh).xlsx', 'ekspor "Unduh Perangkingan" SIM Puspresnas'],
  ['Data Tim format lama (contoh).xlsx', 'ekspor Data Tim format 2025 (masih didukung)'],
  ['Calon Akun Simbelmawa (contoh).xlsx', 'pengumuman calon akun'],
  ['Data HMD (contoh).xlsx', 'templat Data HMD'],
  ['Pengumuman Pendanaan (contoh).pdf', 'PDF pengumuman skema pendanaan'],
  ['Pengumuman Insentif (contoh).pdf', 'PDF pengumuman skema insentif'],
  ['Peserta PIMNAS (contoh).pdf', 'PDF peserta PIMNAS'],
  ['Hasil Penilaian (contoh).pdf', 'PDF Hasil Penilaian Simbelmawa'],
  ['Tempel Simbelmawa (contoh).html', 'tabel untuk dicoba disalin-tempel'],
  ['Database Pendanaan dan PIMNAS (contoh).xlsx', 'database manual KSN 2023–2024 (riwayat pendanaan dan PIMNAS)'],
  ['Rekap Prestasi Kontingen PIMNAS 2024 (contoh).xlsx', 'rekap medali kontingen PIMNAS tahun lalu'],
  ['Awarding PIMNAS (contoh).xlsx', 'template rekap awarding PIMNAS'],
];

const LANGKAH = [
  ['Unduh dari SIM Puspresnas ITS', 'Ekspor "Data Tim" dan "Laporan Review" Liga PKM (Excel). Unggah keduanya di halaman Unggah Data: jenis file dikenali otomatis, lalu data dibersihkan (entri uji coba dan duplikat dibuang, semuanya dilaporkan).'],
  ['Pengumuman calon akun', 'Unggah Excel pengumuman calon penerima akun Simbelmawa dari panitia Liga.'],
  ['Tempel dari Simbelmawa', 'Di Simbelmawa, seleksi tabel daftar usulan per bidang (atau halaman pelaporan), tekan Ctrl+C, lalu tempel di kotak "Tempel dari Simbelmawa". Isi tenggat di halaman Simbelmawa untuk melihat sisa waktu.'],
  ['PDF pengumuman Kemdiktisaintek', 'Unggah PDF pengumuman skema pendanaan, skema insentif, dan peserta PIMNAS. Hanya baris perguruan tinggi kita (kode PT 002002, bisa diganti) yang disimpan.'],
  ['Bahan penghargaan', 'Unduh templat Data HMD di halaman Penghargaan, isi mahasiswa aktif, pengurus, database, dan nilai poin 1–2 dari panitia, lalu unggah kembali. Unggah juga PDF Hasil Penilaian Simbelmawa untuk nilai juri nasional.'],
  ['Unduh hasil', 'Setiap tabel punya tombol "Unduh Excel", setiap grafik "Unduh PNG", dan halaman Ringkasan punya "Unduh ringkasan PDF" (pilih "Simpan sebagai PDF" di dialog cetak).'],
];

export function render(wadah) {
  isi(wadah,
    judulHalaman('Tentang dan panduan', 'Atribusi, privasi, dan panduan singkat memakai dashboard.'),
    el('h3', {}, 'Tentang'),
    el('p', {}, ATRIBUSI),
    el('p', {}, 'Halaman publik untuk mahasiswa: ', el('a', { href: 'publik.html', target: '_blank', rel: 'noopener' }, 'PKM ITS dalam Angka'), ' (hanya angka agregat). Data seluruh perguruan tinggi 2018–2026: ', el('a', { href: 'nasional.html', target: '_blank', rel: 'noopener' }, 'PKM Nasional dalam Angka'), '.'),
    el('h3', {}, 'Privasi'),
    el('ul', {},
      el('li', {}, 'Semua file diolah di browser Anda. Halaman ini dikunci (Content Security Policy) sehingga tidak dapat mengirim data ke server mana pun.'),
      el('li', {}, 'Secara bawaan data hanya ada di memori tab ini dan hilang saat tab ditutup. Bila "Simpan di laptop ini" (halaman Database) dinyalakan, database antar-tahun disimpan di browser laptop ini sampai Anda menekan "Hapus semua data tersimpan".'),
      el('li', {}, 'Data contoh di situs ini sepenuhnya sintetis: nama, NRP, dan judul buatan.')),
    el('h3', {}, 'Panduan singkat'),
    el('ol', { class: 'langkah' }, LANGKAH.map(([j, t]) => el('li', {}, el('strong', {}, `${j}. `), t))),
    el('p', {}, 'Lebih lengkap: ', tautanDok('panduan-pengguna.md', 'panduan pengguna'), ' (langkah tiap tahap dan arti setiap angka), ', tautanDok('aturan-2025.md', 'aturan perhitungan'), ', dan ', tautanDok('google-sheets.md', 'cara memakai Google Sheets KSN'), '.'),
    el('h3', {}, 'Coba dengan data contoh'),
    el('p', {}, el('button', { id: 'tombol-contoh-tentang', class: 'tombol', type: 'button', onclick: async () => { if (await muatContoh()) location.hash = '#ringkasan'; } }, 'Muat data contoh'),
      ' atau unduh file contohnya untuk dicoba lewat halaman Unggah Data:'),
    el('ul', {}, CONTOH.map(([nama, ket]) => el('li', {}, el('a', { href: encodeURI(`demo/${nama}`), download: nama }, nama), ` — ${ket}`))),
    el('h3', {}, 'Pustaka'),
    el('p', {}, 'SheetJS 0.20.3 (Excel), Apache ECharts 5.5.1 (grafik), dan pdf.js 4.10.38 (PDF), dimuat dari CDN dengan versi terkunci dan pemeriksaan integritas (SRI).'));
}
