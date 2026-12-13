import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/pdfPengumuman.js';
import { deteksiPdf, parsePengumuman } from '../js/core/pengumuman.js';

const nol8 = { K: 0, KC: 0, KI: 0, PI: 0, PM: 0, RE: 0, RSH: 0, VGK: 0 };

test('pengumuman: deteksi jenis PDF', () => {
  sama([deteksiPdf(fx.pendanaan), deteksiPdf(fx.insentif), deteksiPdf(fx.pimnas), deteksiPdf(fx.pdfLain)], ['pendanaan', 'insentif', 'pimnas', null]);
});
test('pendanaan: rekap per PT, kode, nama dua baris, dana', () => {
  const p = parsePengumuman('pendanaan', fx.pendanaan);
  sama(p.rekap.length, 3);
  const its = p.rekap.find((r) => r.kodePT === '002002');
  sama([its.nama, its.total, its.dana], ['Institut Teknologi Sepuluh Nopember', 27, 200000000]);
  sama(its.perBidang, { ...nol8, K: 4, KC: 10, RE: 13 });
  sama(p.rekap[0].perBidang.PI, 1);
  sama(p.grandTotal, { judul: 31, dana: 227000000 });
});
test('pendanaan: daftar judul hanya baris PT kita', () => {
  sama(parsePengumuman('pendanaan', fx.pendanaan).judulKita,
    [{ bidang: 'KC', judul: 'Sistem Irigasi Pintar Berbasis Sensor', ketua: 'ANDI CONTOH', nim: '5001219001', dana: 7250000 }]);
});
test('insentif: kode tanpa nol di depan diisi 6 digit, AI/GFT', () => {
  const p = parsePengumuman('insentif', fx.insentif);
  sama(p.rekap.map((r) => r.kodePT), ['072015', '002002', '001001']);
  const its = p.rekap[1];
  sama([its.perBidang, its.total, its.dana], [{ AI: 8, GFT: 5 }, 13, 19500000]);
  sama(p.grandTotal, { judul: 16, dana: 24000000 });
  sama(p.judulKita, [{ bidang: 'GFT', judul: 'Gagasan Kota Pintar Masa Depan', ketua: 'HANA CONTOH', nim: '5001219009', dana: 1500000 }]);
});
test('pimnas: kode PT dari dalam sel nama, NIM dari dalam sel ketua', () => {
  const p = parsePengumuman('pimnas', fx.pimnas);
  sama(p.rekap.map((r) => [r.kodePT, r.nama, r.total]), [['002002', 'Institut Teknologi Sepuluh Nopember', 6], ['001001', 'Universitas Lain', 1]]);
  sama(p.rekap[0].perBidang.GFT, 2);
  sama(p.judulKita, [{ bidang: 'KC', judul: 'Robot Pembersih Panel Surya', ketua: 'GITA CONTOH', nim: '5001219008', dana: null }]);
});
test('pengumuman: kode PT asing -> judulKita kosong tanpa galat', () => {
  const p = parsePengumuman('pendanaan', fx.pendanaan, '999999');
  sama([p.judulKita.length, p.rekap.length], [0, 3]);
});
test('pengumuman: PDF lain tidak menghasilkan baris', () => {
  const p = parsePengumuman('pendanaan', fx.pdfLain);
  sama([p.rekap.length, p.judulKita.length], [0, 0]);
  benar(p.peringatan.length >= 1);
});
test('pengumuman: grand total bertitik ribuan dan grand total dari lampiran daftar judul', () => {
  const pend = fx.pendanaan.map((h) => ({ ...h, butir: h.butir.map((x) => (x.s === '31' && x.y === 160 ? { ...x, s: '1.031' } : x)) }));
  sama(parsePengumuman('pendanaan', pend).grandTotal.judul, 1031);
  const ins = fx.insentif.map((h, i) => (i === 2 ? { ...h, butir: [...h.butir, { s: 'Grand Total', x: 43, y: 160, w: 40 }, { s: '3.000.000', x: 588, y: 160, w: 36 }] } : h));
  const p = parsePengumuman('insentif', ins.map((h, i) => (i === 1 ? { ...h, butir: h.butir.filter((x) => !(x.y === 190)) } : h)));
  sama(p.grandTotal, { judul: null, dana: 3000000 });
});
test('pengumuman: peringatan bila jumlah rekap tidak sama dengan Grand Total, atau daftar judul PT kita tidak lengkap', () => {
  const pend = fx.pendanaan.map((h) => ({ ...h, butir: h.butir.map((x) => (x.s === '31' && x.y === 160 ? { ...x, s: '30' } : x)) }));
  const p = parsePengumuman('pendanaan', pend);
  benar(p.peringatan.some((w) => w.includes('Grand Total')), JSON.stringify(p.peringatan));
  benar(p.peringatan.some((w) => w.includes('27') && w.includes('1')), JSON.stringify(p.peringatan));
  const ok = parsePengumuman('insentif', fx.insentif.map((h, i) => (i === 1 ? { ...h, butir: h.butir.filter((x) => x.y !== 190) } : h)));
  benar(!ok.peringatan.some((w) => w.includes('Grand Total')), 'tanpa Grand Total judul: tidak ada peringatan Grand Total');
});
import { prosesPdf as prosesPdf5 } from '../js/ui/unggah.js';
import { kosongkan as kosongkan5, ambil as ambil5, setelKodePT as setelKodePT5 } from '../js/state.js';
import { judulPT } from '../js/ui/turunan.js';
test('pengumuman: judulSemua memuat semua PT (dengan kode dan nama PT); judulKita = PT kita', () => {
  const p = parsePengumuman('pendanaan', fx.pendanaan, '002002');
  sama(p.judulSemua.map((j) => j.kodePT), ['011055', '002002']);
  sama(p.judulSemua[0].pt, 'Universitas Contoh A');
  sama(p.judulKita.length, 1);
  const m = parsePengumuman('pimnas', fx.pimnas, '002002');
  benar(m.judulSemua.some((j) => j.kodePT === '001001'), JSON.stringify(m.judulSemua.map((j) => j.kodePT)));
});
test('ganti kode PT: daftar judul PT kita dihitung ulang tanpa unggah ulang', () => {
  kosongkan5();
  prosesPdf5('p.pdf', fx.pendanaan);
  sama(judulPT(ambil5(), 'pendanaan').map((j) => j.judul.slice(0, 13)), ['Sistem Irigas']);
  setelKodePT5('011055');
  sama(judulPT(ambil5(), 'pendanaan').map((j) => j.nim), ['1234567890']);
  kosongkan5();
});
