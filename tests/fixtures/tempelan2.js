// Clipboard HTML SINTETIS meniru tabel Simbelmawa 2026 (struktur dari sesi operator, isi buatan).
const tabel = (header, baris) => `<table><thead><tr>${header.map((h) => `<th tabindex="0">${h}</th>`).join('')}</tr></thead><tbody>${
  baris.map((r) => `<tr>${r.map((c) => `<td class="py-2 align-middle">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const CEK = '<svg class="svg-inline--fa fa-check-circle fs-2" viewBox="0 0 512 512"><g><g><path d="M0"></path></g></g></svg>';
const PDF = '<div><a href="#"><svg class="svg-inline--fa fa-file-pdf"><path d="M0"></path></svg></a></div>';

export const htmlRekap = tabel(['No.', 'Bidang', 'Usulan', 'Isian Identitas', 'Unggah Proposal', 'Validasi Dosen', 'Validasi Pimpinan'], [
  ['1', 'PKM Penerapan IPTEK - [PKM-PI]', '12', '12', '11', '10', '9'],
  ['2', 'PKM Kewirausahaan - [PKM-K]', '25', '24', '24', '24', '20'],
  ['3', 'PKM Gagasan Futuristik Tertulis - [PKM-GFT]', '35', '35', '35', '35', '35'],
]);
export const htmlPelaksanaan = tabel(['No.', 'Pengusul', 'Judul', 'Bidang', 'Pendanaan', 'Persentase Capaian', 'Sisa Dana', 'Waktu Kegiatan (menit)'], [
  ['1', 'ANDI CONTOH - 5001219001<br>S1 Fisika', 'Sensor Banjir Murah<br>Pendamping: Dr. Contoh Satu (9900001001)', 'PKM-KC', 'Rp7.800.000', '100', 'Rp2.189', '4,823'],
  ['2', 'GITA CONTOH - 5022219008<br>S1 Teknik Elektro', 'Robot Panel Surya<br>Pendamping: Dr. Contoh Dua (9900001002)', 'PKM-KI', 'Rp7.000.000', '0', 'Rp7.000.000', '0'],
]);
export const htmlPelaporan = tabel(['No.', 'Pengusul', 'Judul', '', 'Bidang', 'Pendanaan', 'Laporan Kemajuan', 'Laporan Akhir'], [
  ['1', 'ANDI CONTOH - 5001219001<br>S1 Fisika', 'Sensor Banjir Murah<br>Pendamping: Dr. Contoh Satu', PDF, 'PKM-KC', 'Rp7.800.000', CEK, CEK],
  ['2', 'GITA CONTOH - 5022219008<br>S1 Teknik Elektro', 'Robot Panel Surya<br>Pendamping: Dr. Contoh Dua', PDF, 'PKM-KI', 'Rp7.000.000', CEK, ''],
  ['3', 'HANA CONTOH - 5009219003<br>S1 Teknik Fisika', 'Kajian Nelayan<br>Pendamping: Dr. Contoh Tiga', PDF, 'PKM-RSH', 'Rp7.100.000', '', ''],
]);
export const teksPelaporan = ['No.\tPengusul\tJudul\t\tBidang\tPendanaan\tLaporan Kemajuan\tLaporan Akhir',
  '1\tANDI CONTOH - 5001219001\nS1 Fisika\tSensor Banjir Murah\t\tPKM-KC\tRp7.800.000\t\t'].join('\n');
export const htmlPimnas = tabel(['No.', 'Usulan', 'Bidang', 'Pendanaan', 'Keanggotaan', 'Kehadiran', 'Pendamping', 'Aksi'], [
  ['1', '<h6>SENSOR BANJIR MURAH</h6><span>ANDI CONTOH - 5001219001</span>', 'PKM Karsa Cipta', 'Rp7.800.000', '5', '5', '1', '<div class="dropdown"><button>⋮</button></div>'],
  ['2', '<h6>ROBOT PANEL SURYA</h6><span>GITA CONTOH - 5022219008</span>', 'PKM Karya Inovatif', 'Rp7.000.000', '5', '4', '1', ''],
]);
