import { test, sama, benar } from './runner.js';
import { bidangKelas, parseRiwayatKsn } from '../js/core/riwayat.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';
import { TABEL } from '../js/core/arsip.js';
import { workbook } from './fixtures/riwayatKsn.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';

test('bidangKelas: variasi nama bidang dan kelas PIMNAS', () => {
  sama(bidangKelas('RE2'), { bidang: 'RE', kelas: '2' });
  sama(bidangKelas('PKM-KC1'), { bidang: 'KC', kelas: '1' });
  sama(bidangKelas('PKM K 3'), { bidang: 'K', kelas: '3' });
  sama(bidangKelas('PKM-K (4)'), { bidang: 'K', kelas: '4' });
  sama(bidangKelas('PKM GFT'), { bidang: 'GFT', kelas: null });
  sama(bidangKelas('xyz'), { bidang: null, kelas: null });
});

test('riwayat KSN: tim per tahun, AI = insentif, tim pendanaan+PIMNAS tergabung lewat judul', () => {
  const { db, peringatan } = parseRiwayatKsn(workbook);
  sama([...db.keys()], [2023, 2024]);
  const t23 = db.get(2023).tim;
  const n = (arr, k) => arr.filter((x) => x[k] === true).length;
  sama([t23.length, n(t23, 'didanai'), n(t23, 'insentif'), n(t23, 'pimnas')], [4, 2, 1, 2]);
  const ayu = t23.find((x) => x.judul === 'Sensor Irigasi Tetes Hemat Air');
  sama([ayu.didanai, ayu.pimnas, ayu.bidang, ayu.departemen], [true, true, 'RE', 'Statistika']);
  const eka = t23.find((x) => x.judul === 'Alat Pengering Gabah Surya');
  sama([eka.didanai, eka.pimnas, eka.bidang], [false, true, 'KC']);
  benar(t23.every((x) => x.liga === null && x.nilai === null && x.akun === null));
  benar(t23.every((x) => Object.keys(x).join() === TABEL.tim.map((c) => c.kunci).join()));
  const ketua = db.get(2023).anggota.filter((a) => a.id === ayu.id);
  sama(ketua.map((a) => [a.urutan, a.nama]), [[1, 'Ayu Contoh'], [2, 'Bima Contoh']]);
  const t24 = db.get(2024).tim;
  sama([t24.length, n(t24, 'didanai'), n(t24, 'pimnas')], [1, 1, 1]);
  benar(peringatan.some((p) => p.includes('Eka') === false && p.includes('PIMNAS 2023')), peringatan.join(' | '));
});

test('riwayat KSN: sheet tanpa kolom Judul dilewati dengan peringatan', () => {
  const wb = { 'Pendanaan 2023': [['Bidang', 'Nama', 'NRP'], ['PKM RE', 'Ayu Contoh', 1]], 'PIMNAS 2024': workbook['PIMNAS 2024'] };
  const { db, peringatan } = parseRiwayatKsn(wb);
  benar(!db.has(2023) && db.has(2024));
  benar(peringatan.some((p) => p.includes('kolom Judul tidak ditemukan')), peringatan.join(' | '));
});

test('deteksi: database manual KSN dan arsip dikenali; format lama tetap', () => {
  sama(deteksiWorkbook(workbook).jenis, 'riwayatKsn');
  sama(deteksiWorkbook({ meta: [['kunci', 'nilai'], ['skema', 'dashboard-pkm-its'], ['versi', 1]], '2025_tim': [['tahun']] }).jenis, 'arsip');
  sama(deteksiWorkbook({ meta: [['kunci', 'nilai'], ['skema', 'lain']] }).jenis, 'arsip');
  sama(deteksiWorkbook({ 'Data Tim': dataTim }).jenis, 'dataTim');
  sama(deteksiWorkbook({ R: review }).jenis, 'review');
});
test('riwayat KSN: baris judul/tanda di atas kepala kolom dilewati', () => {
  const wb = { 'Pendanaan 2024': [['DATA SINTETIS – CONTOH'], [], ...workbook['Pendanaan 2024']] };
  const { db } = parseRiwayatKsn(wb);
  sama(db.get(2024)?.tim.length, 1);
});
import { parsePrestasiPimnas } from '../js/core/riwayat.js';
import { workbook as wbPrestasi } from './fixtures/prestasi.js';
test('rekap prestasi PIMNAS: medali PT kita per penilaian; tim tanpa medali tidak dicatat', () => {
  const m = parsePrestasiPimnas(wbPrestasi, { tahun: 2024, ptKita: 'Institut Teknologi Sepuluh Nopember' });
  sama(m.map((x) => [x.penilaian, x.bidang, x.kelas, x.peringkat]), [['presentasi', 'RE', '2', 'emas'], ['poster', 'RE', '2', 'perak'], ['poster', 'K', '4', 'perunggu']]);
  benar(m.every((x) => x.tahun === 2024 && x.pt === 'Institut Teknologi Sepuluh Nopember'));
  sama(m[0].judul, 'Sensor Irigasi Tetes Hemat Air');
  sama(deteksiWorkbook(wbPrestasi).jenis, 'prestasiPimnas');
});
