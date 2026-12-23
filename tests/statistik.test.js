import { test, sama, benar } from './runner.js';
import { bangunStatistik, periksaStatistik, keModul } from '../js/core/statistik.js';
import { dbSintetis } from './fixtures/dbSintetis.js';

const PT = 'Institut Teknologi Sepuluh Nopember';
function db() {
  const d = dbSintetis();
  d.get(2025).pt = [
    { tahun: 2025, jenis: 'pendanaan', kodePT: '001001', pt: 'Universitas Lain', total: 5, perBidang: '{}' },
    { tahun: 2025, jenis: 'pendanaan', kodePT: '002002', pt: PT, total: 3, perBidang: '{}' },
    { tahun: 2025, jenis: 'pendanaan', kodePT: '009009', pt: 'Universitas Ketiga', total: 1, perBidang: '{}' },
  ];
  d.get(2024).medali = [{ tahun: 2024, penilaian: 'presentasi', bidang: 'RE', kelas: '1', peringkat: 'emas', pt: PT, idTim: null }];
  return d;
}
const kunciSemua = (o, acc = new Set()) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { acc.add(k); kunciSemua(v, acc); } return acc; };

test('statistik: angka per tahun, null untuk tahap tanpa data, per bidang dan fakultas, peringkat dan medali', () => {
  const s = bangunStatistik(db(), { ptKita: PT, kodePT: '002002', dibuat: '2026-12-18' });
  sama([s.versi, s.contoh, s.dibuat, s.pt, s.tahun.map((t) => t.tahun)], [1, false, '2026-12-18', PT, [2023, 2024, 2025]]);
  const [t23, t24, t25] = s.tahun;
  sama([t23.tahap.pendaftar, t23.tahap.didanai, t23.tahap.pimnas], [null, 2, 1]);
  sama(t24.tahap, { pendaftar: 3, minimal300: 2, akun: 1, didanai: 1, insentif: 0, pimnas: 1 });
  sama(t23.perBidang.didanai, { RE: 1, K: 1 });
  sama(t24.perFakultas.didanai, { INDSYS: 1 });
  sama(t24.medali, { emas: 1, perak: 0, perunggu: 0 });
  sama(t23.medali, null);
  sama(t25.peringkat.pendanaan, { peringkat: 2, dari: 3 });
  sama(t24.peringkat.pendanaan, null);
  const k = kunciSemua(s);
  benar(!['judul', 'nama', 'nrp', 'departemen', 'id'].some((x) => k.has(x)), [...k].join(','));
  benar(!JSON.stringify(s).includes('Sekar') && !JSON.stringify(s).includes('Irigasi'));
});

test('periksaStatistik: lulus untuk hasil bangun; tolak nama, NRP (teks/angka), dan kunci asing', () => {
  const s = bangunStatistik(db(), { ptKita: PT, kodePT: '002002', dibuat: '2026-12-18' });
  sama(periksaStatistik(s), { ok: true, masalah: [] });
  const salin = () => JSON.parse(JSON.stringify(s));
  const a = salin(); a.tahun[0].catatan = 'Ayu Contoh';
  const b = salin(); b.tahun[1].perBidang.didanai.RE = '5003219001';
  const c = salin(); c.tahun[1].tahap.didanai = 5003219001;
  const d = salin(); d.tahun[2].perBidang.didanai['Ayu Contoh'] = 1;
  for (const x of [a, b, c, d]) benar(!periksaStatistik(x).ok, JSON.stringify(periksaStatistik(x)));
  benar(periksaStatistik(a).masalah.some((m) => m.includes('catatan')));
});

test('keModul: modul JS berisi export STATISTIK yang bisa dibaca kembali', () => {
  const s = bangunStatistik(db(), { ptKita: PT, kodePT: '002002', dibuat: '2026-12-18', contoh: true });
  const teks = keModul(s);
  benar(teks.includes('export const STATISTIK = '));
  const isi = teks.slice(teks.indexOf('= ') + 2, teks.lastIndexOf(';'));
  sama(JSON.parse(isi), s);
  sama(JSON.parse(isi).contoh, true);
});
test('periksaStatistik: nama PT harus berbentuk nama lembaga; keModul aman terhadap baris baru', () => {
  const s = bangunStatistik(db(), { ptKita: PT, kodePT: '002002', dibuat: '2026-12-18' });
  benar(!periksaStatistik({ ...s, pt: 'Ayu Contoh' }).ok, 'nama orang ditolak');
  benar(!periksaStatistik({ ...s, pt: 'Institut X\nalert(1)' }).ok);
  const teks = keModul({ ...s, pt: 'Institut X\u2028alert(1)\nlagi' });
  sama(teks.split('\n').length, 4, 'komentar tidak terpecah');
  benar(!/\u2028/.test(teks.split('\n')[0]));
});
test('statistik: peringkat null bila PT kita bernilai 0; tanpa rincian pendaftar', () => {
  const d = db();
  d.get(2025).pt.find((x) => x.kodePT === '002002').total = 0;
  const s = bangunStatistik(d, { ptKita: PT, kodePT: '002002', dibuat: '2026-12-18' });
  sama(s.tahun[2].peringkat.pendanaan, null);
  benar(!('pendaftar' in s.tahun[1].perBidang) && !('pendaftar' in s.tahun[1].perFakultas));
});

import { gabungStatistik } from '../js/core/statistik.js';
test('statistik: menerbitkan satu tahun tidak menghapus tahun lain; angka baru menang; contoh tidak dicampur', () => {
  const th = (tahun, didanai, pendaftar = null) => ({ tahun, tahap: { didanai, pendaftar }, perBidang: { didanai: null }, perFakultas: { didanai: null }, medali: null, peringkat: { pendanaan: null } });
  const lama = { versi: 1, contoh: false, pt: 'Institut A', tahun: [th(2024, 5, 90), { ...th(2025, 7, 80), medali: { emas: 1, perak: 0, perunggu: 0 } }] };
  const baru = { versi: 1, contoh: false, pt: 'Institut A', tahun: [th(2025, 8), th(2027, 3)] };
  const g = gabungStatistik(lama, baru);
  sama(g.tahun.map((t) => [t.tahun, t.tahap.didanai, t.tahap.pendaftar]), [[2024, 5, 90], [2025, 8, 80], [2027, 3, null]]);
  sama(g.tahun[1].medali.emas, 1);
  sama(gabungStatistik(lama, { ...baru, contoh: true }).tahun.length, 2);
  sama(gabungStatistik({ ...lama, contoh: true }, baru).tahun.length, 2);
});
