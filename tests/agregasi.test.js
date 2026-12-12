import { test, sama, benar } from './runner.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';
import { parseDataTim } from '../js/core/dataTim.js';
import { bersihkan } from '../js/core/bersih.js';
import { parseReview } from '../js/core/review.js';
import { hitungFunnel, gabungTim, rincian, TIDAK_DIKENAL, departemenTakDikenal } from '../js/core/agregasi.js';

const p = parseDataTim(dataTim);
const b = bersihkan(p.tim);
const r = parseReview(review);
const RJ = [
  { departemen: 'Contoh Satu', fakultas: 'Fakultas A', hmd: 'HMA', alias: [] },
  { departemen: 'Contoh Tiga', fakultas: 'Fakultas B', hmd: 'HMB', alias: [] },
];

test('funnel: empat tahap, tahap tanpa data bernilai null', () => {
  const f = hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: null });
  sama(f.map((x) => x.kunci), ['pendaftar', 'bersih', 'bernilai', 'minimal300', 'calonAkun', 'akun']);
  sama(f.map((x) => x.nilai), [11, 8, null, null, null, null]);
});
test('funnel: dengan review, hanya tim bersih yang dihitung', () => {
  const f = hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: r.tim });
  sama(f.map((x) => x.nilai), [11, 8, 2, 1, null, null]);
});
test('funnel: belum ada data sama sekali', () => {
  sama(hitungFunnel({ mentah: null, bersih: null, review: null }).map((x) => x.nilai), [null, null, null, null, null, null]);
});
test('funnel: hasil deterministik untuk input yang sama', () => {
  const a = hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: r.tim });
  sama(hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: r.tim }), a);
});
test('gabung: departemen ketua -> fakultas & HMD, sisanya Tidak dikenal', () => {
  const g = gabungTim(b.bersih, r.tim, RJ);
  const t1 = g.find((t) => t.id === 'id-01');
  sama([t1.departemen, t1.fakultas, t1.hmd], ['Contoh Satu', 'Fakultas A', 'HMA']);
  const t9 = g.find((t) => t.id === 'id-09');
  sama([t9.departemen, t9.fakultas, t9.review], [TIDAK_DIKENAL, TIDAK_DIKENAL, null]);
  benar(g.every((t) => t.departemen !== undefined));
});
test('gabung: tanpa review tetap menghasilkan semua tim', () => {
  sama(gabungTim(b.bersih, null, RJ).length, 8);
});
test('rincian per bidang: jumlah = tim bersih, Tidak dikenal paling bawah', () => {
  const rb = rincian(gabungTim(b.bersih, r.tim, RJ), 'bidang');
  sama(rb.reduce((s, x) => s + x.pendaftar, 0), 8);
  sama(rb[rb.length - 1].nama, TIDAK_DIKENAL);
  const kc = rb.find((x) => x.nama === 'PKM Karsa Cipta');
  sama([kc.pendaftar, kc.bernilai, kc.minimal300, kc.persen300], [2, 2, 1, 50]);
});
test('rincian per fakultas: urut menurun dan persen 0 bila belum bernilai', () => {
  const rf = rincian(gabungTim(b.bersih, r.tim, RJ), 'fakultas');
  sama(rf.map((x) => x.nama), ['Fakultas A', 'Fakultas B', TIDAK_DIKENAL]);
  sama(rf.find((x) => x.nama === TIDAK_DIKENAL).persen300, 0);
});

test('departemen tak dikenal: nama asli dan jumlah tim disebutkan', () => {
  sama(departemenTakDikenal(b.bersih, r.tim, RJ), [{ nama: 'Departemen Contoh Dua', jumlah: 1 }]);
  sama(departemenTakDikenal(b.bersih, null, RJ), []);
});
test('gabungTim: departemen ketua dari kode NRP; teks SIM hanya cadangan', () => {
  const bersih = [{ id: 'x', judul: 'A', bidang: 'RE' }, { id: 'y', judul: 'B', bidang: 'RE' }, { id: 'z', judul: 'C', bidang: 'RE' }];
  const ketua = (nrp, departemen) => ({ anggota: [], ketua: { nrp, nama: 'N', departemen } });
  const review = [
    { id: 'x', ...ketua('5049221001', 'Departemen Teknik Biomedik') }, // NRP Teknologi Kedokteran, SIM salah catat
    { id: 'y', ...ketua('5052221001', 'Departemen Statistika') }, // kode NRP belum dipetakan -> teks SIM
    { id: 'z', ...ketua('', 'Departemen Fiktif') },
  ];
  sama(gabungTim(bersih, review).map((t) => [t.departemen, t.hmd]), [['Teknologi Kedokteran', 'HMTK'], ['Statistika', 'HIMASTA'], [TIDAK_DIKENAL, TIDAK_DIKENAL]]);
  sama(departemenTakDikenal(bersih, review), [{ nama: 'Departemen Fiktif', jumlah: 1 }]);
});
