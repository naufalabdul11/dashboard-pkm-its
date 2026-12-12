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
