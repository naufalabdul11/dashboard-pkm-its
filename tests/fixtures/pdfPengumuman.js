// Halaman butir SINTETIS meniru tata letak PDF Kemdiktisaintek 2025 (posisi x dari pdf.js; y dari atas).
// Nama, judul, NIM, dan angka semuanya buatan.
const b = (s, x, y, w) => ({ s, x, y, w: w ?? s.length * 4 });
const BID8 = [['K', 272], ['KC', 297], ['KI', 323], ['PI', 345], ['PM', 367], ['RE', 393], ['RSH', 420], ['VGK', 452]];
const halamanPdf = (butir) => ({ butir, teks: butir.map((x) => x.s).join(' ') });

export const surat = halamanPdf([b('Perihal : Pendanaan Program Kreativitas Mahasiswa (PKM) Skema Pendanaan Tahun 2025', 50, 120), b('No', 50, 300), b('Judul', 80, 300)]);

export const pendanaan = [
  surat,
  halamanPdf([
    b('Page 1 of 10', 286, 24), b('Lampiran 1', 21, 42),
    b('Daftar Rekap Perguruan Tinggi Peraih Program Kreativitas Mahasiswa (PKM) Skema Pendanaan Tahun 2025', 21, 70),
    b('LLDikti', 53, 81), b('No', 21, 87), b('kelas', 90, 87), b('Kode PT Perguruan Tinggi', 124, 87),
    ...BID8.map(([s, x]) => b(s, x, 87)), b('Judul', 484, 87), b('Pendanaan', 521, 87), b('/PTN', 58, 92),
    b('1', 32, 103), b('I', 67, 103), b('dikti', 90, 103), b('011055', 124, 103), b('Universitas Contoh A', 159, 103),
    b('1', 353, 103), b('1', 508, 103), b('6.000.000', 548, 103),
    b('Institut Teknologi Sepuluh', 159, 110), b('2', 32, 116), b('PTN', 67, 116), b('dikti', 90, 116), b('002002', 124, 116),
    b('4', 285, 116), b('10', 305, 116), b('13', 400, 116), b('27', 505, 116), b('200.000.000', 540, 116), b('Nopember', 159, 122),
    b('3', 32, 135), b('III', 67, 135), b('dikti', 90, 135), b('001001', 124, 135), b('Politeknik Contoh', 159, 135),
    b('3', 400, 135), b('3', 508, 135), b('21.000.000', 544, 135),
    b('PTN Total', 67, 145), b('27', 505, 145),
    b('Grand Total', 67, 160), b('31', 505, 160), b('227.000.000', 540, 160),
  ]),
  halamanPdf([
    b('Daftar Judul Proposal Peraih Program Kreativitas Mahasiswa (PKM) Skema Pendanaan Tahun 2025', 21, 67),
    b('LLDikti', 48, 77), b('No', 21, 81), b('kelas', 82, 81), b('kode PT', 114, 81), b('Perguruan Tinggi', 154, 81), b('Bidang', 277, 81),
    b('Judul', 318, 81), b('NIM', 542, 81), b('Nama Ketua', 623, 81), b('Pendanaan (Rp.)', 704, 81), b('/PTN', 54, 86),
    b('Judul Tim Lain', 318, 96), b('NAMA LAIN', 622, 101),
    b('1', 21, 105), b('I', 62, 105), b('dikti', 82, 105), b('011055', 114, 105), b('Universitas Contoh A', 154, 105),
    b('PKMPI', 277, 105), b('Lanjutan Judul', 318, 105), b('1234567890', 542, 105), b('6.000.000', 736, 105),
    b('011055 Total', 114, 118), b('6.000.000', 736, 118),
    b('Sistem Irigasi Pintar', 318, 128), b('ANDI CONTOH', 622, 131),
    b('2', 21, 135), b('PTN', 62, 135), b('dikti', 82, 135), b('002002', 114, 135), b('Institut Teknologi Sepuluh Nopember', 154, 135),
    b('PKMKC', 277, 135), b('Berbasis Sensor', 318, 135), b('5001219001', 542, 135), b('7.250.000', 736, 135),
    b('002002 Total', 114, 148), b('7.250.000', 736, 148),
  ]),
];

