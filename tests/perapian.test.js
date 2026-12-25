// Perapian akhir: grafik per tahun, warna tahun, ID ringkas, lembar Excel publik, sambutan, dan tautan dokumen.
import { test, sama, benar } from './runner.js';
import { opsiTahunan, warnaTahun, tabel } from '../js/ui/komponen.js';
import { lembarNasional, lembarStatistik } from '../js/core/lembarPublik.js';
import { SHEETJS } from '../js/io/unduh.js';
import { URL_DOK } from '../js/ui/tautanDok.js';
import { klasemenMedali } from '../js/core/nasional.js';
import { NASIONAL } from '../data/nasional.js';
import { STATISTIK } from '../data/statistik.js';
import { renderPublik } from '../js/publik.js';
import { renderNasional } from '../js/nasional.js';
import { kosongkan } from '../js/state.js';
import { render as ringkasan } from '../js/ui/ringkasan.js';
import { render as tentang } from '../js/ui/tentang.js';

test('grafik per tahun: batang berlabel per seri, tahun tanpa data tidak digambar sebagai 0', () => {
  const o = opsiTahunan([2018, 2019], [{ nama: 'Didanai', warna: '#111111', data: [148, null] }, { nama: 'Insentif', warna: '#222222', data: [0, 5] }]);
  sama(o.series.map((s) => [s.type, s.label.show, s.data]), [['bar', true, [148, '-']], ['bar', true, [0, 5]]]);
  sama(o.xAxis.data, ['2018', '2019']);
});

test('warna tahun: terbaru paling pekat, satu tahun tetap pekat, semua berbeda', () => {
  const w = warnaTahun(9);
  sama([w[8], warnaTahun(1)], ['#0C2D5E', ['#0C2D5E']]);
  const terang = (h) => [1, 3, 5].reduce((n, i) => n + parseInt(h.slice(i, i + 2), 16), 0);
  benar(w.every((x, i) => i === 0 || terang(x) < terang(w[i - 1])), w.join(' '));
});

test('tabel: ID panjang diringkas di layar dengan teks utuh di title; ID pendek utuh', () => {
  const id = 'd7017401-f0a6-b8c7-354e-4a7db3dd2bd1';
  const td = [...tabel([{ kunci: 'id', label: 'ID', ringkas: true }], [{ id }, { id: 'A-12' }]).querySelectorAll('tbody td')];
  sama([td[0].textContent, td[0].querySelector('span').title, td[1].textContent], ['d7017401…', id, 'A-12']);
});

test('Excel nasional: semua PT per pengumuman, jumlah sama dengan data, tanpa lembar untuk data yang belum ada', () => {
  const l = lembarNasional(NASIONAL, 2026);
  sama(l.map((x) => x.nama), ['Pendanaan', 'Insentif', 'Peserta PIMNAS', 'Medali PIMNAS']);
  sama([l[0].baris.length, l[0].baris.reduce((n, b) => n + b.total, 0)], [274, 1121]);
  const its = l[0].baris.find((b) => b.kode === '002002');
  sama([its.peringkat, its.total, its.RE], [3, 35, NASIONAL.tahun[2026].pendanaan['002002'].bidang.RE]);
  sama(l[3].baris.length, klasemenMedali(NASIONAL, 2026).baris.length);
  benar(l.every((x) => x.kolom.every((k) => x.baris.some((b) => k.kunci in b))), 'setiap kolom ada isinya');
  sama(lembarNasional(NASIONAL, 2018).map((x) => x.nama), ['Pendanaan', 'Insentif']);
});

test('Excel ITS: tiga lembar, jumlah per bidang sama dengan total tahunnya', () => {
  const [tahun, bidang, fakultas] = lembarStatistik(STATISTIK);
  sama([tahun.nama, bidang.nama, fakultas.nama], ['Per tahun', 'Per bidang', 'Per fakultas']);
  for (const t of tahun.baris) for (const k of ['didanai', 'insentif', 'pimnas']) {
    if (t[k] !== null) sama(bidang.baris.filter((b) => b.tahun === t.tahun).reduce((n, b) => n + b[k], 0), t[k], `${t.tahun} ${k}`);
  }
});

test('halaman publik: tombol unduh Excel dan PNG tersedia; insentif ikut di grafik per bidang', () => {
  for (const [gambar, data] of [[renderPublik, STATISTIK], [renderNasional, NASIONAL]]) {
    const d = document.createElement('div'); gambar(d, data);
    const t = [...d.querySelectorAll('button')].map((b) => b.textContent);
    sama(t.filter((x) => x === 'Unduh Excel').length, 1);
    sama(t.filter((x) => x === 'Unduh PNG').length, d.querySelectorAll('.grafik').length);
  }
  sama(STATISTIK.tahun.find((t) => t.tahun === 2026).perBidang.insentif, { GFT: 6, AI: 2 });
});

test('SheetJS halaman publik: alamat dan hash sama dengan index.html, diizinkan CSP ketiga halaman', async () => {
  const ambil = (f) => fetch(`../${f}`).then((r) => r.text());
  benar((await ambil('index.html')).includes(`href="${SHEETJS.url}" integrity="${SHEETJS.integrity}"`));
  benar((await ambil('js/lib.js')).includes(SHEETJS.url));
  for (const f of ['index.html', 'nasional.html', 'publik.html']) {
    const t = await ambil(f);
    benar(/script-src [^;]*https:\/\/cdn\.sheetjs\.com/.test(t), f);
    benar(/connect-src 'none'/.test(t), f);
    benar(/og:image" content="https:\/\/[^"]+\/assets\/pratinjau\.png"/.test(t), f);
  }
  benar((await fetch('../assets/pratinjau.png')).ok);
});

test('sambutan: tanpa data ada tiga pilihan; panduan di Tentang bisa diklik dan dokumennya ada', async () => {
  kosongkan();
  const d = document.createElement('div'); ringkasan(d);
  sama(d.querySelectorAll('.pilihan').length, 3);
  sama([...d.querySelectorAll('.pilihan a')].map((a) => a.getAttribute('href')), ['publik.html', 'nasional.html']);
  benar(d.querySelector('.pilihan #tombol-contoh'));
  const t = document.createElement('div'); tentang(t);
  const dok = [...t.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith(URL_DOK));
  sama(dok.length, 3);
  for (const u of dok) benar((await fetch(`../docs/${u.slice(URL_DOK.length)}`)).ok, u);
});
