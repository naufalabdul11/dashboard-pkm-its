import { test, sama, benar } from './runner.js';
import { buatPdfMini } from './fixtures/pdfMini.js';
import { bacaPdf } from '../js/io/bacaPdf.js';

test('bacaPdf: teks, x, dan y diukur dari atas halaman', async () => {
  const pdf = buatPdfMini([{ teks: 'Daftar Rekap', x: 50, y: 700 }, { teks: '002002', x: 120, y: 650 }]);
  const h = await bacaPdf(pdf.buffer);
  sama(h.halaman.length, 1);
  benar(h.halaman[0].teks.includes('Daftar Rekap'), h.halaman[0].teks);
  const b = h.halaman[0].butir.find((x) => x.s === '002002');
  sama([Math.round(b.x), Math.round(b.y)], [120, 150]);
  benar(b.w > 0);
});
test('bacaPdf: butir kosong dibuang', async () => {
  const h = await bacaPdf(buatPdfMini([{ teks: 'A', x: 10, y: 10 }, { teks: ' ', x: 20, y: 10 }]).buffer);
  benar(h.halaman[0].butir.every((x) => x.s.trim() !== ''));
});
test('lib: pustaka Excel/grafik tidak ikut memuat pdf.js (gangguan pdf.js tidak merusak Excel)', async () => {
  const lib = await import('../js/lib.js');
  benar(!('pdfjs' in lib) && !('pdfjsWorker' in lib), Object.keys(lib).join(','));
  benar('XLSX' in lib);
  const g = await import('../js/libGrafik.js');
  benar('echarts' in g && !('XLSX' in g), 'grafik terpisah dari SheetJS (halaman publik)');
});
