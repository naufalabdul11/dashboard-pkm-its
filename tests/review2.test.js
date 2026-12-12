import { test, sama } from './runner.js';
import { progresDosen, selisihNilai } from '../js/core/review.js';

// TimGabung buatan: reviewer = [[nama, nilai], ...]
const tim = (id, reviewer, status = 'SUDAH', nilaiRata = null) => ({
  id, judul: `Judul ${id}`, bidang: 'KC',
  review: reviewer === null ? null : {
    statusUpload: status, nilaiRata,
    reviewDosen: reviewer.map(([nama, nilai]) => ({ nama, nilai, catatan: '' })),
  },
});

test('progres: tugas, sudah, belum, belum unggah per dosen', () => {
  const p = progresDosen([
    tim('a', [['Dr. A', 500], ['Dr. B', 0]], 'SUDAH'),
    tim('b', [['Dr. A', null], ['Dr.  B ', 380]], 'BELUM'),
    tim('c', [], 'SUDAH'),
  ]);
  sama(p.dosen.map((d) => [d.nama, d.tugas, d.sudah, d.belum, d.belumUnggah, d.persen]),
    [['Dr. A', 2, 1, 1, 1, 50], ['Dr. B', 2, 1, 1, 0, 50]]);
  sama(p.tanpaReviewer, 1);
});
test('progres: tim tanpa data review dihitung tanpa reviewer', () => {
  sama(progresDosen([tim('a', null), tim('b', [['X', 400]])]).tanpaReviewer, 1);
});
test('progres: urut persen menaik lalu tugas menurun', () => {
  const p = progresDosen([
    tim('a', [['Lengkap', 400], ['Separuh', 300]]), tim('b', [['Lengkap', 500], ['Separuh', 0]]),
    tim('c', [['Kosong', null]]),
  ]);
  sama(p.dosen.map((d) => [d.nama, d.persen]), [['Kosong', 0], ['Separuh', 50], ['Lengkap', 100]]);
});
test('selisih: hanya nilai > 0, tiga reviewer = maks - min, urut menurun', () => {
  const s = selisihNilai([
    tim('x', [['A', 600], ['B', 450]]), tim('y', [['A', 500], ['B', 400]]),
    tim('z', [['A', 300], ['B', 0], ['C', 520]]), tim('w', [['A', 640]]), tim('v', null),
  ]);
  sama(s.map((t) => [t.id, t.selisih]), [['z', 220], ['x', 150]]);
  sama(s[0].nilai, [300, 520]);
});
test('selisih: batas eksklusif dan bisa diubah', () => {
  sama(selisihNilai([tim('y', [['A', 500], ['B', 400]])]).length, 0);
  sama(selisihNilai([tim('y', [['A', 500], ['B', 400]])], 99).length, 1);
});
import { belumDinilai } from '../js/core/review.js';
test('belum dinilai: tim bersih yang belum bernilai beserta alasannya', () => {
  const d = belumDinilai([
    tim('a', [['A', 500], ['B', 400]], 'SUDAH', 450),
    tim('b', [['A', null], ['B', 0]], 'SUDAH', 0),
    tim('c', [], 'BELUM', null),
    tim('d', null),
  ]);
  sama(d.map((t) => [t.id, t.statusUpload, t.reviewer, t.sudahMenilai]), [['b', 'SUDAH', 2, 0], ['c', 'BELUM', 0, 0], ['d', '', 0, 0]]);
});
