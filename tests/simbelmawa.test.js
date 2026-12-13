import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/tempelan.js';
import { bacaTempelan } from '../js/core/tempelan.js';
import { kenaliTempelan, normalkanBaris, gabungTempelan, ringkasUsulan, ringkasPelaporan, sisaWaktu } from '../js/core/simbelmawa.js';

const tUsulan = bacaTempelan({ html: fx.htmlUsulan });
const tLapor = bacaTempelan({ html: fx.htmlPelaporan });

test('simbel: kenali jenis tempelan, dengan atau tanpa header', () => {
  sama([kenaliTempelan(tUsulan), kenaliTempelan(tLapor)], ['usulan', 'pelaporan']);
  sama(kenaliTempelan({ kolom: null, baris: tUsulan.baris }), 'usulan');
  sama(kenaliTempelan({ kolom: null, baris: tLapor.baris }), 'pelaporan');
  sama(kenaliTempelan(bacaTempelan({ teks: fx.bukanTabel })), null);
});
test('simbel: normalisasi baris usulan', () => {
  const u = normalkanBaris('usulan', tUsulan).baris;
  sama(u.length, 3);
  sama([u[0].ketua, u[0].nim, u[0].prodi, u[0].bidang], ['ANDI CONTOH', '5001219001', 'S1 Fisika', 'KC']);
  sama([u[0].isianLengkap, u[0].submit, u[0].validasiDosen, u[0].validasiPimpinan], [true, true, 'Disetujui', 'Belum Diproses']);
  sama(u[1].kekurangan, ['Harap melengkapi luaran', 'Harap melengkapi biaya proposal']);
  sama([u[1].isianLengkap, u[1].submit], [false, false]);
  sama(u[2].bidang, 'RSH');
});
test('simbel: normalisasi baris pelaporan (pengusul tiga baris, skema PKM-xx)', () => {
  const l = normalkanBaris('pelaporan', tLapor).baris;
  sama(l.map((x) => [x.ketua, x.nim, x.prodi, x.bidang, x.validasiDosen]),
    [['ANDI CONTOH', '5001219001', 'S1 Fisika', 'KC', 'Disetujui'], ['HANA CONTOH', '5009219003', 'S1 Teknik Fisika', 'RSH', 'Belum Diproses']]);
});
test('simbel: tempelan tanpa header memakai urutan kolom bawaan', () => {
  sama(normalkanBaris('usulan', { kolom: null, baris: tUsulan.baris }).baris[1].submit, false);
});
test('simbel: gabung tempelan mengganti tim yang sama, menambah yang baru', () => {
  const a = normalkanBaris('usulan', tUsulan).baris;
  const baru = a.map((x) => (x.nim === '5005219008' ? { ...x, submit: true } : x));
  const g = gabungTempelan(gabungTempelan([], a.slice(0, 2)), baru);
  sama(g.length, 3);
  sama(g.find((x) => x.nim === '5005219008').submit, true);
  sama(g.map((x) => x.nim), ['5001219001', '5005219008', '5009219003']);
});
test('simbel: ringkasan usulan per bidang dan tim tertinggal', () => {
  const r = ringkasUsulan(normalkanBaris('usulan', tUsulan).baris);
  sama(r.total, 3);
  sama(r.perBidang.KC, { total: 2, isian: 1, submit: 1, validasiDosen: 1, validasiPimpinan: 0 });
  sama(r.tertinggal.map((x) => [x.nim, x.tahap]), [['5005219008', 'Isian belum lengkap'], ['5001219001', 'Disetujui dosen']]);
});
test('simbel: ringkasan pelaporan', () => {
  const r = ringkasPelaporan(normalkanBaris('pelaporan', tLapor).baris);
  sama([r.total, r.disetujui, r.belum], [2, 1, 1]);
  sama(r.perBidang.RSH, { total: 1, disetujui: 0 });
});
test('simbel: sisa waktu menuju tenggat', () => {
  sama(sisaWaktu('2025-02-28T23:59', new Date('2025-02-27T20:59')), { lewat: false, hari: 1, jam: 3 });
  sama(sisaWaktu('2025-02-28T23:59', new Date('2025-03-01T08:00')), { lewat: true, hari: 0, jam: 0 });
  sama(sisaWaktu('abc'), null);
  sama(sisaWaktu(''), null);
  sama(sisaWaktu(null), null);
});
test('teks biasa: NIM di baris sendiri (pelaporan) tidak memecah tim', () => {
  const t = bacaTempelan({ teks: fx.teksPelaporan });
  sama(t.baris.length, 2);
  const l = normalkanBaris(kenaliTempelan(t), t).baris;
  sama(l.map((x) => [x.ketua, x.nim, x.bidang, x.validasiDosen]), [['ANDI CONTOH', '5001219001', 'KC', 'Disetujui'], ['HANA CONTOH', '5009219003', 'RSH', 'Belum Diproses']]);
});
test('teks biasa: judul terbungkus ke baris berisi angka tahun tidak membuat tim baru', () => {
  const t = bacaTempelan({ teks: fx.teksJudulAngka });
  sama(t.baris.length, 2);
  sama(t.baris[0][2], 'Strategi Kota Pintar\n2045');
  sama(normalkanBaris('usulan', t).baris.map((x) => x.bidang), ['KC', 'KC']);
});
test('pengenalan: salinan Excel lain ditolak, dengan atau tanpa header', () => {
  sama(kenaliTempelan(bacaTempelan({ teks: fx.teksExcelLain })), null);
  sama(kenaliTempelan(bacaTempelan({ teks: fx.teksExcelLainTanpaHeader })), null);
});
