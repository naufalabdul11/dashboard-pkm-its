// Data HMD SINTETIS: nama HMD asli (organisasi), angka dan nama pengisi buatan.
export const formHeader = ['Timestamp', 'Nama Pengisi', 'Nama HMD', 'Jabatan di HMD', 'No. Telepon',
  'Berapa jumlah unggahan yang berkaitan dengan PKM di akun sosial media HMD?', 'Bukti unggahan sosial media',
  'Apa saja agenda bikom/sosialisasi/workshop/pelatihan PKM yang diselenggarakan HMD?', 'Upload bukti dokumentasi atau publikasi acara',
  'Total jumlah mahasiswa aktif departemen', 'Total jumlah pengurus HMD (pengurus inti + staf)',
  'Jumlah pengurus yang ikut serta dalam PKM (baik sebagai ketua maupun anggota)',
  'Apakah HMD memiliki database internal terkait PKM? (Upload Liga, akun SIMBELMAWA, terdanai, PIMNAS)', 'Jika Ya, silakan sertakan link'];
export const form = [
  formHeader,
  ['2025-05-01', 'Pengisi Satu', 'Himatekk', 'Ristek', '0800', '48', 'x', 'Bikom', 'x', 250, 135, 7, 'Ya', 'x'],
  ['2025-05-01', 'Pengisi Dua', 'HIMKA', 'Ristek', '0800', '10', 'x', 'Sosialisasi', 'x', '731 orang', 145, 77, 'Ya', 'x'],
  ['2025-05-01', 'Pengisi Tiga', 'Himpunan Mahasiswa Teknik Fisika', 'Ristek', '0800', '5', 'x', '-', 'x', 'Estimasi: 643 Mahasiswa', 91, 24, 'Tidak', ''],
  ['2025-05-01', 'Pengisi Empat', 'Himpunan Fiktif', 'Ristek', '0800', '1', 'x', '-', 'x', 100, 10, 1, 'Ya', ''],
];
export const templat = [
  ['HMD', 'Mahasiswa aktif', 'Total pengurus', 'Pengurus ikut PKM', 'Database PKM (Ya/Tidak)', 'Nilai poin 1 (0-1)', 'Nilai poin 2 (0-1)'],
  ['HIMATEKK', 720, 135, 7, 'Ya', 0.7, 0.9],
  ['HMTL', 483, 110, 46, 'Ya', 1.5, 0.8],
  ['HMTB', null, 66, 43, 'Tidak', 0.6, 0.3],
];
