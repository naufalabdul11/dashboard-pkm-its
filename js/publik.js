// Halaman publik "PKM ITS dalam Angka": statistik agregat dari data/statistik.js (diterbitkan pengurus KSN)
// dan tautan Linktree KSN. Tidak ada data pribadi; semua teks lewat textContent.
import { el, grafik, opsiTahunan, LABEL_UJUNG, WARNA } from './ui/komponen.js';
import { unduhExcel } from './io/unduh.js';
import { tombolExcel } from './ui/tombolExcel.js';
import { lembarStatistik } from './core/lembarPublik.js';
import { BIDANG } from './core/bidang.js';
import { namaFakultas } from './core/rujukan.js';
import { periksaStatistik } from './core/statistik.js';

export const LINKTREE = [
  { tahun: 2027, url: 'https://linktr.ee/kesatria2027', teks: 'Kesatria 2027: info Liga PKM dan pendaftaran terbaru' },
  { tahun: 2026, url: 'https://linktr.ee/kesatria2026', teks: 'Kesatria 2026' },
  { tahun: 2025, url: 'https://linktr.ee/kesatria2025', teks: 'Kesatria 2025' },
];
const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const NS = 'http://www.w3.org/2000/svg';
const fmt = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('id-ID'));

function perisai() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 46 56'); svg.setAttribute('class', 'perisai'); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M23 2 4 9v15c0 14 8.5 25 19 30 10.5-5 19-16 19-30V9z');
  svg.append(p);
  return svg;
}

function pita(t, pt) {
  const dana = t.tahap.didanai === null && t.tahap.insentif === null ? null : (t.tahap.didanai ?? 0) + (t.tahap.insentif ?? 0);
  const pr = t.peringkat?.pendanaan;
  const m = t.medali;
  const tahap = [
    ['Pendaftar Liga PKM', t.tahap.pendaftar, 'tim mendaftar'],
    ['Nilai ≥ 300', t.tahap.minimal300, 'memenuhi kewajiban PKM'],
    ['Akun Simbelmawa', t.tahap.akun, 'diusulkan ke Kemdiktisaintek'],
    ['Didanai + insentif', dana, t.tahap.didanai === null ? '' : `${fmt(t.tahap.didanai)} pendanaan, ${fmt(t.tahap.insentif)} insentif`],
    ['PIMNAS', t.tahap.pimnas, m ? `${m.emas} emas, ${m.perak} perak, ${m.perunggu} perunggu` : 'lolos ke tingkat nasional'],
  ];
  const terakhir = tahap.reduce((n, x, i) => (x[1] !== null ? i : n), -1);
  const isiJalur = el('span', { class: 'isi-jalur', 'aria-hidden': 'true' });
  isiJalur.style.width = `${terakhir <= 0 ? 0 : (terakhir / 4) * 80}%`;
  return el('section', { class: 'perjalanan publik', 'aria-label': `Perjalanan PKM ${t.tahun}` },
    el('h2', {}, `Perjalanan PKM ${pt} ${t.tahun}`),
    el('div', { class: 'jalur' }, isiJalur, tahap.map(([nama, n, ket], i) => el('div', { class: `tahap${n === null ? ' belum' : ''}${i === 4 && n ? ' puncak' : ''}` },
      perisai(), el('div', { class: 'angka' }, fmt(n)), el('div', { class: 'nama' }, nama), el('div', { class: 'ket' }, n === null ? 'data belum tersedia' : ket)))),
    pr ? el('p', { class: 'kecil' }, `Peringkat ${pr.peringkat} nasional dari ${pr.dari} perguruan tinggi penerima pendanaan PKM.`) : null);
}

const SERI = { didanai: ['Didanai', WARNA.kesatria], insentif: ['Insentif', WARNA.zirah], pimnas: ['PIMNAS', WARNA.emas] };

function rincian(t, kunci, judul, label) {
  const data = t[kunci];
  const urut = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
  const seri = ['didanai', 'insentif', 'pimnas'].filter((k) => data?.[k] && Object.keys(data[k]).length);
  if (!seri.length) return null;
  const tanpa = kunci === 'perFakultas' ? seri.map((k) => [k, t.tahap[k] - Object.values(data[k]).reduce((a, b) => a + b, 0)]).filter(([, n]) => n > 0) : [];
  // tiap bidang hanya masuk skema pendanaan ATAU insentif: keduanya berbagi satu baris supaya tidak ada celah kosong
  const berbagi = !Object.keys(data.didanai || {}).some((k) => data.insentif?.[k]);
  const kategori = [...new Set(seri.flatMap((k) => urut(data[k]).map(([x]) => x)))];
  return el('section', { class: 'panel bagian' }, el('h2', {}, judul),
    grafik({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 },
      grid: { left: 8, right: 36, top: 36, bottom: 8, containLabel: true },
      xAxis: { type: 'value', minInterval: 1 },
      yAxis: { type: 'category', data: kategori.map(label).reverse(), axisLabel: { width: 260, overflow: 'break' } },
      series: seri.map((k) => ({ name: SERI[k][0], type: 'bar', stack: berbagi && k !== 'pimnas' ? 'dana' : k, color: SERI[k][1], label: LABEL_UJUNG,
        data: kategori.map((x) => data[k][x] || '-').reverse() })),
    }, { namaUnduh: `pkm-its-${judul.toLowerCase().replace(' ', '-')}-${t.tahun}`, label: `${judul} ${t.tahun}`, tinggi: 90 + kategori.length * (12 + (seri.length - (berbagi && seri.length > 2 ? 1 : 0)) * 15) }),
    tanpa.length ? el('p', { class: 'kecil' }, `Fakultas belum diketahui, tidak masuk grafik: ${tanpa.map(([k, n]) => `${n} tim ${k === 'pimnas' ? 'PIMNAS' : k}`).join(', ')}.`) : null);
}

