import { test, sama, benar } from './runner.js';
import { ambil, kosongkan, setelTenggat } from '../js/state.js';
import { prosesTempelan, kosongkanTempelan, prosesWorkbook } from '../js/ui/unggah.js';
import { hitungFunnel } from '../js/core/agregasi.js';
import { turunan } from '../js/ui/turunan.js';
import * as fx from './fixtures/tempelan.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';

test('prosesTempelan: usulan dan pelaporan masuk state, tempel ulang tidak menggandakan', () => {
  kosongkan();
  sama(prosesTempelan({ html: fx.htmlUsulan }).jenis, 'usulan');
  sama(prosesTempelan({ html: fx.htmlPelaporan }).jenis, 'pelaporan');
  sama(prosesTempelan({ teks: fx.teksUsulan }).jumlah, 3);
  sama([ambil().simbelmawa.usulan.length, ambil().simbelmawa.pelaporan.length], [3, 2]);
  kosongkan();
});
test('prosesTempelan: teks bukan tabel ditolak, state tidak berubah', () => {
  kosongkan();
  prosesTempelan({ html: fx.htmlUsulan });
  const h = prosesTempelan({ teks: fx.bukanTabel });
  sama(h.jenis, null);
  benar(h.peringatan[0].includes('bukan tabel Simbelmawa'), h.peringatan[0]);
  sama(ambil().simbelmawa.usulan.length, 3);
  kosongkanTempelan();
  sama(ambil().simbelmawa, null);
  kosongkan();
});
test('tenggat disimpan di state dan dihapus bersama semua data', () => {
  kosongkan();
  setelTenggat('2026-02-28T23:59');
  sama(ambil().tenggat, '2026-02-28T23:59');
  kosongkan();
  sama(ambil().tenggat, null);
});
test('funnel: tahap akun dari jumlah tim usulan', () => {
  const f = hitungFunnel({ mentah: null, bersih: null, review: null, akun: 3 });
  sama(f.find((x) => x.kunci === 'akun').nilai, 3);
});
test('turunan: tim usulan dicocokkan ke tim Liga', () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  prosesTempelan({ html: fx.htmlUsulan });
  const h = turunan(ambil()).hasil.simbelmawa;
  sama(h.cocok.map((x) => [x.item.nim, x.tim.id, x.cara]),
    [['5001211001', 'id-01', 'nim'], ['5005211008', 'id-08', 'judul+bidang'], ['5009211003', 'id-09', 'judul+bidang']]);
  kosongkan();
});
test('unggah: event paste di kotak tempel memproses HTML clipboard', async () => {
  kosongkan();
  const { render } = await import('../js/ui/unggah.js');
  const d = document.createElement('div');
  document.body.append(d);
  render(d);
  const kotak = d.querySelector('#tempel-simbel');
  benar(kotak, 'kotak tempel ada');
  const dt = new DataTransfer();
  dt.setData('text/html', fx.htmlUsulan);
  dt.setData('text/plain', fx.teksUsulan);
  kotak.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  benar(d.textContent.includes('3 tim usulan'), d.textContent.slice(0, 400));
  d.remove();
  kosongkan();
});
test('prosesTempelan: dikenali tetapi tanpa baris tim valid -> ditolak', () => {
  kosongkan();
  const h = prosesTempelan({ html: '<table><tr><th>No.</th><th>Pengusul</th><th>Judul</th><th>Isian identitas</th><th>Status Submit</th></tr><tr><td>1.</td><td></td><td></td><td>Isian identitas sudah lengkap</td><td>Sudah Submit</td></tr></table>' });
  sama(h.jenis, null);
  sama(ambil().simbelmawa, null);
});
