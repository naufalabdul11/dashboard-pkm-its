import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/calonAkun.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';
import { parseDataTim } from '../js/core/dataTim.js';
import { bersihkan } from '../js/core/bersih.js';
import { parseReview } from '../js/core/review.js';
import { parseCalonAkun, cocokkanCalon } from '../js/core/calonAkun.js';
import { hitungFunnel, gabungTim, rincian } from '../js/core/agregasi.js';

const p = parseDataTim(dataTim);
const b = bersihkan(p.tim);

test('calon: deteksi sheet Lampiran 1, Lampiran 2 diperingatkan', () => {
  const d = deteksiWorkbook(fx.workbook);
  sama([d.jenis, d.sheet], ['calonAkun', 'Lampiran 1']);
  benar(d.peringatan.some((w) => w.includes('Lampiran 2')), JSON.stringify(d.peringatan));
});
test('calon: header di bawah baris judul, baris kosong dilewati', () => {
  const c = parseCalonAkun(fx.lampiran1).calon;
  sama(c.length, 5);
  sama([c[0].no, c[0].bidang, c[0].ketua, c[0].departemen], [1, 'KC', 'Andi Contoh', 'Departemen Contoh Satu']);
});
test('calon: pencocokan berurutan judul+bidang, judul, ketua+bidang', () => {
  const m = cocokkanCalon(parseCalonAkun(fx.lampiran1).calon, b.bersih);
  sama(m.cocok.map((x) => [x.cara, x.tim.id]), [['judul+bidang', 'id-01'], ['judul+bidang', 'id-08'], ['judul', 'id-09'], ['ketua+bidang', 'id-10']]);
  sama(m.takCocok.map((c) => c.no), [5]);
});
test('calon: satu tim hanya dipakai sekali', () => {
  const c = parseCalonAkun(fx.lampiran1).calon;
  const m = cocokkanCalon([c[0], c[0]], b.bersih);
  sama([m.cocok.length, m.takCocok.length], [1, 1]);
});
test('funnel: 5 tahap, calon tanpa Data Tim tetap terhitung', () => {
  const c = parseCalonAkun(fx.lampiran1).calon;
  sama(hitungFunnel({ mentah: null, bersih: null, review: null, calon: c }).map((x) => x.nilai), [null, null, null, null, 5, null]);
  sama(hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: null }).map((x) => x.kunci), ['pendaftar', 'bersih', 'bernilai', 'minimal300', 'calonAkun', 'akun']);
});
test('rincian: kolom calonAkun menghitung tim bersih yang cocok', () => {
  const m = cocokkanCalon(parseCalonAkun(fx.lampiran1).calon, b.bersih);
  const g = gabungTim(b.bersih, parseReview(review).tim, undefined, new Set(m.cocok.map((x) => x.tim.id)));
  sama(g.filter((t) => t.calonAkun).map((t) => t.id).sort(), ['id-01', 'id-08', 'id-09', 'id-10']);
  sama(rincian(g, 'bidang').find((r) => r.nama === 'PKM Karsa Cipta').calonAkun, 2);
});
test('calon: ketua kosong tidak dicocokkan lewat ketua + bidang', () => {
  const tim = [{ id: 't1', judul: 'Judul Lain', bidang: 'PM', ketua: '' }];
  const calon = [{ no: 1, judul: 'Judul Berbeda', bidang: 'PM', ketua: '  ' }];
  const m = cocokkanCalon(calon, tim);
  sama([m.cocok.length, m.takCocok.length], [0, 1]);
});
test('calon: tahap judul+bidang dijalankan untuk semua calon dulu', () => {
  const tim = [{ id: 't1', judul: 'Judul X', bidang: 'K', ketua: 'A' }, { id: 't2', judul: 'Judul X', bidang: 'PM', ketua: 'B' }];
  const calon = [{ no: 1, judul: 'Judul X', bidang: 'RE', ketua: 'C' }, { no: 2, judul: 'judul x', bidang: 'K', ketua: 'D' }];
  const m = cocokkanCalon(calon, tim);
  sama(m.cocok.map((x) => [x.calon.no, x.tim.id, x.cara]), [[1, 't2', 'judul'], [2, 't1', 'judul+bidang']]);
});
