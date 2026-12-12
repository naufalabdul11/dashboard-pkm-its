// Data SINTETIS berbentuk Excel pengumuman calon penerima akun Simbelmawa (ITS). Nama dan judul buatan;
// judul/ketua sengaja disamakan dengan tests/fixtures/dataTim.js untuk menguji pencocokan.
const H = ['No', 'Bidang PKM', 'Judul PKM', 'Nama Ketua', 'Departemen Ketua', 'Dosen Pembimbing'];
export const lampiran1 = [
  ['Lampiran 1'],
  ['Daftar Calon Penerima Akun SIMBELMAWA PKM 2025'],
  [],
  H,
  [1, 'PKM Karsa Cipta', 'Sistem Irigasi Pintar Berbasis Sensor', 'Andi Contoh', 'Departemen Contoh Satu', 'Dr. Pembimbing Satu'],
  [2, 'PKM Karsa Cipta', 'ROBOT pembersih  panel surya', 'Gita Contoh', 'Departemen Contoh Tiga', 'Dr. Pembimbing Dua'],
  [3, 'PKM Riset Eksakta', 'Kajian Kearifan Lokal Nelayan', 'Hana Contoh', 'Departemen Contoh Dua', 'Dr. Pembimbing Tiga'],
  [4, 'PKM Video Gagasan Kreatif', 'Video Edukasi Banjir Versi Baru', 'indra  contoh', 'Departemen Contoh Dua', 'Dr. Pembimbing Empat'],
  [null, null, null, null, null, null],
  [5, 'PKM Kewirausahaan', 'Judul Tidak Ada Di Data Tim', 'Zaki Contoh', 'Departemen Contoh Satu', 'Dr. Pembimbing Lima'],
];
export const lampiran2 = [
  ['Lampiran 2'], [], [],
  ['No', 'Bidang Asal', 'Judul', 'Nama Ketua Tim', 'Ketua Tim', 'Pembimbing Utama', 'Saran Bidang'],
  [1, 'PKM Pengabdian Masyarakat', 'Judul Saran Pindah', 'Contoh Nama', 'x', 'Dr. Contoh', 'PKM Kewirausahaan'],
];
export const workbook = { 'Lampiran 1': lampiran1, 'Lampiran 2': lampiran2 };
