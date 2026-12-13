// Data SINTETIS berbentuk ekspor "Unduh Data Tim" SIM Puspresnas (daftar-summary-pkm): bertingkat, satu baris per tim (ketua).
const G = ['Bidang', 'Tim/Judul', 'Status Upload', 'Mahasiswa', null, null, 'Dosen', null, null, 'ID Tim'];
const S = [null, null, null, 'NRP', 'Nama', 'Departemen', 'NIDN', 'Nama', 'Departemen', null];
export const ringkas = [
  G, S,
  ['PKM Karsa Cipta', 'Robot Sortir Sampah Otomatis', 'SUDAH', '5022219001', 'Bima Contoh', 'Departemen Teknik Elektro', '9900002001', 'Dr. Pembimbing Satu', 'Departemen Teknik Elektro', 'r-01'],
  ['PKM Kewirausahaan', 'Keripik Daun Kelor', 'BELUM', '5004219002', 'Citra Contoh', 'Departemen Kimia', null, null, null, 'r-02'],
  ['PKM Riset Eksakta', 'test upload', 'BELUM', '5009219003', 'Dimas Contoh', 'Departemen Teknik Fisika', null, null, null, 'r-03'],
  ['PKM Karsa Cipta', 'ROBOT SORTIR  sampah otomatis', 'SUDAH', '5022219001', 'Bima Contoh', 'Departemen Teknik Elektro', null, null, null, 'r-04'],
];
/** n tim sintetis (uji kinerja dan peringatan "semua tahun"). */
export const ringkasBesar = (n) => [G, S, ...Array.from({ length: n }, (_, i) =>
  ['PKM Riset Eksakta', `Judul Sintetis Nomor ${i}`, 'SUDAH', `50092${String(19000 + (i % 999)).padStart(5, '0')}`, `Nama ${i}`, 'Departemen Teknik Fisika', null, null, null, `b-${i}`])];
