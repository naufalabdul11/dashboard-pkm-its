// Perilaku tampilan dari audit akhir: keterbacaan di ponsel, judul kolom, singkatan PT, tahun awal halaman nasional.
import { test, sama, benar } from './runner.js';
import { tabel, grafik, opsiSempit, opsiGrafik } from '../js/ui/komponen.js';
import { inisialPT } from '../js/ui/logo.js';
import { SINGKATAN } from '../js/core/awarding.js';
import { NASIONAL } from '../data/nasional.js';
import { tahunAwal } from '../js/core/nasional.js';
import { opsiTeratas, opsiMedali, opsiJuara } from '../js/ui/grafikPT.js';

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

test('grafik klasemen medali: dua batang per PT (presentasi, poster), jumlah di tiap batang, logo di atas batang tertinggi', () => {
  const b = [
    { kode: '1', nama: 'Universitas A', peringkat: 1, emasPresentasi: 2, perakPresentasi: 0, perungguPresentasi: 0, emasPoster: 0, perakPoster: 0, perungguPoster: 0 },
    { kode: '002002', nama: 'Institut Teknologi Sepuluh Nopember', peringkat: 2, emasPresentasi: 1, perakPresentasi: 1, perungguPresentasi: 0, emasPoster: 0, perakPoster: 2, perungguPoster: 3 }];
  const o = opsiMedali(b, '002002', { logo: () => null });
  sama(o.xAxis.data, ['UA', 'ITS']);
  const isi = (stack) => o.series.filter((x) => x.stack === stack && !x.label).map((x) => [x.name, x.data]);
  sama(isi('presentasi'), [['Emas', [2, 1]], ['Perak', [0, 1]], ['Perunggu', [0, 0]]]);
  sama(isi('poster'), [['Emas', [0, 0]], ['Perak', [0, 2]], ['Perunggu', [0, 3]]]);
  benar(o.series.filter((x) => x.stack === 'poster' && !x.label).every((x) => x.itemStyle.decal), 'poster bergaris, tidak hanya dibedakan posisi');
  const jumlah = (stack) => { const x = o.series.find((y) => y.stack === stack && y.label); return [0, 1].map((k) => x.label.formatter({ dataIndex: k })); };
  sama([jumlah('presentasi'), jumlah('poster')], [['2', '2'], ['0', '5']]);
  sama(o.series.find((x) => x.type === 'scatter').data, [2, 5]);
  sama(o.legend.data.map((x) => x.name ?? x), ['Emas', 'Perak', 'Perunggu']);
  sama(o.legend.left, 0, 'di ponsel legenda tetap terlihat tanpa menggeser grafik');
  benar(o.tooltip.formatter([{ dataIndex: 1 }]).includes('Poster: 0 emas, 2 perak, 3 perunggu'));
  benar(o.xAxis.axisLabel.formatter('ITS', 1).startsWith('{kita|'), 'PT kita ditandai di sumbu');
});

test('menu antarhalaman ada di kepala ketiga halaman; dari dashboard dibuka di tab baru supaya data tidak hilang', async () => {
  for (const [h, kini] of [['index.html', './'], ['publik.html', 'publik.html'], ['nasional.html', 'nasional.html']]) {
    const doc = new DOMParser().parseFromString(await (await fetch(`../${h}`)).text(), 'text/html');
    const a = [...doc.querySelectorAll('.kepala nav.antar a')];
    sama(a.map((x) => x.getAttribute('href')), ['publik.html', 'nasional.html', './'], h);
    sama(a[2].textContent, 'Dashboard utama', h);
    sama(a.filter((x) => x.getAttribute('aria-current') === 'page').map((x) => x.getAttribute('href')), [kini], h);
    if (h === 'index.html') sama(a.slice(0, 2).map((x) => x.target), ['_blank', '_blank']);
  }
});

test('grafik rekap juara PIMNAS: satu batang per PT setinggi nilai juara umum, nomor juara di sumbu, PT kita emas', () => {
  const b = [
    { kode: '1', nama: 'Universitas A', peringkat: 1, nilai: 7.15, emas: 15, perak: 5, perunggu: 8 },
    { kode: '002002', nama: 'Institut Teknologi Sepuluh Nopember', peringkat: 2, nilai: 2.7, emas: 4, perak: 4, perunggu: 4 }];
  const o = opsiJuara(b, '002002', { logo: () => null });
  sama(o.series.length, 1);
  sama(o.series[0].data.map((x) => x.value), [7.15, 2.7]);
  benar(o.series[0].data[0].itemStyle.color !== o.series[0].data[1].itemStyle.color);
  sama(o.xAxis.data, ['1\nUA', '2\nITS']);
  benar(o.series[0].label.formatter({ dataIndex: 0, value: 7.15 }).endsWith('{nilai|7,15}'));
  benar(o.tooltip.formatter([{ dataIndex: 1 }]).includes('4 emas, 4 perak, 4 perunggu'));
});

test('singkatan PT: tidak ada PT lain yang tampil memakai singkatan resmi milik PT berbeda (ITERA bukan ITS)', () => {
  sama(['Institut Teknologi Sepuluh Nopember', 'Institut Teknologi Sumatera'].map(inisialPT), ['ITS', 'ITERA']);
  const salah = Object.values(NASIONAL.pt).map((p) => p.nama).filter((n) => { const s = inisialPT(n); return SINGKATAN[s] && SINGKATAN[s] !== n; });
  sama(salah, []);
});
