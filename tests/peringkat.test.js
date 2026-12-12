import { test, sama, benar } from './runner.js';
import { peringkatPT } from '../js/core/peringkat.js';
import { cocokkanKeTim } from '../js/core/calonAkun.js';

const pt = (kodePT, total, perBidang = {}) => ({ kodePT, nama: `PT ${kodePT}`, total, perBidang, dana: null });

test('peringkat: total dengan seri (1, 2, 2, 4)', () => {
  const r = peringkatPT([pt('A', 10), pt('B', 8), pt('C', 8), pt('002002', 5)], '002002');
  sama(r.total, { peringkat: 4, dari: 4, nilai: 5 });
  sama(peringkatPT([pt('A', 10), pt('B', 8), pt('C', 8)], 'C').total.peringkat, 2);
});
test('peringkat: PT kita tidak ada di rekap', () => {
  sama(peringkatPT([pt('A', 10)], '002002').total, { peringkat: null, dari: 1, nilai: 0 });
});
test('peringkat: per bidang hanya PT dengan judul di bidang itu', () => {
  const r = peringkatPT([pt('A', 3, { K: 3, RE: 0 }), pt('B', 2, { K: 1, RE: 1 }), pt('K', 1, { K: 0, RE: 1 })], 'K');
  sama(r.perBidang.K, { peringkat: null, dari: 2, nilai: 0 });
  sama(r.perBidang.RE, { peringkat: 1, dari: 2, nilai: 1 });
});
test('peringkat: 10 besar ditambah PT kita bila di luar 10 besar', () => {
  const daftar = Array.from({ length: 12 }, (_, i) => pt(`P${i}`, 20 - i)).concat(pt('002002', 1));
  const r = peringkatPT(daftar, '002002');
  sama(r.teratas.length, 11);
  sama(r.teratas[10], { kodePT: '002002', nama: 'PT 002002', total: 1, peringkat: 13 });
  sama(peringkatPT(daftar, 'P0').teratas.length, 10);
});
test('cocokkanKeTim: NIM didahulukan walau judul berubah', () => {
  const t1 = { id: 't1', judul: 'Judul Lama', bidang: 'KC', ketua: 'Andi Contoh' };
  const t2 = { id: 't2', judul: 'Judul Baru', bidang: 'KC', ketua: 'Lain' };
  const m = cocokkanKeTim([{ judul: 'Judul Baru', bidang: 'KC', ketua: 'ANDI CONTOH', nim: '5001' }], [t1, t2], { nrpKetua: new Map([['5001', t1]]) });
  sama(m.cocok.map((x) => [x.tim.id, x.cara]), [['t1', 'nim']]);
});
test('cocokkanKeTim: tanpa NRP, cara NIM dilewati', () => {
  const t1 = { id: 't1', judul: 'Judul Lama', bidang: 'KC', ketua: 'Andi Contoh' };
  const m = cocokkanKeTim([{ judul: 'Judul Lain', bidang: 'KC', ketua: 'ANDI  CONTOH', nim: '5001' }], [t1]);
  sama(m.cocok.map((x) => [x.tim.id, x.cara]), [['t1', 'ketua+bidang']]);
  benar(m.cocok[0].item.nim === '5001');
});
test('cocokkanKeTim: NIM ketua PDF = NRP anggota tim Liga (ketua berganti)', () => {
  const t1 = { id: 't1', judul: 'Judul Lama', bidang: 'KC', ketua: 'Lama' };
  const m = cocokkanKeTim([{ judul: 'Judul Baru', bidang: 'RE', ketua: 'BARU', nim: '5002' }], [t1],
    { nrpKetua: new Map(), nrpAnggota: new Map([['5002', t1]]) });
  sama(m.cocok.map((x) => [x.tim.id, x.cara]), [['t1', 'nim-anggota']]);
});
