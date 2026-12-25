// Halaman publik "PKM Nasional dalam Angka": pengumuman pendanaan, insentif, PIMNAS, dan medali seluruh perguruan tinggi
// 2018–2026 dari data/nasional.js (hanya angka per PT). Semua teks lewat textContent.
import { el, grafik, kartu, tandaGeser, WARNA, LABEL_UJUNG } from './ui/komponen.js';
import { unduhExcel } from './io/unduh.js';
import { tombolExcel } from './ui/tombolExcel.js';
import { lembarNasional } from './core/lembarPublik.js';
import { opsiTeratas, opsiMedali, opsiJuara } from './ui/grafikPT.js';
import { inisialPT } from './ui/logo.js';
import { BIDANG } from './core/bidang.js';
import { teksAturan } from './core/aturanPimnas.js';
import { tahunTersedia, tahunAwal, teratas, totalNasional, perBidang, klasemenMedali, profilPT, cariPT, periksaNasional, namaPT } from './core/nasional.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const JUDUL = { pendanaan: '10 besar penerima pendanaan', insentif: '10 besar penerima insentif', pimnas: '10 besar peserta PIMNAS' };
const SATUAN = { pendanaan: 'judul didanai', insentif: 'judul insentif', pimnas: 'tim PIMNAS' };
const fmt = (v) => Number(v).toLocaleString('id-ID');
const rp = (v) => `Rp${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} miliar`;
const berGeser = (t) => { const g = el('div', { class: 'gulir' }, t); return [tandaGeser(g), g]; };
const belum = (teks) => el('p', { class: 'kosong' }, teks);

function kartuTotal(N, tahun) {
  const t = totalNasional(N, tahun);
  return el('div', { class: 'kartu-baris' },
    kartu('Judul didanai', t.pendanaan?.judul ?? null, t.pendanaan ? `${fmt(t.pendanaan.pt)} perguruan tinggi` : 'belum ada data', { ikon: 'dana' }),
    kartu('Dana pendanaan', t.pendanaan?.dana ? rp(t.pendanaan.dana) : null,
      !t.pendanaan ? 'belum ada data' : !t.pendanaan.dana ? 'tidak dicantumkan di pengumuman' : t.pendanaan.danaLengkap ? 'total seluruh PT' : 'sebagian: hanya PT yang dananya tercantum di pengumuman', { ikon: 'dana' }),
    kartu('Judul insentif', t.insentif?.judul ?? null, t.insentif ? `${fmt(t.insentif.pt)} perguruan tinggi` : 'belum ada data', { ikon: 'review' }),
    kartu('Peserta PIMNAS', t.pimnas?.judul ?? null, t.pimnas ? `${fmt(t.pimnas.pt)} perguruan tinggi` : 'belum ada data', { ikon: 'pimnas', kelas: t.pimnas ? 'emas' : '' }));
}

function bagianTeratas(N, tahun, jenis, kodeKita) {
  const r = teratas(N, tahun, jenis, 10);
  const isi = r?.length
    ? [grafik(opsiTeratas(r.map((x) => ({ ...x, kodePT: x.kode })), kodeKita), { namaUnduh: `pkm-nasional-${jenis}-${tahun}`, label: `${JUDUL[jenis]} ${tahun}`, tinggi: 380 }),
      el('p', { class: 'kecil' }, r.map((x) => `${inisialPT(x.nama)} = ${x.nama}`).join('; '))]
    : [belum(`Pengumuman ${SATUAN[jenis]} ${tahun} belum ada data.`)];
  return el('section', { class: 'panel bagian', id: `nas-${jenis}` }, el('h2', {}, `${JUDUL[jenis]} ${tahun}`), ...isi);
}

