import { test, sama, benar } from './runner.js';
import { tahunTersedia, teratas, totalNasional, perBidang, klasemenMedali, profilPT, cariPT, periksaNasional } from '../js/core/nasional.js';
import { renderNasional } from '../js/nasional.js';

// Data sintetis berbentuk data/nasional.js (bukan data asli)
const P = (total, bidang = null, dana = null) => ({ total, bidang, dana });
const N = () => ({
  versi: 1, dibuat: '2026-12-18',
  sumber: [{ tahun: 2025, jenis: 'pendanaan', jalur: 'gabung', berkas: 'contoh.pdf', url: 'https://simbelmawa.kemdiktisaintek.go.id/portal/contoh/' }],
  pt: {
    '000001': { nama: 'Universitas Alfa', alias: ['Alfa University'] },
    '000002': { nama: 'Institut Teknologi Beta', alias: [] },
    '000003': { nama: 'Politeknik Gama', alias: [] },
    '000004': { nama: 'Universitas Delta', alias: [] },
  },
  tahun: {
    2023: { pendanaan: { '000001': P(5, { RE: 5 }), '000002': P(3, { K: 3 }) }, insentif: { '000001': P(1, { AI: 1 }) }, pimnas: null, medali: null, sumberMedali: null, catatan: [] },
    2025: {
      pendanaan: { '000001': P(10, { RE: 6, K: 4 }, 900), '000002': P(8, { RE: 8 }, 700), '000003': P(8, null, 500), '000004': P(2, { PM: 2 }, 100), 'NAMA:Akademi Epsilon': P(1, null) },
      insentif: { '000002': P(4, { AI: 4 }) },
      pimnas: { '000002': { total: 3, bidang: { RE: 2, K: 1 } }, '000001': { total: 2, bidang: { RE: 2 } } },
      medali: { '000002': { presentasi: { emas: 1 }, poster: { perak: 1 }, skor: 2.8 }, '000001': { presentasi: { perunggu: 1, favorit: 2 }, poster: {}, skor: 0.8 } },
      sumberMedali: 'rekap awarding KSN', catatan: ['Pendanaan Vokasi 2025 hanya mencantumkan total per PT; judul itu tidak masuk total per bidang.'],
    },
  },
});

test('nasional: tahun tersedia urut terbaru dulu', () => {
  sama(tahunTersedia(N()), [2025, 2023]);
});

test('nasional: 10 besar urut turun, seri berbagi peringkat, nama PT tanpa kode dari kunci NAMA:', () => {
  const r = teratas(N(), 2025, 'pendanaan', 10);
  sama(r.map((x) => [x.peringkat, x.nama, x.total]), [[1, 'Universitas Alfa', 10], [2, 'Institut Teknologi Beta', 8], [2, 'Politeknik Gama', 8], [4, 'Universitas Delta', 2], [5, 'Akademi Epsilon', 1]]);
  sama(teratas(N(), 2025, 'pendanaan', 2).length, 2);
  sama(teratas(N(), 2023, 'pimnas', 10), null, 'jenis tanpa data -> null, bukan daftar kosong');
});

test('nasional: total nasional dan per bidang; Vokasi tanpa rincian dipisah, bukan dihitung diam-diam', () => {
  const t = totalNasional(N(), 2025);
  sama(t.pendanaan, { judul: 29, pt: 5, dana: 2200, danaLengkap: false }, 'Akademi Epsilon tanpa dana -> dana sebagian');
  sama(t.pimnas, { judul: 5, pt: 2, dana: null, danaLengkap: false });
  sama(totalNasional(N(), 2023).pimnas, null);
  sama(perBidang(N(), 2025, 'pendanaan'), { bidang: { RE: 14, K: 4, PM: 2 }, tanpaRincian: 9 });
});

test('nasional: klasemen medali berlabel sumber, skor dan peringkat; tahun tanpa medali -> null', () => {
  const k = klasemenMedali(N(), 2025);
  sama(k.sumber, 'rekap awarding KSN');
  sama(k.baris.map((b) => [b.peringkat, b.nama, b.emas, b.perak, b.perunggu, b.favorit, b.skor]),
    [[1, 'Institut Teknologi Beta', 1, 1, 0, 0, 2.8], [2, 'Universitas Alfa', 0, 0, 1, 2, 0.8]]);
  sama(klasemenMedali(N(), 2023), null);
});

test('nasional: profil PT tren semua tahun, 0 bila tidak muncul, null bila jenis belum ada datanya', () => {
  const p = profilPT(N(), '000002');
  sama(p.map((x) => x.tahun), [2023, 2025]);
  sama(p[0].pendanaan, { total: 3, peringkat: 2, dari: 2 });
  sama(p[0].insentif, { total: 0, peringkat: null, dari: 1 });
  sama(p[0].pimnas, null);
  sama(p[0].medali, null);
  sama(p[1].medali, { skor: 2.8, emas: 1, perak: 1, perunggu: 0, peringkat: 1, dari: 2 });
});

