import { test, sama, benar } from './runner.js';
import { kosongkan } from '../js/state.js';
import { prosesWorkbook } from '../js/ui/unggah.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';
import * as fxCalon from './fixtures/calonAkun.js';
import { parseBatas } from '../js/ui/review.js';
import { prosesPdf } from '../js/ui/unggah.js';
import * as fp from './fixtures/pdfPengumuman.js';

const gambar = async (modul) => {
  const { render } = await import(modul);
  const d = document.createElement('div');
  document.body.append(d);
  render(d);
  return d;
};
// kartu di baris kartu pertama (Ringkasan: funnel; Review/Pendanaan: satu-satunya baris)
const nilaiKartu = (d) => [...(d.querySelector('.kartu-baris') || d).querySelectorAll('.kartu-nilai')].map((e) => e.textContent);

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
  sama(nilaiKartu(d), ['11', '8', '—', '—', '—', '—']);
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
  sama(nilaiKartu(d), ['11', '8', '2', '1', '—', '—']);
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
test('ringkasan: review tanpa satu pun tim bernilai tidak crash', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  const nol = review.map((r, i) => (i >= 2 && r[1] ? r.map((c, j) => (j === 16 ? 0 : c)) : r));
  prosesWorkbook('r.xlsx', { R: nol });
  const d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiKartu(d), ['11', '8', '0', '0', '—', '—']);
  benar(!d.textContent.includes('gagal'));
  d.remove();
  kosongkan();
});

test('liga: departemen tak dikenal diperingatkan dengan namanya', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  // kode NRP fiktif (99xx): departemen hanya bisa dari teks SIM, yang tidak ada di rujukan
  prosesWorkbook('r.xlsx', { R: review.map((r) => (r ? r.map((c) => (/^50\d{8}$/.test(String(c)) ? `99${String(c).slice(2)}` : c)) : r)) });
  const d = await gambar('../js/ui/liga.js');
  benar(d.textContent.includes('Departemen Contoh Satu'), 'nama departemen tak dikenal harus muncul');
  benar(d.textContent.includes('js/data/rujukan.js'));
  d.remove();
  kosongkan();
});

const muatSemua = (calon = true) => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  if (calon) prosesWorkbook('c.xlsx', fxCalon.workbook);
};
const barisTabel = (tabelEl) => tabelEl.querySelectorAll('tbody tr').length;

test('parseBatas: angka valid diterima, selain itu kembali ke 100 dengan pesan', () => {
  sama(parseBatas('150'), { batas: 150, pesan: null });
  sama(parseBatas('0'), { batas: 0, pesan: null });
  for (const t of ['abc', '-5', '', '12.5']) {
    const h = parseBatas(t);
    sama(h.batas, 100, t);
    benar(h.pesan, `pesan untuk "${t}"`);
  }
});
test('review: tanpa Laporan Review menampilkan ajakan', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  const d = await gambar('../js/ui/review.js');
  benar(d.querySelector('a[href="#unggah"]'));
  d.remove();
  kosongkan();
});
test('review: kartu, tabel, dan pilihan bidang', async () => {
  muatSemua();
  const d = await gambar('../js/ui/review.js');
  sama(nilaiKartu(d), ['4', '4', '0', '6']);
  sama(d.querySelectorAll('table').length, 4);
  benar([...d.querySelectorAll('select option')].some((o) => o.textContent === 'PKM Karsa Cipta'));
  benar(d.querySelectorAll('.grafik').length >= 1);
  d.remove();
  kosongkan();
});
test('review: mengubah batas selisih menggambar ulang tabel', async () => {
  muatSemua();
  const d = await gambar('../js/ui/review.js');
  const tabelSelisih = () => d.querySelector('#tabel-selisih');
  sama(barisTabel(tabelSelisih()), 0);
  const input = d.querySelector('#batas-selisih');
  input.value = '0';
  input.dispatchEvent(new Event('input'));
  sama(barisTabel(tabelSelisih()), 2);
  input.value = 'xyz';
  input.dispatchEvent(new Event('input'));
  sama(barisTabel(tabelSelisih()), 0);
  benar(d.textContent.includes('Batas tidak valid'));
  d.remove();
  kosongkan();
});
test('review: ranking menandai calon akun', async () => {
  muatSemua();
  const d = await gambar('../js/ui/review.js');
  const rk = d.querySelector('#tabel-ranking');
  sama(barisTabel(rk), 2);
  sama([...rk.querySelectorAll('tbody tr')].map((tr) => tr.lastElementChild.textContent), ['✓', '✓']);
  d.remove();
  kosongkan();
});
test('ringkasan: calon diunggah sebelum Data Tim tetap tampil', async () => {
  kosongkan();
  prosesWorkbook('c.xlsx', fxCalon.workbook);
  const d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiKartu(d), ['—', '—', '—', '—', '5', '—']);
  d.remove();
  kosongkan();
});
test('ringkasan: kartu calon menyebut jumlah yang cocok', async () => {
  muatSemua();
  const d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiKartu(d)[4], '5');
  benar(d.textContent.includes('4 cocok dengan Data Tim'));
  d.remove();
  kosongkan();
});
test('liga: kolom Calon akun ada di ketiga tabel', async () => {
  muatSemua();
  const d = await gambar('../js/ui/liga.js');
  sama([...d.querySelectorAll('th')].filter((th) => th.textContent === 'Calon akun').length, 3);
  d.remove();
  kosongkan();
});
test('unggah: calon tidak cocok dilaporkan', async () => {
  muatSemua();
  const d = await gambar('../js/ui/unggah.js');
  benar(d.textContent.includes('Judul Tidak Ada Di Data Tim'));
  benar(d.textContent.includes('Pengumuman calon akun Simbelmawa (ITS)'));
  d.remove();
  kosongkan();
});
test('review: tabel proposal belum dinilai', async () => {
  muatSemua();
  const d = await gambar('../js/ui/review.js');
  const t = d.querySelector('#tabel-belum-dinilai');
  benar(t, 'tabel belum dinilai ada');
  sama(t.querySelectorAll('tbody tr').length, 6);
  d.remove();
  kosongkan();
});

const muatPdf = () => { prosesPdf('p.pdf', fp.pendanaan); prosesPdf('i.pdf', fp.insentif); prosesPdf('m.pdf', fp.pimnas); };
const nilaiHasil = (d) => [...d.querySelectorAll('#kartu-hasil .kartu-nilai')].map((e) => e.textContent);