function bagianBidang(N, tahun) {
  const p = perBidang(N, tahun, 'pendanaan');
  if (!p) return null;
  const urut = Object.entries(p.bidang);
  return el('section', { class: 'panel bagian', id: 'nas-bidang' }, el('h2', {}, `Judul didanai per bidang ${tahun}`),
    urut.length ? grafik({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 8, right: 40, top: 8, bottom: 8, containLabel: true },
      xAxis: { type: 'value', minInterval: 1 },
      yAxis: { type: 'category', data: urut.map(([b]) => NAMA_BIDANG[b] || b).reverse(), axisLabel: { width: 220, overflow: 'break' } },
      series: [{ type: 'bar', color: WARNA.kesatria, label: LABEL_UJUNG, data: urut.map(([, n]) => n).reverse() }],
    }, { namaUnduh: `pkm-nasional-bidang-${tahun}`, label: `Judul didanai per bidang ${tahun}`, tinggi: 70 + urut.length * 34 }) : null,
    p.tanpaRincian ? el('p', { class: 'kecil' }, `${fmt(p.tanpaRincian)} judul lain tidak dirinci per bidang di pengumumannya, jadi tidak masuk grafik ini.`) : null);
}

function bagianMedali(N, tahun, kodeKita) {
  const k = klasemenMedali(N, tahun);
  const kepala = el('h2', {}, `Klasemen medali PIMNAS ${tahun}`);
  if (!k) return el('section', { class: 'panel bagian', id: 'nas-medali' }, kepala, belum(`Klasemen medali nasional ${tahun} belum ada data.`));
  const adaFavorit = k.baris.some((b) => b.favorit > 0); // 2020, 2021, 2023: sumbernya tidak memuat Favorit
  const sel = (t, kelas) => el('td', { class: kelas ?? 'angka' }, t);
  const th = (t, kelas, atr) => el('th', { class: kelas, ...atr }, t);
  return el('section', { class: 'panel bagian', id: 'nas-medali' }, kepala,
    el('p', { class: 'kecil' }, `Sumber: ${k.sumber || '—'}. Peringkat memakai aturan juara umum ${tahun}: ${teksAturan(tahun)}. Favorit tidak dihitung.`),
    el('h3', {}, `Rekap juara umum PIMNAS ${tahun}`),
    grafik(opsiJuara(k.baris.slice(0, 10), kodeKita), { namaUnduh: `pimnas-juara-umum-${tahun}`, label: `10 besar juara umum PIMNAS ${tahun}`, tinggi: 340 }),
    el('p', { class: 'kecil' }, `Angka di bawah batang: peringkat juara umum. Angka di atas batang: nilai menurut aturan tahun itu, jadi tidak bisa dibandingkan antartahun.${k.aturan === 'emas' ? ' Bila nilainya sama, peringkat ditentukan oleh perak, lalu perunggu.' : ''}`),
    el('h3', {}, 'Rincian medali presentasi dan poster'),
    grafik(opsiMedali(k.baris.slice(0, 10), kodeKita), { namaUnduh: `pimnas-medali-${tahun}`, label: `10 besar klasemen medali PIMNAS ${tahun}`, tinggi: 400 }),
    el('p', { class: 'kecil' }, 'Urutan batang mengikuti peringkat juara umum, bukan jumlah medali. Tiap perguruan tinggi punya dua batang: kiri presentasi, kanan (bergaris) poster. Angka di atasnya: jumlah medali.'),
    ...berGeser(el('table', { class: 'medali' },
      el('thead', {},
        el('tr', {}, th('#', 'angka', { rowspan: 2 }), th('Perguruan tinggi', '', { rowspan: 2 }), th('Presentasi', 'kelompok', { colspan: 3, scope: 'colgroup' }), th('Poster', 'kelompok', { colspan: 3, scope: 'colgroup' }),
          th('Favorit', 'angka', { rowspan: 2 }), th('Nilai', 'angka', { rowspan: 2 })),
        el('tr', {}, ['Presentasi', 'Poster'].flatMap((j) => ['Emas', 'Perak', 'Perunggu'].map((h) => th(h, h === 'Emas' ? 'angka awal' : 'angka', { 'aria-label': `${h} ${j.toLowerCase()}` }))))),
      el('tbody', {}, k.baris.slice(0, 15).map((b) => el('tr', { class: b.kode === kodeKita ? 'sorot' : '' },
        sel(String(b.peringkat)), sel(b.nama, ''), ...['Presentasi', 'Poster'].flatMap((j) => ['emas', 'perak', 'perunggu'].map((m) => sel(String(b[`${m}${j}`]), m === 'emas' ? 'angka awal' : 'angka'))), sel(adaFavorit ? String(b.favorit) : '—'),
        sel(b.nilai.toLocaleString('id-ID')))))),
    k.baris.length > 15 ? el('p', { class: 'kecil' }, `Ditampilkan 15 dari ${k.baris.length} PT peraih medali.`) : null));
}

