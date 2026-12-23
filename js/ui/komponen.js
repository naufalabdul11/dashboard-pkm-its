// Komponen tampilan kecil. Semua teks dimasukkan lewat textContent (aman dari HTML sisipan).
import { unduhExcel, unduhPng } from '../io/unduh.js';
import { ikon } from './ikon.js';

/** Token warna (sama dengan css/app.css). Emas hanya untuk pencapaian: PIMNAS, medali, juara, sorotan PT kita. */
export const WARNA = {
  zirah: '#0C2D5E', kesatria: '#1F5FBF', kesatriaMuda: '#7FA6DE', langit: '#EDF2F9', garis: '#D6E0EE', baja: '#8A99AF',
  emas: '#C99A2E', emasMuda: '#F6EBCF', hijau: '#1F7A55', merah: '#B4412E',
};
/** Urutan warna seri grafik: biru dulu; emas di belakang supaya tidak terpakai untuk seri biasa. */
export const PALET = [WARNA.kesatria, WARNA.zirah, WARNA.kesatriaMuda, WARNA.hijau, WARNA.baja, WARNA.emas];
const HURUF = '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';

/** Opsi ECharts dengan palet dan huruf dashboard (opsi halaman tetap menang). */
export function opsiGrafik(opsi) {
  // tanpa animasi: grafik langsung tergambar juga di tab latar, laptop lambat, dan saat dicetak
  return { animation: false, color: PALET, textStyle: { fontFamily: HURUF, color: '#14233B' }, ...opsi };
}

export function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v);
  }
  for (const a of anak.flat()) if (a !== null && a !== undefined) e.append(a instanceof Node ? a : String(a));
  return e;
}

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('id-ID') : v ?? '');

/** Tabel dengan tombol "Unduh Excel". */
export function tabel(kolom, baris, opsi = {}) {
  const angka = (v) => typeof v === 'number' || v === '—';
  const kolomAngka = (k) => baris.some((b) => typeof b[k.kunci] === 'number') && baris.every((b) => angka(b[k.kunci]) || b[k.kunci] === null || b[k.kunci] === undefined);
  const kepala = el('tr', {}, kolom.map((k) => el('th', kolomAngka(k) ? { class: 'angka' } : {}, k.label)));
  const isi = baris.map((b) => el('tr', {}, kolom.map((k) => el('td', typeof b[k.kunci] === 'number' || b[k.kunci] === '—' ? { class: 'angka' } : {}, fmt(b[k.kunci])))));
  const tombol = opsi.namaUnduh
    ? el('button', { class: 'tombol kecil', type: 'button', onclick: () => unduhExcel(opsi.namaUnduh, [{ nama: opsi.namaLembar || 'Data', kolom, baris }]) }, 'Unduh Excel')
    : null;
  return el('div', { class: 'tabel-wadah' },
    tombol ? el('div', { class: 'aksi' }, tombol) : null,
    el('div', { class: 'gulir' }, el('table', {}, el('thead', {}, kepala), el('tbody', {}, isi))),
    baris.length ? null : el('p', { class: 'kosong' }, 'Tidak ada data.'));
}

export function kartu(label, nilai, catatan, opsi = {}) {
  return el('div', { class: `kartu${nilai === null ? ' redup' : ''}${opsi.kelas ? ` ${opsi.kelas}` : ''}` },
    el('div', { class: 'kartu-label' }, opsi.ikon ? ikon(opsi.ikon) : null, label),
    el('div', { class: `kartu-nilai${typeof nilai === 'string' && nilai.length > 14 ? ' teks' : ''}` }, nilai === null ? '—' : fmt(nilai)),
    catatan ? el('div', { class: 'kartu-catatan' }, catatan) : null);
}

