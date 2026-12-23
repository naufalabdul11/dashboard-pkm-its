// Rekonsiliasi data/nasional.js (data publik) dengan angka acuan yang sudah diverifikasi dari olahan manual KSN.
import { test, sama, benar } from './runner.js';
import { renderNasional } from '../js/nasional.js';
import { NASIONAL } from '../data/nasional.js';
import { periksaNasional, totalNasional, ringkasPT, klasemenMedali, perBidang } from '../js/core/nasional.js';

test('data nasional: lolos pemeriksa privasi (hanya angka, kode PT, nama lembaga)', () => {
  const p = periksaNasional(NASIONAL);
  benar(p.ok, p.masalah.join('; '));
});

test('data nasional 2025 = acuan tahap 3: pendanaan 1.590 judul / 357 PT, ITS 44 peringkat 3; insentif ITS 13; PIMNAS ITS 12', () => {
  const t = totalNasional(NASIONAL, 2025);
  sama([t.pendanaan.judul, t.pendanaan.pt], [1590, 357]);
  const its = ringkasPT(NASIONAL, 2025, '002002');
  sama([its.pendanaan.total, its.pendanaan.peringkat], [44, 3]);
  sama(its.insentif.total, 13);
  sama(its.pimnas.total, 12);
});

test('data nasional 2025 medali = acuan awarding PIMNAS 38 (Unhas 32,4; ITS 11,4)', () => {
  const k = klasemenMedali(NASIONAL, 2025);
  sama(k.baris[0].nama, 'Universitas Hasanuddin');
  sama(k.baris[0].skor, 32.4);
  sama(k.baris.find((b) => b.kode === '002002').skor, 11.4);
  sama(k.sumber, 'rekap awarding KSN');
});

test('data nasional: 2026 pendanaan 1.121 judul; peserta PIMNAS ITS 2020–2024 dan 2026 = 33/59/30/35/44/22', () => {
  sama(totalNasional(NASIONAL, 2026).pendanaan.judul, 1121);
  sama([2020, 2021, 2022, 2023, 2024, 2026].map((th) => ringkasPT(NASIONAL, th, '002002').pimnas.total), [33, 59, 30, 35, 44, 22]);
});

test('data nasional: peserta PIMNAS 2021 = 735 tim dari 108 PT; UGM 124 dan Undip 37 seperti diberitakan', () => {
  const t = totalNasional(NASIONAL, 2021).pimnas;
  sama([t.judul, t.pt], [735, 108]);
  sama([ringkasPT(NASIONAL, 2021, '001001').pimnas.total, ringkasPT(NASIONAL, 2021, '001008').pimnas.total], [124, 37]);
});

test('halaman nasional: Favorit "—" untuk tahun yang sumbernya tidak mencatat Favorit', () => {
  const d = document.createElement('div'); renderNasional(d, NASIONAL);
  const favorit = (th) => { [...d.querySelectorAll('.pilih-tahun button')].find((b) => b.textContent === th).click(); return d.querySelector('#nas-medali tbody tr').children[8].textContent; };
  sama(favorit('2023'), '—');
  benar(favorit('2024') !== '—');
});

test('data nasional: medali 2020, 2023, 2024 = rekap peringkat staf KSN; 2021 = SK resmi', () => {
  const m = (th) => klasemenMedali(NASIONAL, th);
  sama([2020, 2021, 2022, 2023, 2024, 2025].map((th) => { const b = m(th).baris; return [b[0].nama, b.find((x) => x.kode === '002002').peringkat]; }),
    [['Universitas Gadjah Mada', 4], ['Universitas Gadjah Mada', 3], ['Institut Pertanian Bogor', 3], ['Universitas Gadjah Mada', 4], ['Universitas Hasanuddin', 3], ['Universitas Hasanuddin', 5]],
    'juara umum dan peringkat ITS seperti diberitakan ITS, Kompas, dan GoodStats');
  sama(m(2023).baris.find((x) => x.nama === 'Universitas Hasanuddin').peringkat, 7, 'GoodStats: Unhas peringkat 7 di 2023');
  sama(m(2025).baris.find((x) => x.nama === 'Universitas Diponegoro').peringkat, 4, 'Undip peringkat 4 di 2025');
  const its24 = NASIONAL.tahun[2024].medali['002002'];
  sama([its24.presentasi.emas, its24.presentasi.perak, its24.presentasi.perunggu, its24.poster.emas, its24.poster.perak, its24.poster.perunggu], [3, 2, 2, 3, 5, 1], '= Rekap Prestasi Kontingen PIMNAS 37');
  sama(m(2023).sumber, 'rekap staf KSN');
});

test('data nasional: Vokasi 2022–2024 lengkap per bidang (Grand Total 260/403/401), sumber Vokasi 2023 dicatat', () => {
  sama(totalNasional(NASIONAL, 2023).pendanaan.judul, 5102 + 403);
  for (const th of [2022, 2023, 2024]) sama(perBidang(NASIONAL, th, 'pendanaan').tanpaRincian, 0, `tanpa rincian ${th}`);
  sama(perBidang(NASIONAL, 2024, 'pendanaan').bidang.VGK > 0, true);
  benar(NASIONAL.tahun[2023].catatan.some((c) => c.includes('0598/D4/KM.01.00/2023')));
  benar(!totalNasional(NASIONAL, 2022).pendanaan.danaLengkap && totalNasional(NASIONAL, 2024).pendanaan.danaLengkap);
});