/** Jumlah medali, bukan nilai juara umum: aturan nilainya berganti (2025, 2026) sehingga tidak sebanding antartahun. */
const selMedali = (x) => (x === null ? 'belum ada data' : x.peringkat ? `${x.emas} emas, ${x.perak} perak, ${x.perunggu} perunggu (#${x.peringkat} dari ${x.dari})` : '0');
const selProfil = (x) => (x === null ? 'belum ada data' : x.peringkat ? `${fmt(x.total)} (#${x.peringkat} dari ${x.dari})` : '0');

function bagianProfil(N, kodeAwal) {
  const daftar = el('datalist', { id: 'nas-daftar-pt' }, Object.values(N.pt).map((v) => el('option', { value: v.nama })));
  const masuk = el('input', { id: 'nas-cari', type: 'search', list: 'nas-daftar-pt', placeholder: 'Ketik nama perguruan tinggi', 'aria-label': 'Cari perguruan tinggi' });
  const banding = el('input', { id: 'nas-banding', type: 'search', list: 'nas-daftar-pt', placeholder: 'Bandingkan dengan… (opsional)', 'aria-label': 'Bandingkan dengan perguruan tinggi lain' });
  const hasil = el('div', { id: 'nas-profil' });
  const gambar = () => {
    const a = cariPT(N, masuk.value)[0];
    const b = cariPT(N, banding.value)[0];
    if (!a) { hasil.replaceChildren(belum(masuk.value ? 'Perguruan tinggi tidak ditemukan di data nasional.' : 'Pilih perguruan tinggi untuk melihat trennya.')); return; }
    const p = profilPT(N, a.kode);
    const q = b && b.kode !== a.kode ? profilPT(N, b.kode) : null;
    const seri = [[a, p, WARNA.kesatria], ...(q ? [[b, q, WARNA.emas]] : [])];
    hasil.replaceChildren(
      el('h3', {}, a.nama),
      ...berGeser(el('table', {},
        el('thead', {}, el('tr', {}, ['Tahun', 'Didanai', 'Insentif', 'PIMNAS', 'Medali PIMNAS'].map((h) => el('th', h === 'Tahun' ? {} : { class: 'angka' }, h)))),
        el('tbody', {}, p.map((r) => el('tr', {}, el('td', {}, String(r.tahun)), ...['pendanaan', 'insentif', 'pimnas'].map((j) => el('td', { class: 'angka' }, selProfil(r[j]))), el('td', { class: 'angka' }, selMedali(r.medali))))))),
      grafik({
        tooltip: { trigger: 'axis' }, legend: { top: 0 },
        grid: { left: 8, right: 24, top: 40, bottom: 8, containLabel: true },
        xAxis: { type: 'category', data: p.map((r) => String(r.tahun)) }, yAxis: { type: 'value', minInterval: 1 },
        series: seri.flatMap(([pt, rr, warna]) => [
          { name: `${inisialPT(pt.nama)} didanai`, type: 'line', color: warna, symbolSize: 8, data: rr.map((r) => r.pendanaan?.total ?? '-') },
          { name: `${inisialPT(pt.nama)} PIMNAS`, type: 'line', color: warna, lineStyle: { type: 'dashed' }, symbolSize: 8, data: rr.map((r) => r.pimnas?.total ?? '-') },
        ]),
      }, { namaUnduh: `tren-${inisialPT(a.nama)}${q ? `-${inisialPT(b.nama)}` : ''}`, label: `Tren ${a.nama}${q ? ` dan ${b.nama}` : ''}`, tinggi: 320 }));
  };
  masuk.addEventListener('change', gambar);
  banding.addEventListener('change', gambar);
  masuk.value = N.pt[kodeAwal]?.nama || '';
  gambar();
  return el('section', { class: 'panel bagian' }, el('h2', {}, 'Profil perguruan tinggi 2018–2026'),
    el('p', { class: 'kecil' }, 'Jumlah judul tiap tahun dengan peringkat nasionalnya. "0" berarti tidak muncul di pengumuman; "belum ada data" berarti pengumumannya belum terkumpul. Peringkat medali mengikuti aturan juara umum tahun itu.'),
    el('div', { class: 'baris-cari' }, masuk, banding, daftar), hasil);
}