test('pendanaan: tanpa PDF menampilkan ajakan', async () => {
  kosongkan();
  const d = await gambar('../js/ui/pendanaan.js');
  benar(d.querySelector('a[href="#unggah"]'));
  d.remove();
});
test('pendanaan: kartu, peringkat, dan tabel tim PT kita', async () => {
  muatSemua();
  muatPdf();
  const d = await gambar('../js/ui/pendanaan.js');
  sama(nilaiKartu(d), ['27', '13', '6', '1']);
  benar(d.textContent.includes('Institut Teknologi Sepuluh Nopember'));
  const t = d.querySelector('#tabel-tim-kita');
  sama(t.querySelectorAll('tbody tr').length, 3);
  benar(t.textContent.includes('Sistem Irigasi Pintar Berbasis Sensor'));
  benar(d.querySelectorAll('.grafik').length >= 3);
  d.remove();
  kosongkan();
});
test('pendanaan: kode PT asing -> tidak ditemukan, tanpa galat', async () => {
  muatSemua();
  muatPdf();
  const d = await gambar('../js/ui/pendanaan.js');
  const input = d.querySelector('#kode-pt');
  input.value = '999999';
  input.dispatchEvent(new Event('change'));
  benar(d.textContent.includes('tidak ditemukan'), d.textContent.slice(0, 300));
  sama(nilaiKartu(d), ['0', '0', '0', '—']);
  d.remove();
  kosongkan();
});
test('ringkasan: kartu hasil akhir', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  let d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiHasil(d), ['—', '—', '—']);
  d.remove();
  muatPdf();
  d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiHasil(d), ['27', '13', '6']);
  d.remove();
  kosongkan();
});
test('liga: kolom Didanai, Insentif, PIMNAS', async () => {
  muatSemua();
  muatPdf();
  const d = await gambar('../js/ui/liga.js');
  sama(['Didanai', 'Insentif', 'PIMNAS'].map((k) => [...d.querySelectorAll('th')].filter((th) => th.textContent === k).length), [3, 3, 3]);
  d.remove();
  kosongkan();
});
import * as ft from './fixtures/tempelan.js';
import { prosesTempelan } from '../js/ui/unggah.js';
import { setelTenggat } from '../js/state.js';

test('simbelmawa: tanpa tempelan menampilkan ajakan', async () => {
  kosongkan();
  const d = await gambar('../js/ui/simbelmawa.js');
  benar(d.querySelector('a[href="#unggah"]'));
  d.remove();
});
test('simbelmawa: kartu tahap, tenggat kosong, tim tertinggal', async () => {
  kosongkan();
  prosesTempelan({ html: ft.htmlUsulan });
  const d = await gambar('../js/ui/simbelmawa.js');
  sama(nilaiKartu(d), ['3', '2', '2', '2', '1', '—']);
  const t = d.querySelector('#tabel-tertinggal');
  sama(t.querySelectorAll('tbody tr').length, 2);
  benar(t.textContent.includes('Harap melengkapi luaran'));
  benar(t.textContent.includes('Teknik Elektro'), 'departemen dari NIM');
  benar(d.querySelectorAll('.grafik').length >= 1);
  d.remove();
  kosongkan();
});
test('simbelmawa: tenggat lewat dan tenggat mendatang', async () => {
  kosongkan();
  prosesTempelan({ html: ft.htmlUsulan });
  setelTenggat('2020-01-01T00:00');
  let d = await gambar('../js/ui/simbelmawa.js');
  sama(nilaiKartu(d)[5], 'Tenggat terlewat');
  d.remove();
  const besok = new Date(Date.now() + 26 * 3600000 + 60000);
  const pad = (n) => String(n).padStart(2, '0');
  setelTenggat(`${besok.getFullYear()}-${pad(besok.getMonth() + 1)}-${pad(besok.getDate())}T${pad(besok.getHours())}:${pad(besok.getMinutes())}`);
  d = await gambar('../js/ui/simbelmawa.js');
  sama(nilaiKartu(d)[5], '1 hari 2 jam');
  d.remove();
  kosongkan();
});
test('simbelmawa: bagian pelaporan', async () => {
  kosongkan();
  prosesTempelan({ html: ft.htmlPelaporan });
  const d = await gambar('../js/ui/simbelmawa.js');
  sama(d.querySelectorAll('#tabel-pelaporan-belum tbody tr').length, 1);
  d.remove();
  kosongkan();
});
test('ringkasan: kartu akun dari tempelan', async () => {
  kosongkan();
  prosesTempelan({ html: ft.htmlUsulan });
  const d = await gambar('../js/ui/ringkasan.js');
  sama(nilaiKartu(d)[5], '3');
  d.remove();
  kosongkan();
});
import * as fh from './fixtures/hmd.js';
import * as fpn from './fixtures/penilaian.js';
import { ambil } from '../js/state.js';
import { barisTemplat } from '../js/ui/penghargaan.js';
import { TEMPLAT_KOLOM } from '../js/core/hmd.js';