test('nasional: cari PT lewat nama atau alias, tanpa membedakan huruf besar', () => {
  sama(cariPT(N(), 'alfa').map((x) => x.kode), ['000001']);
  sama(cariPT(N(), 'ALFA UNIVERSITY').map((x) => x.kode), ['000001']);
  sama(cariPT(N(), 'tidak ada'), []);
});

test('nasional: pemeriksa privasi menolak kunci asing, nama bukan lembaga, dan teks di tempat angka', () => {
  benar(periksaNasional(N()).ok, JSON.stringify(periksaNasional(N()).masalah));
  const a = N(); a.tahun[2025].pendanaan['000001'].ketua = 'Budi Santoso';
  benar(!periksaNasional(a).ok);
  const b = N(); b.pt['000004'].nama = 'Budi Santoso';
  benar(!periksaNasional(b).ok);
  const c = N(); c.tahun[2025].pendanaan['000001'].total = 'sepuluh';
  benar(!periksaNasional(c).ok);
  const d = N(); d.tahun[2025].pendanaan['Budi Santoso'] = P(1);
  benar(!periksaNasional(d).ok, 'kunci PT harus kode 6 digit atau NAMA:<nama lembaga>');
});

const wadah = () => { const d = document.createElement('div'); document.body.append(d); return d; };

test('halaman nasional: pemilih tahun, "belum ada data" untuk PIMNAS/medali yang null, label sumber medali, ganti tahun', () => {
  const d = wadah();
  renderNasional(d, N(), { kodeKita: '000002' });
  const tombol = [...d.querySelectorAll('.pilih-tahun button')];
  sama(tombol.map((b) => b.textContent), ['2025', '2023']);
  benar(d.querySelector('#nas-medali')?.textContent.includes('rekap awarding KSN'));
  const dana = [...d.querySelectorAll('.kartu')].find((k) => k.textContent.includes('Dana pendanaan'));
  benar(dana?.textContent.includes('sebagian'), `dana sebagian diberi label: ${dana?.textContent}`);
  const td = d.querySelector('#nas-medali tbody tr').children;
  sama([td[1].classList.contains('angka'), td[2].classList.contains('angka')], [false, true], 'nama PT rata kiri, angka rata kanan');
  tombol[1].click();
  benar(d.querySelector('#nas-pimnas')?.textContent.includes('belum ada data'));
  benar(d.querySelector('#nas-medali')?.textContent.includes('belum ada data'));
  d.remove();
});

