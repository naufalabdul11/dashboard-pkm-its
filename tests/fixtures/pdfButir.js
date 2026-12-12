// Butir teks SINTETIS meniru tata letak Lampiran 2 PDF insentif 2025 (y diukur dari atas).
const b = (s, x, y, w = s.length * 4) => ({ s, x, y, w });
const header = (y0) => [
  b('Page 1 of 2', 378, 24), b('Lampiran 2', 19, y0), b('Daftar Judul Peraih PKM Skema Insentif', 19, y0 + 12),
  b('No', 19, y0 + 21), b('Kode PT', 43, y0 + 21), b('Perguruan Tinggi', 89, y0 + 21), b('Bidang', 179, y0 + 21),
  b('Judul', 226, y0 + 21), b('Nama Ketua', 402, y0 + 21), b('Nim Ketua', 487, y0 + 21), b('Insentif (Rp.)', 564, y0 + 21),
];
export const halaman = [
  { butir: [
    ...header(54),
    // baris 1: judul terbungkus di atas, di baris jangkar, dan di bawah; nama PT dua baris
    b('Judul Panjang Sekali', 226, 84), b('Universitas Contoh', 89, 90), b('KETUA SATU', 402, 90),
    b('1', 28, 96), b('002002', 43, 96), b('PKMAI', 179, 96), b('Yang Terbungkus', 226, 96), b('5001', 487, 96), b('1.500.000', 596, 96),
    b('Satu', 89, 102), b('Dua Baris', 226, 102),
    // baris 2
    b('2', 28, 130), b('001001', 43, 130), b('Universitas Dua', 89, 130), b('PKMGFT', 179, 130), b('Judul Dua', 226, 130),
    b('KETUA DUA', 402, 130), b('5002', 487, 130), b('1.500.000', 596, 130),
    // subtotal (tanpa nomor) — tidak boleh bocor ke baris mana pun
    b('001001 Total', 43, 145), b('1.500.000', 596, 145),
  ] },
  { butir: [
    ...header(54).map((x) => (x.s === 'Page 1 of 2' ? { ...x, s: 'Page 2 of 2' } : x)),
    b('Judul Tiga', 226, 90), b('3', 28, 96), b('003003', 43, 96), b('Politeknik', 89, 96), b('PKMAI', 179, 96),
    b('KETUA', 402, 96), b('TIGA', 438, 96), b('5003', 487, 96), b('1.500.000', 596, 96),
    // kata yang terpecah dua butir bersebelahan (tanpa jarak) harus tersambung tanpa spasi
    b('Konser', 226, 102, 24), b('vasi', 250, 102, 16),
  ] },
];
export const spek = {
  kolom: [
    { nama: 'no', x0: 19 }, { nama: 'kode', x0: 43 }, { nama: 'pt', x0: 89 }, { nama: 'bidang', x0: 179 }, { nama: 'judul', x0: 226 },
    { nama: 'ketua', x0: 402 }, { nama: 'nim', x0: 487 }, { nama: 'dana', x0: 564 },
  ],
  kolomNomor: 'no',
  batasAtas: (baris) => baris.butir.some((x) => x.s === 'No') && baris.butir.some((x) => x.s === 'Judul'),
};
