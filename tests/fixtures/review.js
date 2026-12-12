// Data SINTETIS berbentuk ekspor "Laporan Review" SIM Puspresnas (format bertingkat).
// Kolom ke-7 (indeks 6) bersubjudul kosong meniru kolom tambahan pada file 2025.
const G = ['Bidang', 'Tim/Judul', 'Status Upload', 'Mahasiswa', null, null, null, 'Dosen', null, null,
  'Review Mahasiswa', null, null, 'Review Dosen', null, null, 'Nilai Rata-rata', 'ID Tim'];
const S = [null, null, null, 'NRP', 'Nama', 'Departemen', null, 'NIDN', 'Nama', 'Departemen',
  'Nama', 'Nilai', 'Catatan', 'Nama', 'Nilai', 'Catatan', null, null];
const _ = null;
export const review = [
  G, S,
  ['PKM Karsa Cipta', 'Sistem Irigasi Pintar Berbasis Sensor', 'SUDAH', 5001211001, 'Andi Contoh', 'Departemen Contoh Satu', 'xx',
    1001, 'Dr. Pembimbing Satu', 'Departemen Contoh Satu', 'KSN Satu', 90, 'format rapi', 'Dr. Reviewer A', '567,5', 'bagus', 583.75, 'id-01'],
  [_, _, _, 5002, 'Anggota Dua', 'Departemen Contoh Dua', 'xx', _, _, _, _, _, _, 'Dr. Reviewer B', 600, 'baik', _, _],
  [_, _, _, 5003, 'Anggota Tiga', 'Departemen Contoh Satu', 'xx', _, _, _, _, _, _, _, _, _, _, _],
  ['PKM Kewirausahaan', 'Aplikasi Bank Sampah Digital', 'BELUM', 5004, 'Dewi Contoh', 'Departemen Contoh Dua', 'xx',
    _, _, _, _, _, _, _, _, _, '#N/A', 'id-04'],
  ['PKM Karsa Cipta', 'Robot Pembersih Panel Surya', 'SUDAH', 5005, 'Gita Contoh', 'Departemen Contoh Tiga', 'xx',
    1002, 'Dr. Pembimbing Dua', 'Departemen Contoh Tiga', _, _, _, 'Dr. Reviewer A', 240, '', 250, 'id-08'],
  [_, _, _, 5006, 'Anggota Enam', 'Departemen Contoh Satu', 'xx', _, _, _, _, _, _, 'Dr. Reviewer C', 260, '', _, _],
  ['PKM Karsa Cipta', 'Robot Pembersih Panel Surya', 'SUDAH', 5005, 'Gita Contoh', 'Departemen Contoh Tiga', 'xx',
    _, _, _, _, _, _, _, _, _, 250, 'id-08'],
  [_, _, _, _, ' ', _, _, _, _, _, _, _, _, _, _, _, _, _],
];
/** Varian tanpa kolom tambahan (indeks 6 dihapus). */
export const reviewRamping = review.map((r) => r.filter((_, i) => i !== 6));
