import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/hmd.js';
import { kodeHmd, parseDataHmd, TEMPLAT_KOLOM } from '../js/core/hmd.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';

test('kodeHmd: variasi nama di form 2025', () => {
  sama(['Himatekk', 'Himpunan Mahasiswa Teknik Lingkungan (HMTL)', 'HIMASTA-ITS', 'HIMATEKKOM ITS', 'Himpunanan Mahasiswa Mesin', 'Hima Sthapati',
    'Himpunan Mahasiswa Teknik Fisika', 'HIMADEV (Himpunan Mahasiswa Development Studies)', 'Himpunan Mahasiswa Diploma Sipil (HMDS)', 'Himatektro'].map((n) => kodeHmd(n)),
  ['HIMATEKK', 'HMTL', 'HIMASTA', 'HIMATEKKOM', 'HMM', 'HIMASTHAPATI', 'HMTF', 'HIMADEV', 'HMDS', 'HIMATEKTRO']);
  sama([kodeHmd('Himpunan Fiktif'), kodeHmd(''), kodeHmd(null)], [null, null, null]);
});
test('deteksi: templat dan form Data HMD dikenali', () => {
  sama(deteksiWorkbook({ Form: fx.form }).jenis, 'dataHmdForm');
  sama(deteksiWorkbook({ Templat: fx.templat }).jenis, 'dataHmdTemplat');
  sama(fx.templat[0], TEMPLAT_KOLOM);
});
test('form: angka pertama dari teks, ditandai perlu dicek, HMD tak dikenal diperingatkan', () => {
  const p = parseDataHmd(fx.form, 'form');
  sama(Object.keys(p.hmd).sort(), ['HIMATEKK', 'HIMKA', 'HMTF']);
  sama([p.hmd.HIMKA.mahasiswa, p.hmd.HIMKA.cek], [731, ['mahasiswa']]);
  sama([p.hmd.HMTF.mahasiswa, p.hmd.HMTF.database], [643, false]);
  sama([p.hmd.HIMATEKK.mahasiswa, p.hmd.HIMATEKK.pengurus, p.hmd.HIMATEKK.pengurusIkut, p.hmd.HIMATEKK.database, p.hmd.HIMATEKK.cek], [250, 135, 7, true, []]);
  sama([p.hmd.HIMATEKK.poin1, p.hmd.HIMATEKK.poin2], [null, null]);
  benar(p.peringatan.some((w) => w.includes('Himpunan Fiktif')));
});
test('templat: poin di luar 0-1 menjadi null dengan peringatan, isian kosong tetap null', () => {
  const p = parseDataHmd(fx.templat, 'templat');
  sama([p.hmd.HIMATEKK.poin1, p.hmd.HIMATEKK.poin2, p.hmd.HIMATEKK.mahasiswa], [0.7, 0.9, 720]);
  sama(p.hmd.HMTL.poin1, null);
  benar(p.peringatan.some((w) => w.includes('HMTL')));
  sama(p.hmd.HMTB.mahasiswa, null);
});
test('form: angka dengan pemisah ribuan ("1.250", "1,250 orang") dibaca 1250 dan bilangan tak bulat ditandai', () => {
  const f = [fx.formHeader,
    ['t', 'p', 'Himatekk', 'r', '0', '1', 'x', '-', 'x', '1.250', 135, 7, 'Ya', ''],
    ['t', 'p', 'HIMKA', 'r', '0', '1', 'x', '-', 'x', '1,250 orang', 145, 77, 'Ya', ''],
    ['t', 'p', 'HMTL', 'r', '0', '1', 'x', '-', 'x', '12,5', 50, 5, 'Ya', '']];
  const p = parseDataHmd(f, 'form');
  sama([p.hmd.HIMATEKK.mahasiswa, p.hmd.HIMKA.mahasiswa, p.hmd.HMTL.mahasiswa], [1250, 1250, 12.5]);
  sama([p.hmd.HIMATEKK.cek, p.hmd.HMTL.cek], [[], ['mahasiswa']]);
});
test('kodeHmd: kode yang memang berakhiran ITS (HIMABITS) tidak terpotong', () => {
  sama([kodeHmd('HIMABITS'), kodeHmd('Himabits ITS'), kodeHmd('HIMABITS-ITS')], ['HIMABITS', 'HIMABITS', 'HIMABITS']);
});
