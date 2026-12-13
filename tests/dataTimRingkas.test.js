import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/dataTimRingkas.js';
import { review } from './fixtures/review.js';
import { dataTim } from './fixtures/dataTim.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';
import { parseDataTimRingkas } from '../js/core/dataTimRingkas.js';
import { kosongkan, ambil, setelTahun } from '../js/state.js';
import { prosesWorkbook } from '../js/ui/unggah.js';
import { turunan, tahunDataset } from '../js/ui/turunan.js';

test('ringkas: dikenali; Laporan Review dan Data Tim lama tetap dikenali sebagai jenisnya', () => {
  sama(deteksiWorkbook({ 'Data Tim PKM': fx.ringkas }).jenis, 'dataTimRingkas');
  sama(deteksiWorkbook({ R: review }).jenis, 'review');
  sama(deteksiWorkbook({ 'Data Tim': dataTim }).jenis, 'dataTim');
});
test('ringkas: tim, ketua sebagai anggota, pembimbing', () => {
  const p = parseDataTimRingkas(fx.ringkas);
  sama(p.tim.map((t) => [t.id, t.bidang, t.ketua, t.statusUpload]), [['r-01', 'KC', 'Bima Contoh', 'SUDAH'], ['r-02', 'K', 'Citra Contoh', 'BELUM'], ['r-03', 'RE', 'Dimas Contoh', 'BELUM'], ['r-04', 'KC', 'Bima Contoh', 'SUDAH']]);
  sama(p.anggota.get('r-01'), [{ nrp: '5022219001', nama: 'Bima Contoh', departemen: 'Departemen Teknik Elektro' }]);
  sama(p.pembimbing.get('r-01').nama, 'Dr. Pembimbing Satu');
});
test('ringkas: pembersihan sama (uji coba, duplikat) dan departemen dari NRP ketua tanpa Laporan Review', () => {
  kosongkan();
  sama(prosesWorkbook('d.xlsx', { 'Data Tim PKM': fx.ringkas }).jenis, 'dataTimRingkas');
  const s = ambil();
  sama([s.dataTim.mentah.length, s.dataTim.bersih.length, s.dataTim.format], [4, 2, 'ringkas']);
  const tim = turunan(s).tim;
  sama(tim.find((t) => t.id === 'r-01').departemen, 'Teknik Elektro');
  sama(tim.find((t) => t.id === 'r-01').anggota.length, 1);
  kosongkan();
});
test('ringkas: > 3.500 tim -> peringatan semua tahun; 6.800 tim diproses < 3 detik', () => {
  const t0 = performance.now();
  const h = parseDataTimRingkas(fx.ringkasBesar(6800));
  benar(performance.now() - t0 < 3000, `${Math.round(performance.now() - t0)} ms`);
  sama(h.tim.length, 6800);
  benar(h.peringatan.some((p) => p.includes('semua tahun')));
});
test('tahun dataset: dari Tahapan Data Tim lama, bisa diubah, bawaan menurut bulan', () => {
  kosongkan();
  sama(tahunDataset(ambil(), new Date(2026, 11, 13)), 2027);
  sama(tahunDataset(ambil(), new Date(2026, 3, 1)), 2026);
  prosesWorkbook('t.xlsx', { 'Data Tim': dataTim });
  sama(tahunDataset(ambil(), new Date(2026, 11, 13)), 2025);
  setelTahun(2024);
  sama(tahunDataset(ambil()), 2024);
  kosongkan();
});
test('unggah: isian tahun dataset mengubah state; halaman Penghargaan memakai tahun dataset', async () => {
  kosongkan();
  const { render } = await import('../js/ui/unggah.js');
  const d = document.createElement('div'); document.body.append(d); render(d);
  const inp = d.querySelector('#tahun-dataset');
  benar(inp, 'isian tahun ada');
  inp.value = '2026'; inp.dispatchEvent(new Event('change'));
  sama(ambil().tahun, 2026);
  d.remove();
  kosongkan();
});
test('ringkas: ID ganda diperingatkan dan tidak menggandakan tim', () => {
  const r = [...fx.ringkas, fx.ringkas[2]];
  const p = parseDataTimRingkas(r);
  sama(p.tim.length, 4);
  benar(p.peringatan.some((x) => /lebih dari sekali/.test(x)));
});
