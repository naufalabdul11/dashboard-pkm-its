import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/tempelan.js';
import { bacaTempelan } from '../js/core/tempelan.js';

test('tempelan HTML: header, sel bermultibaris, tombol, baris kosong', () => {
  const h = bacaTempelan({ html: fx.htmlUsulan });
  sama(h.kolom.slice(0, 3), ['No.', 'Pengusul', 'Judul']);
  sama(h.baris.length, 3);
  sama(h.baris[0][1], 'ANDI CONTOH - 5001219001\nS1 Fisika');
  sama(h.baris[1][1], 'GITA CONTOH - 5005219008\nS1 Teknik Elektro');
  sama(h.baris[2][8], 'Disetujui');
  sama(h.baris[0][9], 'Detail');
});
test('tempelan HTML: tabel tanpa thead, header dari baris pertama', () => {
  const h = bacaTempelan({ html: fx.htmlPelaporan });
  sama(h.kolom, ['No.', 'Pengusul', 'Judul', 'Skema', 'Laporan Akhir', 'Validasi Dosen Pendamping']);
  sama(h.baris[1][1], 'HANA CONTOH\n5009219003\nS1 Teknik Fisika');
});
test('tempelan teks: sel terpecah disambung kembali, satu baris per tim', () => {
  const t = bacaTempelan({ teks: fx.teksUsulan });
  sama(t.kolom[1], 'Pengusul');
  sama(t.baris.length, 3);
  sama(t.baris.map((b) => b[0]), ['1.', '2.', '3.']);
  sama(t.baris[0][1], 'ANDI CONTOH - 5001219001\nS1 Fisika');
  sama(t.baris[0][2], 'Sistem Irigasi Pintar Berbasis Sensor');
  sama(t.baris[1][6], 'Belum Submit');
});
test('tempelan: HTML didahulukan bila keduanya ada', () => {
  sama(bacaTempelan({ html: fx.htmlUsulan, teks: 'apa saja' }).baris.length, 3);
});
test('tempelan: teks bukan tabel menghasilkan nol baris', () => {
  sama(bacaTempelan({ teks: fx.bukanTabel }).baris, []);
  sama(bacaTempelan({ html: '<p>halo</p>', teks: fx.bukanTabel }).baris, []);
  sama(bacaTempelan({}).baris, []);
});
test('tempelan HTML: skrip dalam tempelan tidak dijalankan', () => {
  window.__diserang = false;
  bacaTempelan({ html: '<table><tr><td>1.</td><td><img src=x onerror="window.__diserang=true"></td></tr></table>' });
  benar(window.__diserang === false);
});
