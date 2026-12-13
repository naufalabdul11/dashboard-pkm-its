import { test, sama, benar } from './runner.js';
import { perangkingan } from './fixtures/perangkingan.js';
import { review } from './fixtures/review.js';
import { dataTim } from './fixtures/dataTim.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';
import { parsePerangkingan } from '../js/core/perangkingan.js';
import { kosongkan, ambil } from '../js/state.js';
import { prosesWorkbook } from '../js/ui/unggah.js';
import { timReview } from '../js/ui/turunan.js';
import { hitungFunnel } from '../js/core/agregasi.js';

test('perangkingan: dikenali, berbeda dari Laporan Review', () => {
  sama(deteksiWorkbook({ 'Data Review PKM': perangkingan }).jenis, 'perangkingan');
  sama(deteksiWorkbook({ R: review }).jenis, 'review');
});
test('perangkingan: satu baris per tim, nilai "567,5"/#N/A, 2 reviewer, ketua dan pembimbing', () => {
  const p = parsePerangkingan(perangkingan);
  sama(p.tim.map((t) => [t.id, t.nilaiRata, t.reviewDosen.filter((r) => r.nilai !== null).length]), [['id-01', 567.5, 2], ['id-04', null, 0], ['id-09', 410, 2]]);
  const t = p.tim[0];
  sama([t.bidang, t.ketua.nrp, t.ketua.departemen, t.anggota.length, t.pembimbing.nama, t.reviewDosen[0]], ['KC', '5001219001', 'Departemen Contoh Satu', 1, 'Dr. Pembimbing Satu', { nama: 'Dr. Reviewer A', nilai: 570, catatan: 'bagus' }]);
});
test('perangkingan + Laporan Review: nilai dari Perangkingan, anggota dari Review, peringatan nilai berbeda', () => {
  kosongkan();
  prosesWorkbook('t.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  const h = prosesWorkbook('p.xlsx', { 'Data Review PKM': perangkingan });
  benar(h.peringatan.some((x) => /1 ID.*berbeda/.test(x)), h.peringatan.join(' | '));
  const t = timReview(ambil()).find((x) => x.id === 'id-01');
  sama([t.nilaiRata, t.anggota.length], [567.5, 3]);
  sama(timReview(ambil()).filter((x) => x.id === 'id-08').length, 1, 'tim yang hanya ada di Review tetap ikut');
  kosongkan();
});
test('perangkingan tanpa Laporan Review: funnel bernilai dan >=300 terisi', () => {
  kosongkan();
  prosesWorkbook('t.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('p.xlsx', { 'Data Review PKM': perangkingan });
  const s = ambil();
  const f = Object.fromEntries(hitungFunnel({ mentah: s.dataTim.mentah, bersih: s.dataTim.bersih, review: timReview(s) }).map((x) => [x.kunci, x.nilai]));
  sama([f.bernilai, f.minimal300], [2, 2]);
  kosongkan();
});
test('perangkingan: semua baris dianggap sudah mengunggah (ekspor tahap Upload Proposal)', () => {
  sama(parsePerangkingan(perangkingan).tim.map((t) => t.statusUpload), ['SUDAH', 'SUDAH', 'SUDAH']);
});
