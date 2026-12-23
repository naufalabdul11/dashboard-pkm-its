// Perilaku tampilan dari audit akhir: keterbacaan di ponsel, judul kolom, singkatan PT, tahun awal halaman nasional.
import { test, sama, benar } from './runner.js';
import { tabel, grafik, opsiSempit, opsiGrafik } from '../js/ui/komponen.js';
import { inisialPT } from '../js/ui/logo.js';
import { tahunAwal } from '../js/core/nasional.js';
import { opsiTeratas, opsiMedali } from '../js/ui/grafikPT.js';

test('tampilan: singkatan PT bernomor tetap bisa dibedakan', () => {
  sama(['Universitas Contoh 001', 'Universitas Contoh 015'].map(inisialPT), ['UC1', 'UC15']);
});

test('tampilan: judul kolom angka rata kanan seperti isinya; kolom teks tetap rata kiri', () => {
  const t = tabel([{ kunci: 'a', label: 'Bidang' }, { kunci: 'b', label: 'Jumlah' }, { kunci: 'c', label: 'Catatan' }], [{ a: 'RE', b: 3, c: '' }, { a: 'K', b: '—', c: 'x' }]);
  sama([...t.querySelectorAll('th')].map((h) => h.classList.contains('angka')), [false, true, false]);
});

test('tampilan: di layar sempit label kategori dipecah baris dan legenda tidak menimpa grafik; opsi asal tidak berubah', () => {
  const asal = { legend: { top: 0 }, xAxis: { type: 'value' }, yAxis: { type: 'category', data: ['PKM Pengabdian kepada Masyarakat'], axisLabel: { width: 220, overflow: 'truncate' } }, series: [] };
  const s = opsiSempit(asal, 300);
  benar(s.yAxis.axisLabel.width <= 120 && s.yAxis.axisLabel.overflow === 'break', JSON.stringify(s.yAxis));
  sama(s.legend.type, 'scroll');
  benar(s.xAxis.axisLabel.hideOverlap);
  sama(asal.yAxis.axisLabel.width, 220);
  sama(opsiSempit(asal, 900).yAxis.axisLabel.width, 220);
});

test('tampilan: grafik peringkat punya lebar minimum per batang dan bisa digulir', () => {
  const r = Array.from({ length: 15 }, (_, i) => ({ kodePT: String(i), nama: `Universitas Contoh ${i}`, total: i, peringkat: 1 }));
  const g = grafik(opsiTeratas(r, 'x'), {});
  benar(parseInt(g.querySelector('.grafik').style.minWidth, 10) >= 15 * 44);
  benar(g.querySelector('.gulir-grafik'));
});

test('tampilan: halaman nasional dibuka di tahun terbaru yang punya data PIMNAS', () => {
  const N = { tahun: { 2024: { pimnas: {} }, 2025: { pimnas: {} }, 2026: { pimnas: null } } };
  sama(tahunAwal(N), 2025);
  sama(tahunAwal({ tahun: { 2025: { pimnas: null }, 2026: { pimnas: null } } }), 2026);
});

test('tampilan: grafik digambar tanpa animasi (tidak kosong di tab latar)', () => {
  sama(opsiGrafik({ series: [] }).animation, false);
});

test('grafik klasemen medali: urut peringkat resmi, tumpukan emas-perak-perunggu, total di atas batang', () => {
  const b = [{ kode: '1', nama: 'Universitas A', peringkat: 1, emas: 2, perak: 0, perunggu: 0 }, { kode: '002002', nama: 'Institut Teknologi Sepuluh Nopember', peringkat: 2, emas: 1, perak: 3, perunggu: 2 }];
  const o = opsiMedali(b, '002002', { logo: () => null });
  sama(o.xAxis.data, ['UA', 'ITS']);
  sama(o.series.slice(0, 3).map((x) => [x.name, x.stack, x.data]), [['Emas', 'medali', [2, 1]], ['Perak', 'medali', [0, 3]], ['Perunggu', 'medali', [0, 2]]]);
  sama(o.series[3].data, [2, 6]);
  benar(o.series[3].label.formatter({ dataIndex: 1, value: 6 }).endsWith('{nilai|6}'));
  sama(o.legend.data, ['Emas', 'Perak', 'Perunggu']);
  benar(o.xAxis.axisLabel.formatter('ITS', 1).startsWith('{kita|'), 'PT kita ditandai di sumbu');
});
