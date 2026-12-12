// Isi clipboard SINTETIS meniru salinan tabel Simbelmawa. Nama, NIM, dan judul buatan.
const HU = ['No.', 'Pengusul', 'Judul', 'Isian identitas', '', 'Bidang', 'Status Submit', 'Validasi dosen', 'Validasi pimpinan', 'Aksi'];
export const usulan = [
  ['1.', 'ANDI CONTOH - 5001211001\nS1 Fisika', 'Sistem Irigasi Pintar Berbasis Sensor', 'Isian identitas sudah lengkap', '', 'PKM Karsa Cipta', 'Sudah Submit', 'Disetujui', 'Belum Diproses', 'Detail'],
  ['2.', 'GITA CONTOH - 5005211008\nS1 Teknik Elektro', 'Robot Pembersih Panel Surya', '1. Harap melengkapi luaran, 2. Harap melengkapi biaya proposal', '', 'PKM Karsa Cipta', 'Belum Submit', 'Belum Diproses', 'Belum Diproses', 'Detail'],
  ['3.', 'HANA CONTOH - 5009211003\nS1 Teknik Fisika', 'Kajian Kearifan Lokal Nelayan', 'Isian identitas sudah lengkap', '', 'PKM Riset Sosial Humaniora', 'Sudah Submit', 'Disetujui', 'Disetujui', 'Detail'],
];
const sel = (s) => s.split('\n').join('<br>');
export const htmlUsulan = `<meta charset="utf-8"><p>Identitas Usulan</p><table><thead><tr>${HU.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
  usulan.map((r) => `<tr>${r.map((c, i) => `<td>${i === 9 ? `<button>${c}</button>` : i === 1 ? `${c.split('\n')[0]}<div>${c.split('\n')[1]}</div>` : sel(c)}</td>`).join('')}</tr>`).join('')
}<tr><td></td><td> </td></tr></tbody></table>`;
// teks biasa: sel bermultibaris memecah baris (seperti hasil salin teks dari browser)
export const teksUsulan = [HU.join('\t'), ...usulan.map((r) => r.join('\t'))].join('\n') + '\n';

const HL = ['No.', 'Pengusul', 'Judul', 'Skema', 'Laporan Akhir', 'Validasi Dosen Pendamping'];
export const pelaporan = [
  ['1.', 'ANDI CONTOH\n5001211001\nS1 Fisika', 'Sistem Irigasi Pintar Berbasis Sensor', 'PKM-KC', '', 'Disetujui'],
  ['2.', 'HANA CONTOH\n5009211003\nS1 Teknik Fisika', 'Kajian Kearifan Lokal Nelayan', 'PKM-RSH', '', 'Belum Diproses'],
];
export const htmlPelaporan = `<table><tr>${HL.map((h) => `<th>${h}</th>`).join('')}</tr>${
  pelaporan.map((r) => `<tr>${r.map((c) => `<td>${sel(c)}</td>`).join('')}</tr>`).join('')}</table>`;
export const bukanTabel = 'Halo, ini email biasa.\nTerima kasih.';
// teks biasa halaman pelaporan: sel Pengusul tiga baris (NIM di baris sendiri)
export const teksPelaporan = [HL.join('\t'), ...pelaporan.map((r) => r.join('\t'))].join('\n');
// teks biasa usulan dengan judul terbungkus ke baris yang hanya berisi angka tahun
export const teksJudulAngka = [HU.join('\t'),
  ['1.', 'ANDI CONTOH - 5001211001\nS1 Fisika', 'Strategi Kota Pintar\n2045', 'Isian identitas sudah lengkap', '', 'PKM Karsa Cipta', 'Sudah Submit', 'Disetujui', 'Disetujui', 'Detail'].join('\t'),
  ['2.', 'GITA CONTOH - 5005211008\nS1 Teknik Elektro', 'Robot Pembersih', 'Isian identitas sudah lengkap', '', 'PKM Karsa Cipta', 'Sudah Submit', 'Disetujui', 'Disetujui', 'Detail'].join('\t')].join('\n');
// salinan Excel lain (bukan Simbelmawa) yang memuat nilai bidang PKM-xx
export const teksExcelLain = ['No\tBidang PKM\tJudul PKM\tNama Ketua', '1\tPKM-KC\tJudul Satu\tNama Satu', '2\tPKM-RE\tJudul Dua\tNama Dua'].join('\n');
export const teksExcelLainTanpaHeader = ['1\tPKM-KC\tJudul Satu\tNama Satu', '2\tPKM-RE\tJudul Dua\tNama Dua'].join('\n');