test('penghargaan: tanpa Data Tim menampilkan ajakan', async () => {
  kosongkan();
  const d = await gambar('../js/ui/penghargaan.js');
  benar(d.querySelector('a[href="#unggah"]'));
  d.remove();
});
test('penghargaan: enam kategori tampil, kelengkapan menandai Data HMD belum ada', async () => {
  muatSemua();
  muatPdf();
  const d = await gambar('../js/ui/penghargaan.js');
  sama(d.querySelectorAll('[data-kategori]').length, 6);
  const k = d.querySelector('#kelengkapan');
  benar(/✗[^✓✗]*Data HMD/.test(k.textContent), k.textContent);
  benar(/✓[^✓✗]*Pengumuman skema pendanaan/.test(k.textContent), k.textContent);
  benar(d.querySelector('#unduh-templat-hmd'));
  d.remove();
  kosongkan();
});
test('unggah: templat/form Data HMD dan PDF Hasil Penilaian masuk state', () => {
  kosongkan();
  sama(prosesWorkbook('hmd.xlsx', { Templat: fh.templat }).jenis, 'dataHmdTemplat');
  sama(Object.keys(ambil().dataHmd.hmd).sort(), ['HIMATEKK', 'HMTB', 'HMTL']);
  sama(prosesWorkbook('form.xlsx', { Form: fh.form }).jenis, 'dataHmdForm');
  sama(ambil().dataHmd.jenis, 'form');
  const p = prosesPdf('hp.pdf', fpn.penilaian);
  sama([p.jenis, ambil().penilaian.tahun, ambil().penilaian.proposal.length], ['penilaian', 2024, 2]);
  kosongkan();
});
test('templat Data HMD: semua HMD rujukan, terisi dari Data HMD yang dimuat', () => {
  kosongkan();
  prosesWorkbook('hmd.xlsx', { Templat: fh.templat });
  const b = barisTemplat(ambil());
  sama(Object.keys(b[0]), TEMPLAT_KOLOM);
  benar(b.length >= 39, String(b.length));
  sama(b.find((r) => r.HMD === 'HIMATEKK')['Mahasiswa aktif'], 720);
  sama(b.find((r) => r.HMD === 'HMTL')['Nilai poin 1 (0-1)'], null);
  sama(b.find((r) => r.HMD === 'HIMKA')['Database PKM (Ya/Tidak)'], null);
  kosongkan();
});
test('penghargaan: Hasil Penilaian beda tahun dengan Data Tim diperingatkan', async () => {
  muatSemua();
  prosesPdf('hp.pdf', fpn.penilaian);
  const d = await gambar('../js/ui/penghargaan.js');
  benar(d.querySelector('.pesan-peringatan')?.textContent.includes('PKM 2024'));
  d.remove();
  kosongkan();
});
test('unggah: dua PDF Hasil Penilaian tahun sama digabung; ulang berkas sama tidak menggandakan nama; beda tahun diperingatkan', () => {
  kosongkan();
  prosesPdf('a.pdf', fpn.penilaian);
  prosesPdf('b.pdf', fpn.terpecah);
  sama([ambil().penilaian.proposal.length, ambil().penilaian.berkas], [3, 'a.pdf, b.pdf']);
  prosesPdf('a.pdf', fpn.penilaian);
  sama(ambil().penilaian.berkas, 'a.pdf, b.pdf');
  const lain = fpn.penilaian.map((h) => ({ ...h, butir: h.butir.map((b) => ({ ...b, s: b.s.replace('2024', '2025') })) }));
  const r = prosesPdf('c.pdf', lain);
  benar(r.peringatan.some((p) => p.includes('2024') && p.includes('2025')), r.peringatan.join(' | '));
  sama(ambil().penilaian.tahun, 2025);
  kosongkan();
});
test('unggah: form Data HMD setelah templat mempertahankan nilai poin 1–2 dengan peringatan', () => {
  kosongkan();
  prosesWorkbook('t.xlsx', { T: fh.templat });
  const r = prosesWorkbook('f.xlsx', { F: fh.form });
  sama(ambil().dataHmd.hmd.HIMATEKK.poin1, 0.7);
  sama(ambil().dataHmd.hmd.HIMATEKK.mahasiswa, 250);
  benar(r.peringatan.some((p) => p.includes('poin 1')), r.peringatan.join(' | '));
  kosongkan();
});
import { isiCetak } from '../js/ui/cetak.js';
test('cetak: ringkasan lengkap memuat judul, tanggal, funnel, hasil akhir, penghargaan', () => {
  muatSemua();
  muatPdf();
  const c = isiCetak(ambil());
  sama(c.id, 'cetak');
  benar(c.textContent.includes('Ringkasan Data PKM ITS'));
  benar(/Dicetak \d{1,2} \w+ \d{4}/.test(c.textContent), c.textContent.slice(0, 200));
  sama(c.querySelectorAll('.cetak-funnel tbody tr').length, 6);
  benar(c.textContent.includes('Didanai'));
  benar(c.textContent.includes('Juara Umum'));
  kosongkan();
});
test('cetak: hanya Data Tim -> bagian kosong bertuliskan "belum diunggah"', () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  const c = isiCetak(ambil());
  benar(c.textContent.includes('belum diunggah'));
  kosongkan();
});
test('ringkasan: tombol cetak tersedia', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  const d = await gambar('../js/ui/ringkasan.js');
  benar(d.querySelector('#tombol-cetak'));
  d.remove();
  kosongkan();
});
test('ringkasan kosong: tombol Muat data contoh', async () => {
  kosongkan();
  const d = await gambar('../js/ui/ringkasan.js');
  benar(d.querySelector('#tombol-contoh')?.textContent.includes('Muat data contoh'));
  d.remove();
});
import { ATRIBUSI } from '../js/ui/tentang.js';
import { BERKAS } from '../demo/data-contoh.js';
test('tentang: atribusi persis, DPTSI ITS, unduhan contoh, versi pustaka', async () => {
  const d = await gambar('../js/ui/tentang.js');
  sama(ATRIBUSI, 'Dashboard ini dibuat pada Desember 2026 sebagai proyek mandiri untuk Kesatria Sepuluh Nopember (KSN) ITS, berdasarkan pengalaman penulis mengelola data PKM 2025 sebagai Kepala Divisi Database KSN ITS. Dashboard dibangun dengan bantuan AI (Claude Code); kebutuhan, aturan perhitungan, sumber data, dan pemeriksaan hasil ditentukan oleh penulis. Portal SIM Puspresnas ITS dibangun oleh DPTSI ITS, bukan oleh penulis. Dashboard ini tidak berafiliasi resmi dengan Kemdiktisaintek, Simbelmawa, maupun DPTSI ITS.');
  benar(d.textContent.includes(ATRIBUSI));
  const unduh = [...d.querySelectorAll('a[download]')].map((a) => decodeURI(a.getAttribute('href')));
  benar(BERKAS.every((b) => unduh.includes(`demo/${b.nama}`)), 'semua berkas contoh bisa diunduh');
  benar(unduh.includes('demo/Data Tim format lama (contoh).xlsx'));
  benar(['0.20.3', '5.5.1', '4.10.38'].every((v) => d.textContent.includes(v)));
  benar(d.querySelector('#tombol-contoh-tentang'));
  d.remove();
});
test('index: menu memuat Tentang dan semua path relatif', async () => {
  const html = await (await fetch('../index.html')).text();
  benar(html.includes('href="#tentang"'));
  sama(html.match(/(src|href)="\/[^/]/g), null);
});
test('cetak: gaya cetak hanya menyembunyikan halaman saat ringkasan dicetak (kelas body)', async () => {
  const css = await (await fetch('../css/app.css')).text();
  benar(css.includes('body.mencetak > *:not(#cetak)') && !/\n\s*body > \*:not\(#cetak\)/.test(css));
});
test('cetak: pendanaan ada tetapi Data Tim belum -> yang disebut kurang adalah Data Tim', () => {
  kosongkan();
  prosesPdf('p.pdf', fp.pendanaan);
  const c = isiCetak(ambil());
  benar(c.textContent.includes('Penghargaan: Data Tim belum diunggah'), c.textContent.slice(-300));
  kosongkan();
});
test('liga: rincian per fakultas memakai nama lengkap fakultas', async () => {
  muatSemua();
  const d = await gambar('../js/ui/liga.js');
  benar(d.textContent.includes('Fakultas Sains dan Analitika Data (SCIENTICS)'), 'nama fakultas lengkap tampil');
  d.remove();
  kosongkan();
});
import { ikon, pasangSprite } from '../js/ui/ikon.js';
test('kerangka: navigasi 6 kelompok fase, semua rute ada, header berlambang', async () => {
  const doc = new DOMParser().parseFromString(await (await fetch('../index.html')).text(), 'text/html');
  sama(doc.querySelectorAll('nav.samping .fase').length, 6);
  sama([...doc.querySelectorAll('[data-rute]')].map((a) => a.dataset.rute).sort(), ['awarding', 'database', 'liga', 'pendanaan', 'penghargaan', 'perbandingan', 'review', 'ringkasan', 'simbelmawa', 'tentang', 'unggah']);
  const img = doc.querySelector('header img');
  benar(img && img.getAttribute('alt') && img.getAttribute('src').includes('lambang-ksn.png'));
  sama(doc.querySelector('.kepala').textContent.includes('·'), false);
});
test('ikon: SVG dekoratif dengan <use> ke sprite', () => {
  pasangSprite();
  const s = ikon('pimnas');
  sama([s.tagName.toLowerCase(), s.getAttribute('aria-hidden'), s.querySelector('use').getAttribute('href')], ['svg', 'true', '#i-pimnas']);
  benar(document.getElementById('i-pimnas'), 'sprite terpasang');
});
import { kartu, ajakan, bagian, judulHalaman, opsiGrafik, WARNA } from '../js/ui/komponen.js';
test('komponen: kartu berikon, bagian berjudul berikon, judul halaman', () => {
  const k = kartu('Pendaftar', 618, 'catatan', { ikon: 'orang' });
  benar(k.querySelector('.kartu-label svg.ikon') && k.querySelector('.kartu-nilai').textContent === '618');
  const b = bagian('Per bidang', 'liga', 'isi');
  sama([b.tagName, b.classList.contains('panel'), !!b.querySelector('h2 svg.ikon'), b.querySelector('h2').textContent], ['SECTION', true, true, 'Per bidang']);
  const j = judulHalaman('Liga PKM', 'Penjelas satu baris.');
  sama([j.querySelector('h1').textContent, j.querySelector('p').textContent], ['Liga PKM', 'Penjelas satu baris.']);
});
test('komponen: keadaan kosong bersiluet lambang, tautan tanpa panah', () => {
  const a = ajakan('Belum ada data.', '#unggah', 'Buka halaman Unggah Data →');
  benar(a.querySelector('img[alt=""]')?.getAttribute('src').includes('lambang-ksn'));
  sama(a.querySelector('a').textContent, 'Buka halaman Unggah Data');
});
test('grafik: palet token KSN dan huruf dashboard; emas tidak di urutan awal', () => {
  const o = opsiGrafik({ series: [] });
  sama([o.color[0], o.color.slice(0, 3).includes(WARNA.emas), o.textStyle.fontFamily.includes('Plus Jakarta Sans')], [WARNA.kesatria, false, true]);
  sama(opsiGrafik({ color: ['#000'] }).color, ['#000']);
});
test('ringkasan: pita perjalanan dengan 5 perisai; garis terisi sampai tahap terakhir yang ada', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  const d = await gambar('../js/ui/ringkasan.js');
  const p = d.querySelector('.perjalanan');
  sama(p.querySelectorAll('.tahap').length, 5);
  sama(p.querySelectorAll('.tahap.belum').length, 4);
  sama(p.querySelector('.isi-jalur').style.width, '0%');
  benar(d.querySelector('h1').textContent.startsWith('Ringkasan'));
  d.remove();
  kosongkan();
});
test('semua halaman: judul halaman h1 + penjelas; tanpa panah di tautan ajakan', async () => {
  muatSemua();
  muatPdf();
  prosesWorkbook('db.xlsx', wbRiwayat);
  for (const m of ['liga', 'review', 'simbelmawa', 'pendanaan', 'awarding', 'penghargaan', 'database', 'perbandingan', 'unggah', 'tentang']) {
    const d = await gambar(`../js/ui/${m}.js`);
    benar(d.querySelector('.judul-halaman h1') && d.querySelector('.judul-halaman p'), `${m}: judul halaman`);
    benar(![...d.querySelectorAll('a')].some((a) => a.textContent.includes('→')), `${m}: tanpa panah`);
    d.remove();
  }
  kosongkan();
});
import { tahapPerjalanan as tp2 } from '../js/ui/turunan.js';
test('perjalanan: PDF yang belum diunggah tidak ditampilkan sebagai 0; emas hanya bila PIMNAS > 0', async () => {
  kosongkan();
  prosesPdf('p.pdf', fp.pendanaan);
  const t = tp2(ambil());
  benar(t[3].ket.includes('insentif belum diunggah'), t[3].ket);
  benar(!t[4].puncak, 'PIMNAS belum ada: bukan emas');
  kosongkan();
});
test('fokus keyboard: cincin fokus kontras >= 3:1 terhadap putih dan latar langit', async () => {
  const css = await (await fetch('../css/app.css')).text();
  const m = css.match(/:focus-visible\s*\{[^}]*outline:\s*\d+px\s+solid\s+([^;\s]+)/);
  const warna = { 'var(--zirah)': '#0C2D5E', 'var(--kesatria)': '#1F5FBF', 'var(--emas)': '#C99A2E' }[m[1]] || m[1];
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rasio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  benar(rasio(warna, '#FFFFFF') >= 3 && rasio(warna, '#EDF2F9') >= 3, `warna fokus ${warna}`);
});
import { keSheet, bangunArsip } from '../js/core/arsip.js';
import { workbook as wbRiwayat } from './fixtures/riwayatKsn.js';
import { setelTahun as setelTahun8, keluarDariContoh as keluar8, setelContoh as setelContoh8 } from '../js/state.js';
test('unggah arsip: masuk ke database; tahun sama -> pesan menggantikan; meta asing ditolak tanpa mengubah database', () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  setelTahun8(2025);
  const sh = keSheet(bangunArsip(ambil()));
  kosongkan();
  const h1 = prosesWorkbook('Arsip PKM 2025.xlsx', sh);
  sama(h1.jenis, 'arsip');
  benar(ambil().basisData?.get(2025)?.tim.length > 0);
  const h2 = prosesWorkbook('Arsip PKM 2025.xlsx', sh);
  benar(h2.peringatan.some((p) => p.includes('menggantikan')), h2.peringatan.join(' | '));
  const sebelum = ambil().basisData;
  const h3 = prosesWorkbook('lain.xlsx', { meta: [['kunci', 'nilai'], ['skema', 'lain']], tim: [['x']] });
  sama(h3.jenis, null);
  benar(ambil().basisData === sebelum, 'database tidak berubah');
  const h4 = prosesWorkbook('db.xlsx', wbRiwayat);
  sama(h4.jenis, 'riwayatKsn');
  sama([...ambil().basisData.keys()], [2023, 2024, 2025]);
  kosongkan();
});
test('keluar dari data contoh juga membuang database contoh', () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  setelContoh8(true);
  keluar8();
  sama(ambil().basisData, null);
  kosongkan();
});
test('unggah: tombol arsip dan "Masukkan tahun ini ke database" memasukkan tahun berjalan', async () => {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  setelTahun8(2025);
  const d = await gambar('../js/ui/unggah.js');
  benar(d.querySelector('#tombol-simpan-arsip') && d.querySelector('#tombol-masuk-db'));
  benar(d.textContent.includes('data pribadi'), 'peringatan data pribadi');
  d.querySelector('#tombol-masuk-db').click();
  sama([...ambil().basisData.keys()], [2025]);
  d.remove();
  kosongkan();
});

import { saringTim } from '../js/core/basisData.js';
test('Database: saring tahap PIMNAS -> baris tabel = hasil saringTim; tanpa database -> ajakan', async () => {
  kosongkan();
  const k = await gambar('../js/ui/database.js');
  benar(k.querySelector('.ajakan'), 'keadaan kosong');
  k.remove();
  prosesWorkbook('db.xlsx', wbRiwayat);
  const d = await gambar('../js/ui/database.js');
  const pilih = d.querySelector('#saring-tahap');
  pilih.value = 'pimnas';
  pilih.dispatchEvent(new Event('change'));
  const n = saringTim(ambil().basisData, { tahap: 'pimnas' }).length;
  sama(d.querySelectorAll('#tabel-database tbody tr').length, n);
  benar(d.querySelector('#hasil-saring').textContent.includes(String(n)));
  benar(d.querySelector('#sakelar-simpan') && d.querySelector('#tombol-hapus-tersimpan'));
  d.remove();
  kosongkan();
});
test('Perbandingan: tahun tanpa data Liga tampil "—"; ada grafik antar-tahun', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  const d = await gambar('../js/ui/perbandingan.js');
  const sel = [...d.querySelectorAll('#tabel-tahunan tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent));
  sama(sel[0].slice(0, 3), ['2023', '—', '—']);
  sama(sel[0][4], '2');
  benar(d.querySelectorAll('.grafik').length >= 2);
  d.remove();
  kosongkan();
});
import { simpanBilaAktif } from '../js/ui/unggah.js';
import { setelAktif as setelAktif8 } from '../js/io/simpanLokal.js';
test('simpan otomatis tidak menimpa database tersimpan selama dashboard berisi data contoh', () => {
  kosongkan();
  setelAktif8(true);
  setelContoh8(true);
  sama(simpanBilaAktif(new Map()), false);
  setelContoh8(false);
  setelAktif8(false);
  sama(simpanBilaAktif(new Map()), false, 'sakelar mati');
  kosongkan();
});
test('Database: sakelar simpan dinonaktifkan selama data contoh dimuat', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  setelContoh8(true);
  const d = await gambar('../js/ui/database.js');
  benar(d.querySelector('#sakelar-simpan').disabled, 'sakelar mati untuk data contoh');
  benar(d.textContent.includes('data contoh'));
  d.remove();
  kosongkan();
});
import { kosongkanUnggahan, simpanBilaAktif as simpan8, masukkanTahunIni as masukkanTahunIni9 } from '../js/ui/unggah.js';
import { idbPalsu as idbPalsu8 } from './fixtures/idbPalsu.js';
import { aktif as aktif8 } from '../js/io/simpanLokal.js';
test('Unggah: "Hapus data yang diunggah" tidak mengosongkan database antar-tahun', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  kosongkanUnggahan();
  sama([ambil().dataTim, [...ambil().basisData.keys()]], [null, [2023, 2024]]);
  const d = await gambar('../js/ui/unggah.js');
  benar(d.querySelector('#tombol-hapus-unggahan')?.textContent.includes('diunggah'));
  benar(d.textContent.includes('Database antar-tahun tidak ikut terhapus'));
  d.remove();
  kosongkan();
});
test('Muat data contoh meminta konfirmasi bila database antar-tahun sudah berisi; batal -> database tetap', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  const asli = window.confirm;
  let ditanya = false;
  window.confirm = () => { ditanya = true; return false; };
  try {
    const { muatContoh: mc } = await import('../js/ui/contoh.js');
    sama(await mc(), false);
  } finally { window.confirm = asli; }
  benar(ditanya, 'konfirmasi ditanyakan');
  sama([...ambil().basisData.keys()], [2023, 2024]);
  kosongkan();
});
test('simpan otomatis gagal (IndexedDB ditolak) -> hasil {ok:false, pesan} dan sakelar dimatikan', async () => {
  kosongkan();
  setelAktif8(true);
  const p = simpan8(new Map([[2025, { tahun: 2025, tim: [], anggota: [], pt: [] }]]), idbPalsu8({ gagal: true }));
  benar(p && typeof p.then === 'function', 'mengembalikan Promise');
  const h = await p;
  benar(!h.ok && h.pesan.includes('tidak bisa menyimpan'), h.pesan);
  sama(aktif8(), false);
  kosongkan();
});
test('Database: saringan departemen dan tombol unduh seluruh database', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  const d = await gambar('../js/ui/database.js');
  const dep = d.querySelector('#saring-departemen');
  benar(dep && d.querySelector('#tombol-unduh-db'));
  dep.value = 'Statistika';
  dep.dispatchEvent(new Event('change'));
  sama(d.querySelectorAll('#tabel-database tbody tr').length, saringTim(ambil().basisData, { departemen: ['Statistika'] }).length);
  d.remove();
  kosongkan();
});
import { muatIsian, hapusIsian, simpanIsian as simpanIsian9 } from '../js/io/simpanAwarding.js';
const nilaiKartuLabel = (d, label) => [...d.querySelectorAll('.kartu')].find((k) => k.querySelector('.kartu-label')?.textContent.trim() === label)?.querySelector('.kartu-nilai')?.textContent;
const isiKotak = (d, id, v) => { const e = d.querySelector(`#${id}`); e.value = v; e.dispatchEvent(new Event('change')); };
test('Awarding: isi Emas RE kelas 1 = PT kita -> kartu dan skor; tersimpan dan kembali setelah dimuat ulang', async () => {
  kosongkan();
  setelTahun8(2031);
  hapusIsian(2031);
  const d = await gambar('../js/ui/awarding.js');
  isiKotak(d, 'aw-presentasi-RE-1-emas', 'ITS');
  sama([nilaiKartuLabel(d, 'Emas presentasi'), nilaiKartuLabel(d, 'Skor PT kita')], ['1', '0,85'], 'aturan 2026 ke atas: emas presentasi berbobot 85%');
  benar(d.querySelector('#tabel-peringkat-aw tbody tr'), 'peringkat PT tampil');
  d.remove();
  sama(muatIsian(2031).entri['presentasi|RE|1'].emas, 'ITS');
  kosongkan();
  setelTahun8(2031);
  const d2 = await gambar('../js/ui/awarding.js');
  sama(d2.querySelector('#aw-presentasi-RE-1-emas').value, 'ITS');
  d2.remove();
  hapusIsian(2031);
  kosongkan();
});
test('Awarding: data contoh tidak menyimpan isian; ubah jumlah kelas tidak menghapus isian lain', async () => {
  kosongkan();
  setelTahun8(2032);
  hapusIsian(2032);
  setelContoh8(true);
  const d = await gambar('../js/ui/awarding.js');
  isiKotak(d, 'aw-presentasi-RE-2-perak', 'Universitas Contoh');
  sama(muatIsian(2032), null, 'tidak tersimpan untuk data contoh');
  isiKotak(d, 'aw-kelas-RE', '6');
  benar(d.querySelector('#aw-presentasi-RE-6-emas'), 'kelas 6 muncul');
  sama(d.querySelector('#aw-presentasi-RE-2-perak').value, 'Universitas Contoh');
  d.remove();
  kosongkan();
});
import { keSheetAwarding, isianKosong as isianKosong9, setelEntri as setelEntri9 } from '../js/core/awarding.js';
test('Unggah: template awarding dikenali dan dimuat ke isian awarding', () => {
  kosongkan();
  setelTahun8(2033);
  hapusIsian(2033);
  const sh = keSheetAwarding(setelEntri9(isianKosong9({ RE: 1 }), 'poster', 'RE', 1, { emas: 'Universitas Contoh' }));
  const h = prosesWorkbook('Awarding PIMNAS 38.xlsx', sh);
  sama(h.jenis, 'awarding');
  sama(ambil().awarding.entri['poster|RE|1'].emas, 'Universitas Contoh');
  sama(muatIsian(2033)?.entri['poster|RE|1'].emas, 'Universitas Contoh');
  hapusIsian(2033);
  kosongkan();
});
import { workbook as wbPrestasi9 } from './fixtures/prestasi.js';
test('Unggah rekap prestasi PIMNAS -> medali masuk database tahun dari nama berkas; Perbandingan menampilkan medali', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  const h = prosesWorkbook('Rekap Prestasi Kontingen PIMNAS 37 (2024).xlsx', wbPrestasi9);
  sama(h.jenis, 'prestasiPimnas');
  sama(ambil().basisData.get(2024).medali.length, 3);
  const d = await gambar('../js/ui/perbandingan.js');
  const kepala = [...d.querySelectorAll('#tabel-tahunan thead th')].map((x) => x.textContent);
  benar(kepala.includes('Emas PT kita'), kepala.join('|'));
  const b = [...d.querySelectorAll('#tabel-tahunan tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent));
  const iE = kepala.indexOf('Emas PT kita');
  sama([b[0][iE], b[1][iE]], ['—', '1']);
  d.remove();
  kosongkan();
});
import { opsiTeratas } from '../js/ui/pendanaan.js';
import { inisialPT, logoPT } from '../js/ui/logo.js';
test('peringkat PT vertikal: sumbu kategori = PT, logo di ujung batang (atau inisial), PT kita emas', () => {
  const teratas = [{ kodePT: '000001', nama: 'Universitas Contoh Satu', total: 30, peringkat: 1 }, { kodePT: '002002', nama: 'Institut Teknologi Sepuluh Nopember', total: 20, peringkat: 2 }];
  const o = opsiTeratas(teratas, '002002', { logo: (k) => (k === '000001' ? 'assets/logo-pt/000001.png' : null) });
  sama([o.xAxis.type, o.yAxis.type], ['category', 'value']);
  sama(o.xAxis.data, ['UCS', 'ITS']);
  const rich = o.series[0].label.rich;
  sama(rich.logo0.backgroundColor.image, 'assets/logo-pt/000001.png');
  benar(!rich.logo1 && rich.inisial, 'PT tanpa logo memakai lencana inisial');
  const lab = o.series[0].label.formatter;
  benar(lab({ dataIndex: 0, value: 30 }).includes('{logo0|}') && lab({ dataIndex: 1, value: 20 }).includes('{inisial|ITS}'));
  sama(o.series[0].data[1].itemStyle.color, WARNA.emas);
  sama([rich.nilai.align, rich.logo0.align, rich.inisial.align], ['center', 'center', 'center'], 'angka dan logo tepat di tengah batang');
});
test('logo PT: inisial dan pencarian logo berdasarkan kode atau nama', () => {
  sama([inisialPT('Institut Teknologi Sepuluh Nopember'), inisialPT('Universitas Gadjah Mada'), inisialPT('Universitas Negeri Jakarta dan Sekitarnya')], ['ITS', 'UGM', 'UNJS']);
  sama(logoPT('999999'), null);
});
test('Pendanaan: bagian strategi memilih PT lain dan menampilkan judul serta perbandingan per bidang', async () => {
  kosongkan();
  muatPdf();
  const d = await gambar('../js/ui/pendanaan.js');
  const pilih = d.querySelector('#strategi-pt');
  benar(pilih && d.querySelector('#strategi-jenis'), 'pemilih PT dan jenis');
  pilih.value = '001001 — Universitas Lain';
  pilih.dispatchEvent(new Event('change'));
  benar(d.querySelectorAll('#strategi-judul tbody tr').length > 0, 'judul PT terpilih tampil');
  benar(d.querySelector('#strategi-banding tbody tr'), 'perbandingan per bidang tampil');
  benar(!d.querySelector('#strategi-judul').textContent.match(/\d{10}/), 'tanpa NIM');
  d.remove();
  kosongkan();
});
import { htmlPelaksanaan as htmlPel9 } from './fixtures/tempelan2.js';
test('Simbelmawa: pemantauan pelaksanaan dengan batas capaian, rekap per departemen, isian tak valid', async () => {
  kosongkan();
  prosesTempelan({ html: htmlPel9 });
  const d = await gambar('../js/ui/simbelmawa.js');
  const batas = d.querySelector('#batas-capaian');
  sama(batas.value, '50');
  sama(d.querySelectorAll('#tabel-capaian-rendah tbody tr').length, 1);
  benar(d.querySelector('#tabel-pelaksanaan-dept').textContent.includes('Teknik Elektro'));
  batas.value = '101'; batas.dispatchEvent(new Event('change'));
  sama(d.querySelectorAll('#tabel-capaian-rendah tbody tr').length, 1, 'batas tak valid: daftar tidak berubah');
  benar(d.querySelector('#pesan-batas-capaian').textContent.includes('0–100'));
  batas.value = '100'; batas.dispatchEvent(new Event('change'));
  sama(d.querySelectorAll('#tabel-capaian-rendah tbody tr').length, 1);
  batas.value = '100,5'; batas.dispatchEvent(new Event('change'));
  benar(d.querySelector('#pesan-batas-capaian').textContent.includes('0–100'));
  d.remove();
  kosongkan();
});
test('Awarding: isian yang diganti dari luar (data contoh, impor di Unggah) langsung tampil', async () => {
  kosongkan();
  setelTahun8(2034);
  hapusIsian(2034);
  const d = await gambar('../js/ui/awarding.js');
  sama(nilaiKartuLabel(d, 'Emas poster'), '0');
  const { setel: setelLuar } = await import('../js/state.js');
  setelLuar('awarding', setelEntri9(isianKosong9({ RE: 1 }), 'poster', 'RE', 1, { emas: 'ITS' }));
  sama(nilaiKartuLabel(d, 'Emas poster'), '1');
  sama(d.querySelector('#aw-poster-RE-1-emas').value, 'ITS');
  d.remove();
  hapusIsian(2034);
  kosongkan();
});
test('Awarding: setelah halaman lain digambar di wadah yang sama, perubahan isian tidak menggambar Awarding lagi', async () => {
  kosongkan();
  setelTahun8(2035);
  hapusIsian(2035);
  const d = await gambar('../js/ui/awarding.js');
  const { render: renderTentang } = await import('../js/ui/tentang.js');
  renderTentang(d);
  const { setel: setelLuar } = await import('../js/state.js');
  setelLuar('awarding', isianKosong9({ RE: 1 }));
  benar(d.querySelector('h1').textContent.startsWith('Tentang'), d.querySelector('h1').textContent);
  d.remove();
  hapusIsian(2035);
  kosongkan();
});
test('Awarding: menyelesaikan satu kotak tidak menarik fokus kembali dan kotak tidak diganti', async () => {
  kosongkan();
  setelTahun8(2036);
  hapusIsian(2036);
  const d = await gambar('../js/ui/awarding.js');
  const a = d.querySelector('#aw-presentasi-RE-1-emas');
  const b = d.querySelector('#aw-presentasi-RE-1-perak');
  a.value = 'UGM';
  b.focus(); // pengguna sudah pindah (Tab/klik) sebelum event change kotak lama diproses
  a.dispatchEvent(new Event('change'));
  sama(document.activeElement, b, 'fokus tetap di kotak berikutnya');
  benar(d.contains(a), 'kotak lama tidak diganti elemen baru');
  d.remove();
  hapusIsian(2036);
  kosongkan();
});
test('Awarding: isian terikat tahun; ganti tahun memuat isian tahun itu, tidak menimpa', async () => {
  kosongkan();
  hapusIsian(2037); hapusIsian(2038);
  setelTahun8(2037);
  let d = await gambar('../js/ui/awarding.js');
  isiKotak(d, 'aw-poster-KC-1-emas', 'ITS');
  d.remove();
  setelTahun8(2038);
  d = await gambar('../js/ui/awarding.js');
  sama(d.querySelector('#aw-poster-KC-1-emas').value, '', 'tahun lain kosong');
  benar(d.textContent.includes('PKM 2038'), 'tahun isian tampil');
  isiKotak(d, 'aw-poster-KC-1-perak', 'UGM');
  d.remove();
  sama([muatIsian(2037)?.entri['poster|KC|1']?.emas, muatIsian(2037)?.entri['poster|KC|1']?.perak], ['ITS', '']);
  setelTahun8(2037);
  d = await gambar('../js/ui/awarding.js');
  sama(d.querySelector('#aw-poster-KC-1-emas').value, 'ITS');
  d.remove();
  hapusIsian(2037); hapusIsian(2038);
  kosongkan();
});
test('Masukkan ke database: medali dari isian tersimpan dipakai walau halaman Awarding belum dibuka; medali lama tidak terhapus', () => {
  kosongkan();
  setelTahun8(2039);
  hapusIsian(2039);
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('Rekap Prestasi Kontingen PIMNAS (2039).xlsx', wbPrestasi9);
  sama(ambil().basisData.get(2039).medali.length, 3);
  masukkanTahunIni9();
  sama(ambil().basisData.get(2039).medali.length, 3, 'medali rekap prestasi tetap ada');
  hapusIsian(2039);
  kosongkan();
});
test('Unggah template awarding menanyakan dulu bila isian tahun itu sudah ada; batal -> isian tetap', () => {
  kosongkan();
  setelTahun8(2040);
  hapusIsian(2040);
  const sh = keSheetAwarding(setelEntri9(isianKosong9({ RE: 1 }), 'poster', 'RE', 1, { emas: 'Universitas Lama' }));
  prosesWorkbook('aw1.xlsx', sh);
  const asli = window.confirm;
  window.confirm = () => false;
  try {
    const h = prosesWorkbook('aw2.xlsx', keSheetAwarding(setelEntri9(isianKosong9({ RE: 1 }), 'poster', 'RE', 1, { emas: 'Universitas Baru' })));
    benar(h.peringatan.join(' ').includes('dibatalkan'), h.peringatan.join(' | '));
  } finally { window.confirm = asli; }
  sama(ambil().awarding.entri['poster|RE|1'].emas, 'Universitas Lama');
  sama(muatIsian(2040).entri['poster|RE|1'].emas, 'Universitas Lama');
  hapusIsian(2040);
  kosongkan();
});
test('Unggah rekap prestasi yang tidak terbaca tidak menghapus medali tahun itu', () => {
  kosongkan();
  prosesWorkbook('Rekap Prestasi Kontingen PIMNAS 37 (2024).xlsx', wbPrestasi9);
  const rusak = { Sheet1: wbPrestasi9.Sheet1.map((r, i) => (i === 0 ? r.map((c) => (c === 'Judul PKM' ? 'Kolom Lain' : c)) : r)) };
  const h = prosesWorkbook('Rekap Prestasi PIMNAS 2023 ke (2024).xlsx', rusak);
  sama(ambil().basisData.get(2024).medali.length, 3);
  benar(h.peringatan.join(' ').includes('tidak ada medali'), h.peringatan.join(' | '));
  kosongkan();
});
test('grafik peringkat: nama PT di tooltip di-escape; inisial tanpa tanda kurung kurawal', () => {
  const o = opsiTeratas([{ kodePT: '1', nama: '<b>{X} Univ</b>', total: 1, peringkat: 1 }], '0', { logo: () => null });
  benar(!o.tooltip.formatter([{ dataIndex: 0, value: 1 }]).includes('<b>'));
  benar(!/[{}|]/.test(inisialPT('{X} Univ|Contoh')));
});
test('Unggah template awarding dari data contoh tidak pernah memunculkan konfirmasi', () => {
  kosongkan();
  setelTahun8(2041);
  simpanIsian9(2041, setelEntri9(isianKosong9({ RE: 1 }), 'poster', 'RE', 1, { emas: 'Universitas Lama' }));
  const asli = window.confirm;
  let ditanya = false;
  window.confirm = () => { ditanya = true; return false; };
  try {
    const h = prosesWorkbook('Awarding PIMNAS (contoh).xlsx', keSheetAwarding(setelEntri9(isianKosong9({ RE: 1 }), 'poster', 'RE', 1, { emas: 'Universitas Contoh' })), { dariContoh: true });
    sama(h.jenis, 'awarding');
  } finally { window.confirm = asli; }
  benar(!ditanya, 'tidak bertanya');
  sama(muatIsian(2041).entri['poster|RE|1'].emas, 'Universitas Lama', 'isian asli tidak tertimpa data contoh');
  hapusIsian(2041);
  kosongkan();
});
import { bagianTerbit } from '../js/ui/database.js';
test('Database: bagian statistik mahasiswa dengan pratinjau, pemeriksaan, tombol terbitkan', async () => {
  kosongkan();
  prosesWorkbook('db.xlsx', wbRiwayat);
  const d = await gambar('../js/ui/database.js');
  const t = d.querySelector('#bagian-terbit');
  benar(t && t.querySelector('#tombol-terbitkan') && !t.querySelector('#tombol-terbitkan').disabled);
  benar(t.textContent.includes('Lolos pemeriksaan privasi'), t.textContent);
  benar(t.textContent.includes('2024'), 'pratinjau tahun terbaru');
  d.remove();
  setelContoh8(true);
  const c = bagianTerbit(ambil());
  benar(c.textContent.includes('DATA CONTOH'));
  sama(c.statistik.contoh, true);
  const g = bagianTerbit(ambil(), { periksa: () => ({ ok: false, masalah: ['tahun[0].x: teks tidak diizinkan'] }) });
  benar(g.querySelector('#tombol-terbitkan').disabled && g.textContent.includes('teks tidak diizinkan'));
  kosongkan();
});
import { setelNasional } from '../js/ui/dataNasional.js';
test('Perbandingan: kolom peringkat pendanaan nasional PT kita per tahun dari data nasional ("—" bila tak ada)', async () => {
  kosongkan();
  setelNasional({ versi: 1, dibuat: '2026-12-18', sumber: [], pt: { '002002': { nama: 'Institut Teknologi Sepuluh Nopember', alias: [] }, '000009': { nama: 'Universitas Contoh', alias: [] } },
    tahun: { 2023: { pendanaan: { '000009': { total: 9, bidang: null, dana: null }, '002002': { total: 4, bidang: null, dana: null } }, insentif: null, pimnas: null, medali: null, catatan: [] },
      2024: { pendanaan: { '000009': { total: 3, bidang: null, dana: null } }, insentif: null, pimnas: null, medali: null, catatan: [] } } });
  prosesWorkbook('db.xlsx', wbRiwayat);
  const d = await gambar('../js/ui/perbandingan.js');
  const kepala = [...d.querySelectorAll('#tabel-tahunan thead th')].map((x) => x.textContent);
  const i = kepala.indexOf('Peringkat pendanaan nasional');
  benar(i > 0, kepala.join('|'));
  const b = [...d.querySelectorAll('#tabel-tahunan tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent));
  sama(b.find((r) => r[0] === '2023')[i], '2');
  sama(b.find((r) => r[0] === '2024')[i], 'tidak didanai', 'ada data nasional, PT kita tidak tercantum');
  benar(b.filter((r) => !['2023', '2024'].includes(r[0])).every((r) => r[i] === '—'));
  d.remove();
  setelNasional(null);
  kosongkan();
});
