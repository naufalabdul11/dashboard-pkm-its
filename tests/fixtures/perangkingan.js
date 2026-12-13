// Data SINTETIS berbentuk ekspor "Unduh Perangkingan" SIM Puspresnas (datar, satu baris per tim).
const H = ['ID Tim', 'Bidang', 'Judul', 'Nilai Rata-rata', 'Nama Ketua Tim', 'NRP Ketua Tim', 'Departemen Ketua Tim', 'Pembimbing Utama',
  'NIDN Pembimbing', 'Departemen Pembimbing', 'Reviewer Dosen 1', 'Nilai Dosen 1', 'Catatan Dosen 1', 'Reviewer Dosen 2', 'Nilai Dosen 2', 'Catatan Dosen 2'];
export const perangkingan = [
  H,
  ['id-01', 'PKM Karsa Cipta', 'Sistem Irigasi Pintar Berbasis Sensor', '567,5', 'Andi Contoh', '5001219001', 'Departemen Contoh Satu',
    'Dr. Pembimbing Satu', '9900001001', 'Departemen Contoh Satu', 'Dr. Reviewer A', 570, 'bagus', 'Dr. Reviewer B', 565, 'baik'],
  ['id-04', 'PKM Kewirausahaan', 'Aplikasi Bank Sampah Digital', '#N/A', 'Dewi Contoh', '5004219004', 'Departemen Contoh Dua',
    null, null, null, null, null, null, null, null, null],
  ['id-09', 'PKM Riset Sosial Humaniora', 'Kajian Kearifan Lokal Nelayan', 410, 'Hana Contoh', '5009219003', 'Departemen Contoh Dua',
    'Dr. Pembimbing Tiga', '9900001003', 'Departemen Contoh Dua', 'Dr. Reviewer C', 400, '', 'Dr. Reviewer D', 420, ''],
];
