import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/pdfButir.js';
import { susunBaris, barisTabel } from '../js/core/tabelPdf.js';

test('susunBaris: butir sebaris digabung dan diurutkan menurut x', () => {
  const b = susunBaris([{ s: 'b', x: 50, y: 101.5 }, { s: 'a', x: 10, y: 100 }, { s: 'c', x: 10, y: 110 }]);
  sama(b.map((r) => r.butir.map((x) => x.s).join(' ')), ['a b', 'c']);
});
test('barisTabel: teks terbungkus di atas & bawah jangkar tersambung', () => {
  const t = barisTabel(fx.halaman, fx.spek);
  sama(t.baris.length, 3);
  sama(t.baris[0].judul, 'Judul Panjang Sekali Yang Terbungkus Dua Baris');
  sama(t.baris[0].pt, 'Universitas Contoh Satu');
  sama([t.baris[0].no, t.baris[0].kode, t.baris[0].nim, t.baris[0].dana], ['1', '002002', '5001', '1.500.000']);
});
test('barisTabel: baris subtotal dipisah dan tidak bocor', () => {
  const t = barisTabel(fx.halaman, fx.spek);
  sama(t.total.length, 1);
  sama(t.total[0].kode, '001001 Total');
  benar(!t.baris.some((r) => Object.values(r).join(' ').includes('Total')));
  sama(t.baris[1].dana, '1.500.000');
});
test('barisTabel: header berulang dan nomor halaman diabaikan, lintas halaman', () => {
  const t = barisTabel(fx.halaman, fx.spek);
  benar(!t.baris.some((r) => Object.values(r).join(' ').includes('Page')));
  sama(t.baris.map((r) => r.no), ['1', '2', '3']);
  sama(t.baris[2].ketua, 'KETUA TIGA');
});
test('barisTabel: butir bersebelahan tanpa jarak disambung tanpa spasi', () => {
  sama(barisTabel(fx.halaman, fx.spek).baris[2].judul, 'Judul Tiga Konservasi');
});
test('barisTabel: halaman tanpa header menghasilkan nol baris', () => {
  sama(barisTabel([{ butir: [{ s: 'Surat pengantar', x: 50, y: 100, w: 60 }, { s: '1', x: 28, y: 120, w: 4 }] }], fx.spek).baris, []);
});
test('barisTabel: baris TOTAL huruf kapital juga dikenali sebagai subtotal', () => {
  const h = [{ butir: [...fx.halaman[0].butir.filter((x) => x.y < 140), { s: 'TOTAL', x: 43, y: 145, w: 20 }, { s: '9', x: 596, y: 145, w: 4 }] }];
  const t = barisTabel(h, fx.spek);
  sama(t.total.length, 1);
  benar(!t.baris.some((r) => Object.values(r).join(' ').includes('TOTAL')));
});
const bb = (s, x, y, w) => ({ s, x, y, w: w ?? s.length * 4 });
const hdr = [bb('No', 19, 75), bb('Kode PT', 43, 75), bb('Perguruan Tinggi', 89, 75), bb('Bidang', 179, 75), bb('Judul', 226, 75),
  bb('Nama Ketua', 402, 75), bb('Nim Ketua', 487, 75), bb('Insentif (Rp.)', 564, 75)];
test('barisTabel: judul yang memuat kata "Total" bukan baris subtotal', () => {
  const h = [{ butir: [...hdr, bb('Analisis Kadar', 226, 84), bb('Total Dissolved Solids', 226, 90),
    bb('1', 28, 96), bb('002002', 43, 96), bb('Air Sungai', 226, 96), bb('1.500.000', 596, 96),
    bb('Pengolahan Limbah secara total', 226, 120), bb('2', 28, 126), bb('001001', 43, 126), bb('Mandiri', 226, 126)] }];
  const t = barisTabel(h, fx.spek);
  sama(t.baris.map((r) => r.judul), ['Analisis Kadar Total Dissolved Solids Air Sungai', 'Pengolahan Limbah secara total Mandiri']);
  sama(t.total.length, 0);
});
test('barisTabel: sel tinggi setelah baris pendek tetap milik jangkarnya sendiri', () => {
  // jarak antarbaris dalam sel ~5 (seperti PDF asli); baris pertama sel tinggi lebih dekat ke jangkar 1 (10) daripada jangkar 2 (12,5)
  const h = [{ butir: [...hdr, bb('1', 28, 100), bb('Judul Pendek', 226, 100),
    ...[110, 115, 120, 125, 130, 135].map((y, i) => bb(`Bagian${i + 1}`, 226, y)), bb('2', 28, 122.5)] }];
  const t = barisTabel(h, fx.spek);
  sama(t.baris.map((r) => r.judul), ['Judul Pendek', 'Bagian1 Bagian2 Bagian3 Bagian4 Bagian5 Bagian6']);
});
