import { test, sama, benar } from './runner.js';
import { review, reviewRamping } from './fixtures/review.js';
import { parseReview, bernilai, lulus300 } from '../js/core/review.js';

test('review: blok tim, anggota, dan ketua', () => {
  const r = parseReview(review);
  sama(r.tim.map((t) => t.id), ['id-01', 'id-04', 'id-08']);
  sama(r.tim[0].anggota.length, 3);
  sama(r.tim[0].ketua.nama, 'Andi Contoh');
  sama(r.tim[0].ketua.departemen, 'Departemen Contoh Satu');
  sama(r.tim[0].bidang, 'KC');
});
test('review: nilai dosen dengan koma desimal', () => {
  const r = parseReview(review);
  sama(r.tim[0].reviewDosen.map((x) => x.nilai), [567.5, 600]);
  sama(r.tim[0].reviewDosen.map((x) => x.nama), ['Dr. Reviewer A', 'Dr. Reviewer B']);
  sama(r.tim[0].reviewKsn.length, 1);
  sama(r.tim[0].pembimbing.nama, 'Dr. Pembimbing Satu');
  sama(r.tim[0].nilaiRata, 583.75);
});
test('review: #N/A dan status BELUM', () => {
  const t = parseReview(review).tim[1];
  sama(t.nilaiRata, null);
  sama(t.statusUpload, 'BELUM');
  sama(bernilai(t), false);
  sama(lulus300(t), false);
  sama(t.reviewDosen, []);
});
test('review: bernilai dan lulus300', () => {
  const r = parseReview(review);
  sama(bernilai(r.tim[0]), true);
  sama(lulus300(r.tim[0]), true);
  sama(bernilai(r.tim[2]), true);
  sama(lulus300(r.tim[2]), false);
});
test('review: kolom bersubjudul kosong tidak menggeser pemetaan', () => {
  const a = parseReview(review).tim[2];
  const b = parseReview(reviewRamping).tim[2];
  sama(a.ketua.departemen, 'Departemen Contoh Tiga');
  sama(b.ketua.departemen, 'Departemen Contoh Tiga');
  sama(b.reviewDosen.map((x) => x.nilai), [240, 260]);
});
test('review: ID ganda memakai blok pertama dan diperingatkan', () => {
  const r = parseReview(review);
  sama(r.tim.filter((t) => t.id === 'id-08').length, 1);
  sama(r.tim[2].anggota.length, 2);
  benar(r.peringatan.some((w) => w.includes('ganda')), JSON.stringify(r.peringatan));
});
test('review: baris berisi spasi di akhir tidak menambah anggota', () => {
  sama(parseReview(review).tim[2].anggota.length, 2);
});
