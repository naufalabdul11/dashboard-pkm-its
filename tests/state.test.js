import { test, sama, benar } from './runner.js';
import { ambil, setel, kosongkan, langgan } from '../js/state.js';
import { prosesWorkbook } from '../js/ui/unggah.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';

test('state: setel jenis sama mengganti, bukan menambah', () => {
  kosongkan();
  setel('dataTim', { berkas: 'a.xlsx' });
  setel('dataTim', { berkas: 'b.xlsx' });
  sama(ambil().dataTim.berkas, 'b.xlsx');
  kosongkan();
  sama(ambil().dataTim, null);
  sama(ambil().review, null);
});
test('state: pelanggan diberi tahu dan bisa berhenti', () => {
  kosongkan();
  let n = 0;
  const berhenti = langgan(() => n++);
  setel('review', { berkas: 'r.xlsx' });
  berhenti();
  setel('review', { berkas: 'r2.xlsx' });
  sama(n, 1);
  kosongkan();
});
test('unggah: Data Tim diproses dan dibersihkan', () => {
  kosongkan();
  const h = prosesWorkbook('contoh.xlsx', { 'Data Tim': dataTim });
  sama(h.jenis, 'dataTim');
  const s = ambil().dataTim;
  sama([s.berkas, s.sheet, s.mentah.length, s.bersih.length, s.dibuang.length], ['contoh.xlsx', 'Data Tim', 11, 8, 3]);
  kosongkan();
});
test('unggah: file yang sama dua kali tidak menggandakan data', () => {
  kosongkan();
  prosesWorkbook('contoh.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('contoh.xlsx', { 'Data Tim': dataTim });
  sama(ambil().dataTim.mentah.length, 11);
  kosongkan();
});
test('unggah: review tanpa Data Tim tetap dimuat', () => {
  kosongkan();
  sama(prosesWorkbook('r.xlsx', { Review: review }).jenis, 'review');
  sama(ambil().review.tim.length, 3);
  sama(ambil().dataTim, null);
  kosongkan();
});
test('unggah: format tak dikenal ditolak dengan pesan', () => {
  kosongkan();
  const h = prosesWorkbook('x.xlsx', { S: [['a', 'b']] });
  sama(h.jenis, null);
  benar(h.peringatan[0].includes('x.xlsx'));
  sama(ambil().dataTim, null);
});
test('unggah: halaman tidak menampilkan teks "null"', async () => {
  const { render } = await import('../js/ui/unggah.js');
  kosongkan();
  const d = document.createElement('div');
  render(d);
  benar(!d.textContent.includes('null'), d.textContent.slice(0, 200));
});
test('unggah: duplikat yang dinilai yang disimpan, urutan unggah apa pun', () => {
  // id-05 dijadikan duplikat id-01 (judul + bidang sama), dan nilai review id-01 dipindah ke id-05
  const dt = dataTim.map((r) => (r && r[0] === 'id-05' ? ['id-05', dataTim[1][1].toUpperCase(), r[2], dataTim[1][3], ...r.slice(4)] : r));
  const rv = review.map((r) => (r ? r.map((c) => (c === 'id-01' ? 'id-05' : c)) : r));
  for (const urut of [['t', 'r'], ['r', 't']]) {
    kosongkan();
    for (const u of urut) prosesWorkbook(`${u}.xlsx`, u === 't' ? { 'Data Tim': dt } : { Review: rv });
    const ids = ambil().dataTim.bersih.map((t) => t.id);
    benar(ids.includes('id-05') && !ids.includes('id-01'), `${urut}: ${ids}`);
  }
  kosongkan();
});
