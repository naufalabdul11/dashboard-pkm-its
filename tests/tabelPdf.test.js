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