test('halaman nasional: profil PT dari pencarian, tabel tren semua tahun dengan peringkat', () => {
  const d = wadah();
  renderNasional(d, N(), { kodeKita: '000002' });
  const masuk = d.querySelector('#nas-cari');
  masuk.value = 'Universitas Alfa';
  masuk.dispatchEvent(new Event('change'));
  const baris = [...d.querySelectorAll('#nas-profil tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent));
  sama(baris.map((b) => b[0]), ['2023', '2025']);
  benar(baris[1].join(' ').includes('10') && baris[1].join(' ').includes('#1'), baris[1].join('|'));
  sama([baris[0][4], baris[1][4]], ['belum ada data', '0 emas, 0 perak, 1 perunggu (#2 dari 2)'], 'jumlah medali, bukan nilai yang aturannya berganti');
  d.remove();
});

test('halaman nasional: data rusak/tidak lolos pemeriksaan -> keadaan kosong; nama berbahaya tetap teks', () => {
  const d = wadah();
  renderNasional(d, null);
  benar(d.textContent.includes('belum tersedia'));
  const x = N(); x.pt['000004'].nama = '<img src=x onerror=alert(1)>';
  renderNasional(d, x);
  benar(!d.querySelector('img[src="x"]'));
  d.remove();
});

test('halaman nasional: sumber dokumen ditautkan di kaki halaman (rel noopener)', () => {
  const d = wadah();
  renderNasional(d, N());
  const a = [...d.querySelectorAll('.nas-sumber a')];
  benar(a.length === 1 && a[0].getAttribute('href').startsWith('https://simbelmawa.kemdiktisaintek.go.id/') && (a[0].getAttribute('rel') || '').includes('noopener'));
  d.remove();
});

import { ringkasPT, bandingNasional, peringkatPerTahun } from '../js/core/nasional.js';

test('nasional: ringkasan satu PT satu tahun (jumlah, peringkat, dari, dana) dan skor medali', () => {
  sama(ringkasPT(N(), 2025, '000002'), {
    pendanaan: { total: 8, peringkat: 2, dari: 5, dana: 700 }, insentif: { total: 4, peringkat: 1, dari: 1, dana: null },
    pimnas: { total: 3, peringkat: 1, dari: 2, dana: null }, medali: { skor: 2.8, peringkat: 1, dari: 2 } });
  sama(ringkasPT(N(), 2023, '000002').pimnas, null);
  sama(ringkasPT(N(), 2023, '000003').pendanaan, { total: 0, peringkat: null, dari: 2, dana: null });
});

test('nasional: banding dua PT per bidang dan per jenis', () => {
  const r = bandingNasional(N(), 2025, '000001', '000002');
  const b = (k) => r.find((x) => x.bidang === k);
  sama(b('RE'), { bidang: 'RE', a: { pendanaan: 6, insentif: 0, pimnas: 2 }, b: { pendanaan: 8, insentif: 0, pimnas: 2 } });
  sama(b('K'), { bidang: 'K', a: { pendanaan: 4, insentif: 0, pimnas: 0 }, b: { pendanaan: 0, insentif: 0, pimnas: 1 } });
  sama(b('AI').b.insentif, 4);
});

test('nasional: peringkat pendanaan PT per tahun (null bila tidak muncul)', () => {
  sama(peringkatPerTahun(N(), '000002'), { 2023: 2, 2025: 2 });
  sama(peringkatPerTahun(N(), '000003'), { 2023: null, 2025: 2 });
});

import { kosongkan, setelKodePT, setelTahun } from '../js/state.js';
import { setelNasional } from '../js/ui/dataNasional.js';

test('pendanaan: tanpa PDF memakai data nasional tahun terpilih, berlabel sumbernya, dan tetap mengajak unggah', async () => {
  kosongkan();
  setelNasional(N());
  setelKodePT('000002');
  const d = document.createElement('div'); document.body.append(d);
  (await import('../js/ui/pendanaan.js')).render(d);
  const bag = d.querySelector('#pendanaan-nasional');
  benar(bag?.textContent.includes('dari data nasional 2025'), bag?.textContent);
  sama([...bag.querySelectorAll('.kartu-nilai')].map((e) => e.textContent), ['8', '4', '3', '2']);
  sama(bag.querySelectorAll('.grafik').length, 3, '10 besar pendanaan, insentif, PIMNAS');
  benar(!bag.textContent.includes('[object'), 'tidak ada elemen yang berubah jadi teks');
  benar(d.querySelector('a[href="#unggah"]'));
  const thn = () => [...d.querySelectorAll('#pendanaan-nasional .pilih-tahun button')];
  sama(thn().map((b) => b.textContent), ['2025', '2023'], 'pemilih tahun ada di bagian ini');
  thn()[1].click();
  benar(d.querySelector('#pendanaan-nasional h2').textContent.includes('2023'), 'klik tahun mengganti data');
  setelTahun(2023);
  (await import('../js/ui/pendanaan.js')).render(d);
  benar(d.querySelector('#pendanaan-nasional').textContent.includes('2023'));
  sama([...d.querySelectorAll('#pendanaan-nasional .kartu-nilai')][2].textContent, '—', 'PIMNAS 2023 belum ada data');
  d.remove();
  kosongkan();
  setelNasional(null);
});

test('nasional: pemeriksa menolak deret angka panjang (NIM/NRP) di nama PT dan catatan, serta isi sumber yang tidak wajar', () => {
  const a = N(); a.pt['000004'].nama = 'Universitas Delta 1234567890';
  benar(!periksaNasional(a).ok, 'nama PT + NRP');
  const b = N(); b.tahun[2025].catatan = ['Ketua 1234567890 mundur'];
  benar(!periksaNasional(b).ok, 'catatan + NRP');
  const c = N(); c.sumber[0].url = 'javascript:alert(1)';
  benar(!periksaNasional(c).ok, 'url bukan https');
  const d = N(); d.sumber[0].berkas = 'Budi Santoso 1234567890.pdf';
  benar(!periksaNasional(d).ok, 'nama berkas memuat NRP');
  const e = N(); e.sumber.push({ tahun: 2021, jenis: 'medali', jalur: 'gabung', berkas: 'SK.pdf', url: '(drive arsip KSN) SK Pemenang PIMNAS 2021, Nomor 2617/J3/KM.02.13/2021' });
  benar(periksaNasional(e).ok, `sumber arsip non-web yang wajar tetap lolos: ${periksaNasional(e).masalah}`);
});

test('nasional: juara umum sampai 2024 dari emas (presentasi 80%, poster 20%), seri dipecah perak; mulai 2025 skor 3-2-1', () => {
  const M = { '000001': { presentasi: { emas: 2, perak: 0 }, poster: {}, skor: 4.8 }, '000002': { presentasi: { emas: 1, perak: 6 }, poster: { emas: 4 }, skor: 14.4 }, '000003': { presentasi: { emas: 2, perak: 1 }, poster: {}, skor: 6.4 } };
  const D = N(); D.tahun[2024] = { ...D.tahun[2023], medali: M }; D.tahun[2025].medali = M;
  sama(klasemenMedali(D, 2024).baris.map((b) => [b.peringkat, b.kode, b.nilai]), [[1, '000002', 4.8], [2, '000003', 4.8], [3, '000001', 4.8]]);
  sama(klasemenMedali(D, 2025).baris.map((b) => b.kode), ['000002', '000003', '000001']);
  sama([klasemenMedali(D, 2024).aturan, klasemenMedali(D, 2025).aturan], ['emas', 'skor']);
});