export const insentif = [
  halamanPdf([b('Perihal : Program Kreativitas Mahasiswa (PKM) Skema Insentif', 50, 120)]),
  halamanPdf([
    b('Lampiran 1', 31, 62), b('Daftar Rekap Perguruan Tinggi Peraih Program Kreativitas Mahasiswa (PKM) Skema Insentif Tahun 2025', 31, 77),
    b('Judul PKM', 308, 89), b('Insentif (Rp.)', 449, 89), b('No', 31, 95), b('Kode PT', 64, 95), b('Perguruan Tinggi', 107, 95),
    b('AI', 298, 102), b('GFT', 322, 102), b('Total', 350, 102), b('Total', 399, 102), b('Pph 5%', 460, 102), b('Penerimaan', 518, 102),
    b('1', 42, 121), b('72015', 68, 121), b('Institut Contoh Satu', 107, 121), b('1', 301, 121), b('1', 359, 121), b('1.500.000', 401, 121),
    b('75.000', 476, 121), b('1.425.000', 533, 121),
    b('Institut Teknologi Sepuluh', 107, 140), b('2', 42, 146), b('002002', 68, 146), b('8', 301, 146), b('5', 327, 146), b('13', 356, 146),
    b('19.500.000', 396, 146), b('975.000', 464, 146), b('18.525.000', 528, 146), b('Nopember', 107, 152),
    b('3', 42, 165), b('1001', 68, 165), b('Politeknik Contoh', 107, 165), b('2', 327, 165), b('2', 359, 165), b('3.000.000', 401, 165),
    b('Grand Total', 107, 190), b('16', 356, 190), b('24.000.000', 396, 190),
  ]),
  halamanPdf([
    b('Lampiran 2', 19, 62), b('Daftar Judul Peraih Program Kreativitas Mahasiswa (PKM) Skema Insentif Tahun 2025', 19, 72),
    b('No', 19, 82), b('Kode PT', 43, 82), b('Perguruan Tinggi', 89, 82), b('Bidang', 179, 82), b('Judul', 226, 82), b('Nama Ketua', 402, 82),
    b('Nim Ketua', 487, 82), b('Insentif (Rp.)', 564, 82), b('Pph5% (Rp.)', 633, 82), b('Penerimaan (Rp.)', 698, 82),
    b('Gagasan Kota Pintar', 226, 92), b('Institut Teknologi', 89, 97), b('HANA CONTOH', 402, 97),
    b('1', 28, 102), b('002002', 43, 102), b('PKMGFT', 179, 102), b('Masa Depan', 226, 102), b('5001219009', 487, 102),
    b('1.500.000', 596, 102), b('75.000', 671, 102), b('1.425.000', 736, 102), b('Sepuluh Nopember', 89, 107),
    b('TOTAL', 43, 122), b('1.500.000', 596, 122),
    b('2', 28, 140), b('1001', 43, 140), b('Politeknik Contoh', 89, 140), b('PKMAI', 179, 140), b('Artikel Lain', 226, 140),
    b('NAMA LAIN', 402, 140), b('98765', 487, 140), b('1.500.000', 596, 140),
  ]),
];

export const pimnas = [
  halamanPdf([b('(Lampiran-1) Jadwal Pelaksanaan PKM Skema Pendanaan Tahun 2025', 100, 75)]),
  halamanPdf([
    b('Daftar Perguruan Tinggi Peserta PIMNAS ke', 136, 100), b('-', 371, 100), b('38 Tahun 2025', 375, 100),
    b('Bidang PKM', 376, 114), b('No', 82, 122), b('Perguruan Tinggi (Kode PT)', 122, 122),
    ...[['GFT', 272], ['K', 304], ['KC', 324], ['KI', 350], ['PI', 373], ['PM', 394], ['RE', 420], ['RSH', 449], ['VGK', 481], ['Total', 515]].map(([s, x]) => b(s, x, 131)),
    b('Institut Teknologi Sepuluh Nopember', 106, 144), b('1', 85, 150), b('2', 275, 150), b('1', 306, 150), b('3', 327, 150), b('6', 523, 150),
    b('(002002)', 106, 156),
    b('Universitas Lain', 106, 168), b('2', 85, 174), b('1', 306, 174), b('1', 523, 174), b('(001001)', 106, 180),
  ]),
  halamanPdf([
    b('Daftar', 291, 100), b('Judul', 328, 100), b('Peserta PIMNAS ke', 360, 100), b('-', 463, 100), b('38 Tahun 2025', 467, 100),
    b('No', 82, 115), b('Bidang', 121, 115), b('Perguruan Tinggi (Kode PT)', 183, 115), b('Nama Ketua (NIM)', 355, 115), b('Judul', 609, 115),
    b('Robot Pembersih', 479, 134), b('Institut Teknologi Sepuluh Nopember', 179, 140), b('GITA CONTOH', 334, 140),
    b('1', 86, 146), b('PKMKC', 108, 146), b('Panel Surya', 479, 146),
    b('(002002)', 179, 153), b('(5001219008)', 334, 153),
    b('Universitas Lain (001001)', 179, 182), b('2', 86, 188), b('PKMGFT', 108, 188), b('NAMA LAIN (123)', 334, 188), b('Judul Lain', 479, 188),
  ]),
];

export const pdfLain = [halamanPdf([b('Hasil Penilaian', 50, 50), b('Program Kreativitas Mahasiswa Tahun 2024', 50, 62)])];
