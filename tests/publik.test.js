import { test, sama, benar } from './runner.js';
import { renderPublik, LINKTREE } from '../js/publik.js';
import { bangunStatistik } from '../js/core/statistik.js';
import { dbSintetis } from './fixtures/dbSintetis.js';

const stat = (o = {}) => ({ ...bangunStatistik(dbSintetis(), { ptKita: 'Institut Teknologi Sepuluh Nopember', kodePT: '002002', dibuat: '2026-12-18' }), ...o });
const wadah = () => { const d = document.createElement('div'); document.body.append(d); return d; };
const angkaPita = (d) => [...d.querySelectorAll('.perjalanan .tahap .angka')].map((e) => e.textContent);

test('publik: pemilih tahun (terbaru aktif), pita 5 tahap, "—" untuk tahap tanpa data, ganti tahun', () => {
  const d = wadah();
  renderPublik(d, stat());
  const tombol = [...d.querySelectorAll('.pilih-tahun button')];
  sama(tombol.map((b) => b.textContent), ['2025', '2024', '2023']);
  sama(tombol[0].getAttribute('aria-pressed'), 'true');
  sama(angkaPita(d), ['2', '2', '2', '2', '1']);
  tombol[2].click();
  sama(angkaPita(d), ['—', '—', '—', '2', '1']);
  sama(d.querySelector('.pilih-tahun button[aria-pressed="true"]').textContent, '2023');
  d.remove();
});

test('publik: tautan Linktree KSN persis, terbaru ditonjolkan, rel noopener', () => {
  const d = wadah();
  renderPublik(d, stat());
  const a = [...d.querySelectorAll('.linktree a')];
  sama(a.map((x) => x.getAttribute('href')), ['https://linktr.ee/kesatria2027', 'https://linktr.ee/kesatria2026', 'https://linktr.ee/kesatria2025']);
  benar(a.every((x) => (x.getAttribute('rel') || '').includes('noopener')));
  benar(a[0].classList.contains('utama'));
  sama(LINKTREE.length, 3);
  d.remove();
});

test('publik: spanduk DATA CONTOH; statistik belum ada -> keadaan kosong + Linktree; label berbahaya jadi teks', () => {
  const d = wadah();
  renderPublik(d, stat({ contoh: true }));
  benar(d.querySelector('.spanduk-contoh')?.textContent.includes('DATA CONTOH'));
  renderPublik(d, null);
  benar(d.textContent.includes('Statistik belum diterbitkan') && d.querySelectorAll('.linktree a').length === 3);
  renderPublik(d, stat({ pt: '<img src=x onerror=alert(1)>' }));
  sama(d.querySelector('img[onerror]'), null);
  benar(d.textContent.includes('Statistik belum diterbitkan'), 'nama PT berbahaya ditolak pemeriksaan');
  d.remove();
});
import { periksaStatistik } from '../js/core/statistik.js';
test('publik: berkas yang tidak lolos pemeriksaan tidak dirender (keadaan kosong); kategori kosong tanpa grafik', () => {
  const d = wadah();
  const s = stat();
  s.tahun[2].perFakultas.didanai['Ayu Contoh'] = 1;
  benar(!periksaStatistik(s).ok);
  renderPublik(d, s);
  benar(d.textContent.includes('Statistik belum diterbitkan') && !d.textContent.includes('Ayu Contoh'));
  const t = stat();
  t.tahun[2].perBidang = { didanai: {}, pimnas: {} };
  renderPublik(d, t);
  sama([...d.querySelectorAll('section h2')].filter((h) => h.textContent === 'Per bidang').length, 0);
  d.remove();
});

test('publik: bagian kosong tidak menulis "null"; tim tanpa fakultas disebut jumlahnya', () => {
  const d = wadah();
  const s = stat({ contoh: false });
  const t = s.tahun[2];
  t.tahap.didanai = 3;
  t.perFakultas = { didanai: { INDSYS: 2 }, pimnas: null };
  renderPublik(d, s);
  benar(!/null|undefined/.test(d.textContent));
  [...d.querySelectorAll('.pilih-tahun button')].find((b) => b.textContent === String(t.tahun)).click();
  benar(d.textContent.includes('Fakultas belum diketahui, tidak masuk grafik: 1 tim didanai.'), [...d.querySelectorAll('.kecil')].map((e) => e.textContent).join(' / '));
  t.perFakultas = { didanai: null, pimnas: null };
  renderPublik(d, s);
  [...d.querySelectorAll('.pilih-tahun button')].find((b) => b.textContent === String(t.tahun)).click();
  benar(!/null|undefined/.test(d.textContent));
  d.remove();
});