test('data nasional 2026: 420 tim dari 100 PT; 10 besar sama persis dengan pengumuman situs resmi PIMNAS 39', () => {
  const t = totalNasional(NASIONAL, 2026).pimnas;
  sama([t.judul, t.pt], [420, 100]);
  const b = klasemenMedali(NASIONAL, 2026).baris;
  sama(b.slice(0, 10).map((x) => x.nama), ['Universitas Hasanuddin', 'Institut Pertanian Bogor', 'Institut Teknologi Sepuluh Nopember', 'Universitas Gadjah Mada', 'Universitas Airlangga',
    'Universitas Negeri Malang', 'Universitas Indonesia', 'Universitas Padjadjaran', 'Universitas Diponegoro', 'Universitas Pendidikan Ganesha']);
  const its = b.find((x) => x.kode === '002002');
  sama([its.emas, its.perak, its.perunggu, its.favorit], [4, 4, 4, 1], 'ITS News: 4 emas, 4 perak, 4 perunggu, 1 favorit');
});

test('data nasional 2018–2019 = Grand Total di suratnya; tahun tanpa medali tampil dengan keterangan', () => {
  const t = (th, j) => { const x = totalNasional(NASIONAL, th)[j]; return x ? [x.judul, x.pt] : null; };
  sama([t(2018, 'pendanaan'), t(2018, 'insentif'), t(2019, 'pendanaan'), t(2019, 'pimnas')], [[4183, 429], [325, 111], [3621, 550], [460, 126]]);
  const its = (th) => ringkasPT(NASIONAL, th, '002002');
  sama([its(2018).pendanaan.total, its(2018).insentif.total, its(2019).pendanaan.total, its(2019).pimnas.total], [148, 34, 78, 23]);
  const d = document.createElement('div');
  document.body.append(d);
  renderNasional(d, NASIONAL);
  for (const th of ['2018', '2019']) {
    const b = [...d.querySelectorAll('.pilih-tahun button')].find((x) => x.textContent === th);
    b.click();
    benar(d.textContent.includes('menjadi PM') && !/undefined|NaN/.test(d.textContent), th);
  }
  d.remove();
});

test('halaman nasional: tabel medali memisahkan emas, perak, perunggu presentasi dan poster; jumlahnya sama dengan total', () => {
  const d = document.createElement('div');
  document.body.append(d);
  renderNasional(d, NASIONAL);
  for (const th of [2026, 2025, 2022, 2020]) {
    [...d.querySelectorAll('.pilih-tahun button')].find((x) => x.textContent === String(th)).click();
    sama([...d.querySelectorAll('#nas-medali th[aria-label]')].map((x) => x.getAttribute('aria-label')),
      ['Emas presentasi', 'Perak presentasi', 'Perunggu presentasi', 'Emas poster', 'Perak poster', 'Perunggu poster']);
    const baris = [...d.querySelectorAll('#nas-medali tbody tr')].map((r) => [...r.cells].map((c) => c.textContent));
    klasemenMedali(NASIONAL, th).baris.slice(0, 15).forEach((b, i) => {
      const n = baris[i].slice(2, 8).map(Number);
      sama([baris[i][1], n[0] + n[3], n[1] + n[4], n[2] + n[5]], [b.nama, b.emas, b.perak, b.perunggu]);
    });
  }
  d.remove();
});

test('halaman nasional: dana 2018, 2019, 2026 disebut tidak dicantumkan di pengumuman, bukan data yang belum dicari', () => {
  const d = document.createElement('div');
  document.body.append(d);
  renderNasional(d, NASIONAL);
  const kartuDana = (th) => { [...d.querySelectorAll('.pilih-tahun button')].find((x) => x.textContent === th).click(); return [...d.querySelectorAll('.kartu')].find((k) => k.textContent.includes('Dana pendanaan')).textContent; };
  for (const th of ['2026', '2019', '2018']) benar(kartuDana(th).includes('tidak dicantumkan di pengumuman'), th);
  benar(kartuDana('2025').includes('Rp'));
  d.remove();
});

test('data nasional: satu kampus satu kode walau kode LLDIKTI-nya berganti (Riau 10->17, NTT 08->15); nama tampil tidak kembar', () => {
  const nama = Object.values(NASIONAL.pt).map((p) => p.nama.toLowerCase());
  sama(nama.filter((n, i) => nama.indexOf(n) !== i), []);
  const kode = Object.keys(NASIONAL.pt).filter((k) => NASIONAL.pt[k].nama === 'Universitas Muhammadiyah Riau');
  sama(kode.length, 1);
  sama([2018, 2023, 2024, 2025, 2026].map((t) => NASIONAL.tahun[t].pendanaan[kode[0]].total), [3, 29, 20, 8, 1]);
});
