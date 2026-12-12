import { test, sama, benar } from './runner.js';
import { kosongkan } from '../js/state.js';
import { prosesWorkbook } from '../js/ui/unggah.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';

const gambar = async (modul) => {
  const { render } = await import(modul);
  const d = document.createElement('div');
  document.body.append(d);
  render(d);
  return d;
};
const nilaiKartu = (d) => [...d.querySelectorAll('.kartu-nilai')].map((e) => e.textContent);

test('ringkasan: tanpa data menampilkan ajakan unggah', async () => {
  kosongkan();
  const d = await gambar('../js/ui/ringkasan.js');
  benar(d.textContent.includes('Mulai dengan mengunggah Data Tim'), d.textContent.slice(0, 120));
  benar(d.querySelector('a[href="#unggah"]'));
  d.remove();
});
test('ringkasan: kartu terisi, tahap tanpa review ditandai', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  const d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiKartu(d), ['11', '8', '—', '—']);
  benar(d.textContent.includes('belum diunggah'));
  benar(d.querySelector('.grafik'));
  d.remove();
  kosongkan();
});
test('ringkasan: dengan review semua kartu terisi', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  const d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiKartu(d), ['11', '8', '2', '1']);
  benar(d.textContent.includes('50%'), 'persen ≥300 dari bernilai');
  d.remove();
  kosongkan();
});
test('liga: tiga bagian rincian dengan tabel dan grafik', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  const d = await gambar('../js/ui/liga.js');
  sama([...d.querySelectorAll('h3')].map((h) => h.textContent), ['Per bidang', 'Per departemen (departemen ketua)', 'Per fakultas']);
  sama(d.querySelectorAll('table').length, 3);
  sama(d.querySelectorAll('.grafik').length, 3);
  benar([...d.querySelectorAll('td')].some((td) => td.textContent === 'PKM Karsa Cipta'));
  d.remove();
  kosongkan();
});
test('liga: tanpa Data Tim menampilkan ajakan', async () => {
  kosongkan();
  const d = await gambar('../js/ui/liga.js');
  benar(d.querySelector('a[href="#unggah"]'));
  d.remove();
});