const LEBAR_SEMPIT = 480;
/** Penyesuaian opsi untuk kanvas sempit (ponsel): label kategori dipecah baris, legenda satu baris, angka sumbu tidak bertumpuk. */
export function opsiSempit(opsi, lebar) {
  if (lebar >= LEBAR_SEMPIT) return opsi;
  const o = { ...opsi };
  if (o.legend) o.legend = { ...o.legend, type: 'scroll' };
  if (o.yAxis?.type === 'category') {
    o.yAxis = { ...o.yAxis, axisLabel: { ...o.yAxis.axisLabel, width: Math.min(120, Math.round(lebar * 0.36)), overflow: o.yAxis.data?.length > 20 ? 'truncate' : 'break', fontSize: 10, lineHeight: 11 } };
    o.xAxis = { ...o.xAxis, splitNumber: 3, axisLabel: { ...o.xAxis?.axisLabel, hideOverlap: true } };
  }
  return o;
}

/** Grafik ECharts (dimuat saat elemen tampil) dengan tombol "Unduh PNG". */
export function grafik(opsi, o = {}) {
  const { lebarMin, ...opsiEcharts } = opsi;
  const kanvas = el('div', { class: 'grafik', role: 'img', 'aria-label': o.label || 'Grafik' });
  if (o.tinggi) kanvas.style.height = `${o.tinggi}px`;
  // grafik peringkat: tiap batang butuh ruang untuk logo; di layar sempit wadahnya digulir
  if (lebarMin) kanvas.style.minWidth = `${lebarMin}px`;
  let chart = null;
  let sempit = null;
  let memulai = null;
  const tombol = o.namaUnduh
    ? el('button', { class: 'tombol kecil', type: 'button', onclick: () => chart && unduhPng(chart, o.namaUnduh) }, 'Unduh PNG')
    : null;
  const pasang = () => { sempit = kanvas.clientWidth < LEBAR_SEMPIT; chart.setOption(opsiGrafik(opsiSempit(opsiEcharts, kanvas.clientWidth)), true); };
  const ro = new ResizeObserver(() => {
    if (!kanvas.isConnected && chart) { chart.dispose(); chart = null; memulai = null; ro.disconnect(); return; } // halaman berganti: lepas memori
    if (!kanvas.isConnected || !kanvas.clientWidth) return;
    if (chart) {
      chart.resize();
      if (sempit !== kanvas.clientWidth < LEBAR_SEMPIT) pasang();
      return;
    }
    memulai ||= import('../libGrafik.js').then(({ echarts }) => {
      chart = echarts.init(kanvas, null, { renderer: 'canvas' });
      pasang();
    });
  });
  ro.observe(kanvas);
  return el('div', { class: 'panel' }, tombol ? el('div', { class: 'aksi' }, tombol) : null,
    lebarMin ? el('div', { class: 'gulir-grafik', tabindex: '0', role: 'group', 'aria-label': `${o.label || 'Grafik'}, bisa digulir ke samping` }, kanvas) : kanvas);
}

/** Keadaan kosong: siluet lambang KSN, penjelasan, dan tautan tindakan (tanpa panah). */
export function ajakan(teks, tautan, labelTautan) {
  return el('div', { class: 'ajakan' },
    el('img', { class: 'siluet', src: 'assets/lambang-ksn.png', alt: '' }),
    el('div', {}, el('p', {}, teks), el('a', { href: tautan, class: 'tombol' }, String(labelTautan).replace(/\s*→\s*$/, ''))));
}

/** Panel berjudul dengan ikon: bagian('Per bidang', 'liga', ...isi). */
export function bagian(judul, namaIkon, ...anak) {
  return el('section', { class: 'panel bagian' }, el('h2', {}, namaIkon ? ikon(namaIkon) : null, judul), ...anak);
}

/** Judul halaman: h1, satu kalimat penjelas, dan tombol aksi opsional di kanan. */
export function judulHalaman(judul, penjelas, ...aksi) {
  return el('header', { class: 'judul-halaman' },
    el('div', {}, el('h1', {}, judul), penjelas ? el('p', {}, penjelas) : null),
    aksi.length ? el('div', { class: 'aksi-judul' }, ...aksi) : null);
}

/** replaceChildren yang mengabaikan null/false. */
export function isi(wadah, ...anak) {
  wadah.replaceChildren(...anak.flat(Infinity).filter(Boolean));
}
