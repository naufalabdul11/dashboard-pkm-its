import { test, sama } from './runner.js';
import { rankingPerBidang } from '../js/core/ranking.js';

const g = (id, bidang, nilaiRata, judul) => ({
  id, judul, bidang, ketua: `Ketua ${id}`, departemen: 'Contoh',
  review: { nilaiRata, reviewDosen: [], statusUpload: 'SUDAH' },
});

test('ranking: urut nilai, seri berperingkat sama dan urut judul', () => {
  const r = rankingPerBidang([g('a', 'KC', 500, 'Beta'), g('b', 'KC', 600, 'Alfa'), g('c', 'KC', 500, 'Alfa'),
    g('d', 'KC', 0, 'Nol'), g('e', 'RE', 300, 'Satu'), g('f', null, 700, 'Tanpa bidang')]);
  sama(Object.keys(r), ['RE', 'KC']);
  sama(r.KC.map((t) => [t.peringkat, t.id]), [[1, 'b'], [2, 'c'], [2, 'a']]);
  sama(r.RE[0].peringkat, 1);
});
test('ranking: peringkat melompat setelah seri (1, 2, 2, 4)', () => {
  const r = rankingPerBidang([g('a', 'K', 600, 'A'), g('b', 'K', 500, 'B'), g('c', 'K', 500, 'C'), g('d', 'K', 400, 'D')]);
  sama(r.K.map((t) => t.peringkat), [1, 2, 2, 4]);
  sama(Object.keys(r.K[0]).sort(), ['departemen', 'id', 'judul', 'ketua', 'nilaiRata', 'peringkat']);
});
test('ranking: tim tanpa review tidak ikut', () => {
  sama(rankingPerBidang([{ id: 'x', judul: 'X', bidang: 'K', ketua: '', departemen: '', review: null }]), {});
});
