import { test, sama, benar } from './runner.js';

async function fungsi(nama) {
  const kode = await (await fetch('../apps-script/ArsipDashboard.gs')).text();
  // eslint-disable-next-line no-new-func
  return new Function(`${kode}\nreturn ${nama};`)();
}

test('Apps Script gabungBaris_: tahun sama diganti, tahun lain dipertahankan', async () => {
  const gabungBaris_ = await fungsi('gabungBaris_');
  const master = [['tahun', 'id', 'judul'], [2023, 'R1', 'Lama 2023'], [2024, 'A1', 'Lama 2024']];
  const impor = [['tahun', 'id', 'judul'], [2024, 'B1', 'Baru 2024'], [2024, 'B2', 'Baru 2024 b']];
  sama(gabungBaris_(master, impor, 2024), [['tahun', 'id', 'judul'], [2023, 'R1', 'Lama 2023'], [2024, 'B1', 'Baru 2024'], [2024, 'B2', 'Baru 2024 b']]);
  sama(gabungBaris_([], impor, 2024), impor, 'master kosong -> salinan impor');
});

test('Apps Script gabungBaris_: kepala kolom berbeda -> galat', async () => {
  const gabungBaris_ = await fungsi('gabungBaris_');
  let pesan = '';
  try { gabungBaris_([['tahun', 'id']], [['tahun', 'judul']], 2024); } catch (e) { pesan = e.message; }
  benar(pesan.includes('kolom arsip tidak sama'), pesan);
});

test('Apps Script: impor arsip 1 tahun (sheet 2024_tim) dikenali', async () => {
  const pola = await fungsi('POLA_IMPOR_');
  sama([pola.test('2024_tim'), pola.test('2025_anggota'), pola.test('tim'), pola.test('2024_lain')], [true, true, false, false]);
});
test('Apps Script siapkanGabung_: semua sheet impor diperiksa dulu; satu tidak cocok -> galat sebelum ada yang ditulis', async () => {
  const siapkanGabung_ = await fungsi('siapkanGabung_');
  const master = { tim: [['tahun', 'id'], [2024, 'A1']], anggota: [['tahun', 'id', 'nama'], [2024, 'A1', 'X']] };
  const impor = [{ nama: '2025_tim', isi: [['tahun', 'id'], [2025, 'B1']] }, { nama: '2025_anggota', isi: [['tahun', 'nama'], [2025, 'Y']] }];
  let pesan = '';
  try { siapkanGabung_(master, impor); } catch (e) { pesan = e.message; }
  benar(pesan.includes('2025_anggota') && pesan.includes('kolom arsip tidak sama'), pesan);
  const ok = siapkanGabung_(master, [impor[0]]);
  sama([ok.hasil.tim, ok.tahun], [[['tahun', 'id'], [2024, 'A1'], [2025, 'B1']], [2025]]);
});
