import { test, sama, benar } from './runner.js';
import { kosongkan, ambil } from '../js/state.js';
import { prosesPdf } from '../js/ui/unggah.js';
import * as fp from './fixtures/pdfPengumuman.js';
import { judulPerPT, bandingPT, daftarPTPengumuman } from '../js/core/strategi.js';

function muat() {
  kosongkan();
  prosesPdf('p.pdf', fp.pendanaan); prosesPdf('i.pdf', fp.insentif); prosesPdf('m.pdf', fp.pimnas);
  return ambil();
}

test('strategi: judul PT lain per jenis, tanpa NIM', () => {
  const s = muat();
  const j = judulPerPT(s, { kodePT: '001001', jenis: 'pimnas' });
  benar(j.length > 0 && j.every((x) => x.kodePT === '001001' && x.jenis === 'pimnas'));
  benar(j.every((x) => !('nim' in x)), 'NIM tidak ikut');
  sama(judulPerPT(s, { kodePT: '001001' }).map((x) => x.jenis).sort(), ['insentif', 'pimnas']);
  kosongkan();
});

test('strategi: perbandingan per bidang PT kita vs PT lain menjumlah sama dengan rekap', () => {
  const s = muat();
  const b = bandingPT(s, '002002', '001001');
  for (const [jenis, pdf] of [['pendanaan', 'pendanaan'], ['insentif', 'insentif'], ['pimnas', 'pimnas']]) {
    const tot = (k) => s[pdf].rekap.find((r) => r.kodePT === k)?.total ?? 0;
    sama([b.reduce((n, x) => n + x.a[jenis], 0), b.reduce((n, x) => n + x.b[jenis], 0)], [tot('002002'), tot('001001')], jenis);
  }
  benar(daftarPTPengumuman(s).some((p) => p.kodePT === '011055' && p.nama === 'Universitas Contoh A'));
  kosongkan();
});
