import { test, sama, benar } from './runner.js';
import { dataTim } from './fixtures/dataTim.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';
import { parseDataTim } from '../js/core/dataTim.js';
import { bersihkan } from '../js/core/bersih.js';

test('deteksi: sheet pertama yang cocok dipakai, sheet kembar diperingatkan', () => {
  const d = deteksiWorkbook({ 'Data Tim': dataTim, 'Hapus Test': dataTim });
  sama(d.jenis, 'dataTim');
  sama(d.sheet, 'Data Tim');
  benar(d.peringatan.length === 1 && d.peringatan[0].includes('Hapus Test'), JSON.stringify(d.peringatan));
});
test('deteksi: header tidak di baris pertama tetap dikenali', () => {
  const d = deteksiWorkbook({ X: [['Rekap'], [], ...dataTim] });
  sama(d.jenis, 'dataTim');
});
test('deteksi: sheet tak dikenal', () => {
  sama(deteksiWorkbook({ X: [['a', 'b']] }).jenis, null);
  sama(deteksiWorkbook({}).sheet, null);
});
test('dataTim: baris kosong dilewati, kolom dipetakan dari header', () => {
  const p = parseDataTim(dataTim);
  sama(p.tim.length, 11);
  sama(p.tim[0].id, 'id-01');
  sama(p.tim[0].bidang, 'KC');
  sama(p.tim[9].bidang, 'VGK');
});
test('dataTim: bidang tak dikenal diperingatkan, bukan dibuang', () => {
  const p = parseDataTim(dataTim);
  sama(p.tim[10].bidang, null);
  sama(p.tim[10].bidangAsli, 'Lomba Lain');
  benar(p.peringatan.some((w) => w.includes('Lomba Lain')), JSON.stringify(p.peringatan));
});
test('dataTim: urutan kolom berbeda tetap terbaca', () => {
  const urut = dataTim.map((r) => [r[3], r[0], r[1], r[2], r[4], r[5], r[6]]);
  sama(parseDataTim(urut).tim[0].bidang, 'KC');
  sama(parseDataTim(urut).tim[0].id, 'id-01');
});
test('bersih: uji coba, duplikat, dan judul beda bidang', () => {
  const b = bersihkan(parseDataTim(dataTim).tim);
  sama(b.dibuang.filter((d) => d.alasan === 'uji-coba').map((d) => d.tim.id), ['id-02', 'id-03']);
  sama(b.dibuang.filter((d) => d.alasan === 'duplikat').map((d) => d.tim.id), ['id-05']);
  sama(b.bersih.length, 8);
  sama(b.judulBedaBidang.map((g) => g.map((t) => t.id)), [['id-04', 'id-06']]);
});
test('bersih: judul memuat kata test di tengah tidak dianggap uji coba', () => {
  const b = bersihkan(parseDataTim(dataTim).tim);
  benar(b.bersih.some((t) => t.id === 'id-07'));
});
test('bersih: keterangan duplikat menyebut ID yang dipertahankan', () => {
  const b = bersihkan(parseDataTim(dataTim).tim);
  benar(b.dibuang.find((d) => d.alasan === 'duplikat').keterangan.includes('id-04'));
});