function trenTahunan(stat) {
  return el('section', { class: 'panel bagian' }, el('h2', {}, 'Dari tahun ke tahun'),
    grafik(opsiTahunan(stat.tahun.map((t) => t.tahun), Object.entries(SERI).map(([k, [nama, warna]]) => ({ nama, warna, data: stat.tahun.map((t) => t.tahap[k]) }))),
      { namaUnduh: 'pkm-its-per-tahun', label: 'Tim didanai, insentif, dan PIMNAS per tahun', tinggi: 340 }),
    el('p', { class: 'kecil' }, 'Tahun tanpa batang: datanya belum tersedia.'));
}

function linktree() {
  return el('section', { class: 'panel bagian linktree' }, el('h2', {}, 'Ikut PKM bersama KSN'),
    el('p', { class: 'catatan' }, 'Info Liga PKM ITS, pendampingan proposal, dan jadwal terbaru dari Kesatria Sepuluh Nopember (KSN) ITS.'),
    el('div', { class: 'tautan-linktree' }, LINKTREE.map((l, i) => el('a', { href: l.url, rel: 'noopener noreferrer', target: '_blank', class: i === 0 ? 'tombol utama' : 'tombol garis' }, l.teks))));
}

/** Gambar halaman publik ke `wadah` dari objek statistik (atau null bila belum diterbitkan). */
export function renderPublik(wadah, stat) {
  // hanya berkas yang lolos pemeriksaan privasi yang dirender (melindungi dari suntingan tangan)
  if (!stat?.tahun?.length || !periksaStatistik(stat).ok) {
    wadah.replaceChildren(
      el('header', { class: 'judul-halaman' }, el('div', {}, el('h1', {}, 'PKM ITS dalam Angka'),
        el('p', {}, 'Statistik belum diterbitkan. Kunjungi Linktree KSN untuk info PKM terbaru.'))),
      linktree());
    return;
  }
  const tahunUrut = [...stat.tahun].sort((a, b) => b.tahun - a.tahun);
  let pilih = tahunUrut[0];
  const isiTahun = el('div', {});
  const tombol = tahunUrut.map((t) => el('button', { type: 'button', class: 'tombol kecil', 'aria-pressed': String(t === pilih),
    onclick: () => { pilih = t; tombol.forEach((b, i) => b.setAttribute('aria-pressed', String(tahunUrut[i] === pilih))); gambar(); } }, String(t.tahun)));
  const label = { bidang: (k) => NAMA_BIDANG[k] || k, fakultas: (k) => namaFakultas(k) };
  const gambar = () => isiTahun.replaceChildren(...[pita(pilih, stat.pt), // replaceChildren(null) menulis teks "null"
    rincian(pilih, 'perBidang', 'Per bidang', label.bidang), rincian(pilih, 'perFakultas', 'Per fakultas', label.fakultas)].filter(Boolean));
  gambar();
  wadah.replaceChildren(
    ...(stat.contoh ? [el('div', { class: 'spanduk-contoh', role: 'status' }, el('strong', {}, 'DATA CONTOH: angka di halaman ini sintetis, bukan data asli.'))] : []),
    el('header', { class: 'judul-halaman' }, el('div', {}, el('h1', {}, 'PKM ITS dalam Angka'),
      el('p', {}, `Program Kreativitas Mahasiswa di ${stat.pt}, dari Liga PKM ITS sampai PIMNAS.`))),
    el('div', { class: 'baris-tahun' }, el('div', { class: 'pilih-tahun', role: 'group', 'aria-label': 'Pilih tahun' }, el('span', { class: 'kecil' }, 'Tahun '), tombol),
      tombolExcel(() => unduhExcel('pkm-its-dalam-angka', lembarStatistik(stat)))),
    isiTahun,
    trenTahunan(stat),
    linktree(),
    el('footer', { class: 'kaki' }, `Sumber: pengumuman Kemdiktisaintek dan data Liga PKM ITS, diolah Kesatria Sepuluh Nopember. Diterbitkan ${stat.dibuat}. Hanya angka agregat, tanpa data pribadi. `,
      el('a', { href: 'nasional.html' }, 'PKM Nasional dalam Angka'), '. ', el('a', { href: './' }, 'Dashboard utama')));
}

// Jalan otomatis hanya di publik.html
const wadahPublik = document.getElementById('publik');
if (wadahPublik) {
  import('../data/statistik.js').then((m) => renderPublik(wadahPublik, m.STATISTIK)).catch(() => renderPublik(wadahPublik, null));
}
