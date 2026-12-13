import { test, sama, benar } from './runner.js';
import { ambil, kosongkan, setelKodePT } from '../js/state.js';
import { prosesWorkbook, prosesPdf } from '../js/ui/unggah.js';
import { hasilAkhir, rincian } from '../js/core/agregasi.js';
import { turunan } from '../js/ui/turunan.js';
import * as fp from './fixtures/pdfPengumuman.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';

test('hasilAkhir: null sebelum PDF diunggah', () => {
  kosongkan();
  sama(hasilAkhir(ambil()).map((x) => [x.kunci, x.nilai]), [['didanai', null], ['insentif', null], ['pimnas', null]]);
});
test('prosesPdf: tiga jenis masuk state, hasil akhir dari rekap PT kita', () => {
  kosongkan();
  sama(prosesPdf('pendanaan.pdf', fp.pendanaan).jenis, 'pendanaan');
  sama(prosesPdf('insentif.pdf', fp.insentif).jenis, 'insentif');
  sama(prosesPdf('pimnas.pdf', fp.pimnas).jenis, 'pimnas');
  const s = ambil();
  sama([s.pendanaan.rekap.length, s.pendanaan.judulKita.length, s.pendanaan.berkas], [3, 1, 'pendanaan.pdf']);
  sama(hasilAkhir(s).map((x) => [x.kunci, x.nilai, x.dana]), [['didanai', 27, 200000000], ['insentif', 13, 19500000], ['pimnas', 6, null]]);
  kosongkan();
});
test('prosesPdf: PDF lain ditolak dengan pesan', () => {
  kosongkan();
  const h = prosesPdf('hasil-penilaian.pdf', fp.pdfLain);
  sama(h.jenis, null);
  benar(h.peringatan[0].includes('jenis PDF tidak dikenali'), h.peringatan[0]);
  sama(ambil().pendanaan, null);
});
test('prosesPdf: unggah ulang mengganti, kode PT asing -> nilai 0', () => {
  kosongkan();
  prosesPdf('a.pdf', fp.pendanaan);
  prosesPdf('b.pdf', fp.pendanaan);
  sama(ambil().pendanaan.berkas, 'b.pdf');
  setelKodePT('999999');
  sama(ambil().kodePT, '999999');
  sama(hasilAkhir(ambil())[0].nilai, 0);
  kosongkan();
  sama(ambil().kodePT, '002002');
});
test('turunan: judul PT kita ditandai di tim Liga dan dihitung di rincian', () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  prosesPdf('p.pdf', fp.pendanaan);
  prosesPdf('m.pdf', fp.pimnas);
  const d = turunan(ambil());
  sama(d.hasil.didanai.cocok.map((x) => [x.tim.id, x.cara]), [['id-01', 'nim']]);
  sama(d.hasil.pimnas.cocok.map((x) => x.tim.id), ['id-08']);
  sama(d.tim.filter((t) => t.didanai).map((t) => t.id), ['id-01']);
  const kc = rincian(d.tim, 'bidang').find((r) => r.nama === 'PKM Karsa Cipta');
  sama([kc.didanai, kc.insentif, kc.pimnas], [1, 0, 1]);
  kosongkan();
});
import { rincianHasil } from '../js/core/agregasi.js';
test('rincianHasil: departemen dari NIM ketua di PDF, cadangan dari tim Liga, sisanya Tidak dikenal', () => {
  const perId = new Map([['a', { departemen: 'Dept Liga', fakultas: 'Fak Liga' }]]);
  const hasil = {
    didanai: { cocok: [{ item: { nim: '5009229001' }, tim: { id: 'a' } }, { item: { nim: '9952229001' }, tim: { id: 'a' } }], takCocok: [{ nim: '' }] },
    insentif: { cocok: [], takCocok: [{ nim: '5009239002' }] },
    pimnas: null,
  };
  const r = rincianHasil(hasil, perId, 'departemen');
  sama(r.map((x) => [x.nama, x.didanai, x.insentif, x.pimnas]), [['Teknik Fisika', 1, 1, 0], ['Dept Liga', 1, 0, 0], ['Tidak dikenal', 1, 0, 0]]);
  sama(rincianHasil(hasil, perId, 'fakultas').find((x) => x.nama === 'INDSYS').didanai, 1);
});
test('prosesPdf: PDF berjenis benar tetapi tanpa tabel rekap ditolak dan tidak menimpa data', () => {
  kosongkan();
  prosesPdf('baik.pdf', fp.pendanaan);
  const kosong = [{ butir: [{ s: 'Daftar Rekap Perguruan Tinggi Skema Pendanaan', x: 20, y: 50, w: 100 }], teks: 'Daftar Rekap Perguruan Tinggi Skema Pendanaan' }];
  const h = prosesPdf('rusak.pdf', kosong);
  sama(h.jenis, null);
  benar(h.peringatan[0].includes('rusak.pdf'));
  sama(ambil().pendanaan.berkas, 'baik.pdf');
  kosongkan();
});