function kakiSumber(N, tahun) {
  const s = N.sumber.filter((x) => String(x.tahun) === String(tahun));
  const label = { pendanaan: 'Pendanaan', insentif: 'Insentif', pimnas: 'Peserta PIMNAS', medali: 'Pemenang PIMNAS' };
  return el('section', { class: 'panel bagian nas-sumber' }, el('h2', {}, `Sumber ${tahun}`),
    el('ul', {}, s.map((x) => el('li', {}, `${label[x.jenis] || x.jenis}${x.jalur === 'gabung' ? '' : ` (${x.jalur})`}: `,
      /^https:\/\//.test(x.url) ? el('a', { href: x.url, rel: 'noopener noreferrer', target: '_blank' }, x.berkas) : `${x.berkas} ${x.url}`))),
    N.tahun[tahun]?.catatan?.length ? el('ul', { class: 'kecil' }, N.tahun[tahun].catatan.map((c) => el('li', {}, c))) : null);
}

/** Gambar halaman ke `wadah` dari objek NASIONAL (atau null). */
export function renderNasional(wadah, N, opsi = {}) {
  const kodeKita = opsi.kodeKita ?? '002002';
  if (!N?.tahun || !periksaNasional(N).ok) {
    wadah.replaceChildren(el('header', { class: 'judul-halaman' }, el('div', {}, el('h1', {}, 'PKM Nasional dalam Angka'),
      el('p', {}, 'Data nasional belum tersedia.'))));
    return;
  }
  const daftarTahun = tahunTersedia(N);
  let pilih = tahunAwal(N);
  const isiTahun = el('div', {});
  const tombol = daftarTahun.map((t) => el('button', { type: 'button', class: 'tombol kecil', 'aria-pressed': String(t === pilih),
    onclick: () => { pilih = t; tombol.forEach((b, i) => b.setAttribute('aria-pressed', String(daftarTahun[i] === pilih))); gambar(); } }, String(t)));
  const gambar = () => isiTahun.replaceChildren(
    kartuTotal(N, pilih),
    el('div', { class: 'kisi-dua' }, ...['pendanaan', 'insentif'].map((j) => bagianTeratas(N, pilih, j, kodeKita))),
    bagianTeratas(N, pilih, 'pimnas', kodeKita),
    bagianMedali(N, pilih, kodeKita),
    bagianBidang(N, pilih),
    kakiSumber(N, pilih));
  gambar();
  wadah.replaceChildren(
    el('header', { class: 'judul-halaman' }, el('div', {}, el('h1', {}, 'PKM Nasional dalam Angka'),
      el('p', {}, `Pengumuman pendanaan, insentif, dan PIMNAS seluruh perguruan tinggi, ${daftarTahun.at(-1)}–${daftarTahun[0]}. Batang emas: ${namaPT(N, kodeKita)}.`))),
    el('div', { class: 'baris-tahun' }, el('div', { class: 'pilih-tahun', role: 'group', 'aria-label': 'Pilih tahun' }, el('span', { class: 'kecil' }, 'Tahun '), tombol),
      tombolExcel(() => unduhExcel(`pkm-nasional-${pilih}`, lembarNasional(N, pilih)))),
    isiTahun,
    bagianProfil(N, kodeKita),
    el('footer', { class: 'kaki' }, `Sumber: pengumuman resmi Kemdiktisaintek (Simbelmawa dan Pusat Prestasi Nasional), diolah Kesatria Sepuluh Nopember ITS. Diperbarui ${N.dibuat}. Hanya angka per perguruan tinggi, tanpa nama mahasiswa atau judul. `,
      el('a', { href: 'publik.html' }, 'PKM ITS dalam Angka'), '. ', el('a', { href: './' }, 'Dashboard utama')));
}

const wadahNasional = document.getElementById('nasional');
if (wadahNasional) {
  import('../data/nasional.js').then((m) => renderNasional(wadahNasional, m.NASIONAL)).catch(() => renderNasional(wadahNasional, null));
}
