import { test, sama, benar } from './runner.js';
import { cariDepartemen } from '../js/core/rujukan.js';
import { RUJUKAN } from '../js/data/rujukan.js';

test('rujukan: awalan "Departemen " diabaikan', () => {
  sama(cariDepartemen('Departemen Teknik Fisika').departemen, 'Teknik Fisika');
});
test('rujukan: spasi dan kapital tidak berpengaruh', () => {
  sama(cariDepartemen('  teknik   fisika ').fakultas, cariDepartemen('Teknik Fisika').fakultas);
});
test('rujukan: alias nama prodi', () => {
  sama(cariDepartemen('Sains Aktuaria').departemen, 'Aktuaria');
  sama(cariDepartemen('Departemen Teknik Infrastruktur Sipil').hmd, 'HMDS');
  sama(cariDepartemen('Departemen Teknik Sipil').hmd, 'HMS');
});
test('rujukan: departemen tak dikenal -> null', () => {
  sama(cariDepartemen('Departemen Fiktif'), null);
  sama(cariDepartemen(''), null);
  sama(cariDepartemen(null), null);
});
test('rujukan: setiap baris lengkap', () => {
  benar(RUJUKAN.length > 0 && RUJUKAN.every((r) => r.departemen && r.fakultas && r.hmd));
});
test('rujukan: rujukan kustom bisa diberikan', () => {
  const r = [{ departemen: 'Contoh', fakultas: 'F', hmd: 'H', alias: ['Contoh Lama'] }];
  sama(cariDepartemen('Departemen Contoh Lama', r), { departemen: 'Contoh', fakultas: 'F', hmd: 'H' });
});
import { departemenDariNrp } from '../js/core/rujukan.js';
import { KODE_NRP } from '../js/data/kodeNrp.js';
test('rujukan: departemen dari 4 digit awal NRP', () => {
  const kode = [{ kode: '5049', prodi: 'S1 Contoh Kedokteran' }, { kode: '2040', prodi: 'S.Tr. Contoh Sipil' }];
  const rj = [{ departemen: 'Contoh Kedokteran', fakultas: 'F', hmd: 'H', alias: [] }, { departemen: 'Contoh Sipil Terapan', fakultas: 'V', hmd: 'S', alias: ['S.Tr. Contoh Sipil'] }];
  sama(departemenDariNrp('5049239001', kode, rj)?.departemen, 'Contoh Kedokteran');
  sama(departemenDariNrp('2040229010', kode, rj)?.departemen, 'Contoh Sipil Terapan');
  sama(departemenDariNrp('9999000000', kode, rj), null);
  sama(departemenDariNrp('', kode, rj), null);
});
test('rujukan: kode NRP bawaan untuk prodi yang induknya jelas terpetakan', () => {
  benar(KODE_NRP.length > 40);
  const harapan = { 2035: 'Teknik Infrastruktur Sipil', 2038: 'Teknik Mesin Industri', 2040: 'Teknik Elektro Otomasi', 2041: 'Teknik Kimia Industri',
    2042: 'Teknik Instrumentasi', 5010: 'Teknik Sistem dan Industri', 5049: 'Teknologi Kedokteran', 5050: 'Kimia', 5009: 'Teknik Fisika' };
  for (const [kode, dep] of Object.entries(harapan)) sama(departemenDariNrp(`${kode}221001`)?.departemen, dep, kode);
});
import { namaFakultas } from '../js/core/rujukan.js';
import { RUJUKAN as RUJ6 } from '../js/data/rujukan.js';
test('fakultas: nama lengkap + julukan; FKK menjadi MEDICS', () => {
  sama(namaFakultas('MEDICS'), 'Fakultas Kedokteran dan Kesehatan (MEDICS)');
  sama(namaFakultas('SCIENTICS'), 'Fakultas Sains dan Analitika Data (SCIENTICS)');
  sama(namaFakultas('Tidak dikenal'), 'Tidak dikenal');
  sama(RUJ6.filter((r) => r.fakultas === 'FKK').length, 0);
  benar(RUJ6.some((r) => r.fakultas === 'MEDICS'));
  sama([...new Set(RUJ6.map((r) => r.fakultas))].filter((f) => namaFakultas(f) === f), []);
});
import { departemenDariNrp as dariNrp7 } from '../js/core/rujukan.js';
test('prodi baru (2023-2025) terpetakan ke departemen induk menurut situs resmi ITS', () => {
  const peta = { '2058': 'Statistika Bisnis', '5051': 'Sistem Informasi', '5052': 'Statistika', '5053': 'Teknik Informatika', '5054': 'Teknik Informatika',
    '5056': 'Manajemen Bisnis', '5057': 'Teknik Mesin', '5059': 'Studi Pembangunan', '5060': 'Biologi', '5061': 'Teknik Geomatika' };
  sama(Object.fromEntries(Object.keys(peta).map((k) => [k, dariNrp7(`${k}249001`)?.departemen ?? null])), peta);
});
