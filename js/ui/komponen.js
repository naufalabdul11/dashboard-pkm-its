// Komponen tampilan kecil. Semua teks dimasukkan lewat textContent (aman dari HTML sisipan).
import { unduhExcel, unduhPng } from '../io/unduh.js';

export function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const a of anak.flat()) if (a !== null && a !== undefined) e.append(a instanceof Node ? a : String(a));
  return e;
}

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('id-ID') : v ?? '');

/** Tabel dengan tombol "Unduh Excel". */
export function tabel(kolom, baris, opsi = {}) {
  const kepala = el('tr', {}, kolom.map((k) => el('th', {}, k.label)));
  const isi = baris.map((b) => el('tr', {}, kolom.map((k) => el('td', typeof b[k.kunci] === 'number' ? { class: 'angka' } : {}, fmt(b[k.kunci])))));
  const tombol = opsi.namaUnduh
    ? el('button', { class: 'tombol kecil', type: 'button', onclick: () => unduhExcel(opsi.namaUnduh, [{ nama: opsi.namaLembar || 'Data', kolom, baris }]) }, 'Unduh Excel')
    : null;
  return el('div', { class: 'tabel-wadah' },
    tombol ? el('div', { class: 'aksi' }, tombol) : null,
    el('div', { class: 'gulir' }, el('table', {}, el('thead', {}, kepala), el('tbody', {}, isi))),
    baris.length ? null : el('p', { class: 'kosong' }, 'Tidak ada data.'));
}

export function kartu(label, nilai, catatan) {
  return el('div', { class: `kartu${nilai === null ? ' redup' : ''}` },
    el('div', { class: 'kartu-label' }, label),
    el('div', { class: `kartu-nilai${typeof nilai === 'string' && nilai.length > 14 ? ' teks' : ''}` }, nilai === null ? '—' : fmt(nilai)),
    catatan ? el('div', { class: 'kartu-catatan' }, catatan) : null);
}

/** Grafik ECharts (dimuat saat elemen tampil) dengan tombol "Unduh PNG". */
export function grafik(opsi, o = {}) {
  const kanvas = el('div', { class: 'grafik', role: 'img', 'aria-label': o.label || 'Grafik' });
  if (o.tinggi) kanvas.style.height = `${o.tinggi}px`;
  let chart = null;
  let memulai = null;
  const tombol = o.namaUnduh
    ? el('button', { class: 'tombol kecil', type: 'button', onclick: () => chart && unduhPng(chart, o.namaUnduh) }, 'Unduh PNG')
    : null;
  const ro = new ResizeObserver(() => {
    if (!kanvas.isConnected || !kanvas.clientWidth) return;
    if (chart) { chart.resize(); return; }
    memulai ||= import('../lib.js').then(({ echarts }) => {
      chart = echarts.init(kanvas, null, { renderer: 'canvas' });
      chart.setOption(opsi);
    });
  });
  ro.observe(kanvas);
  return el('div', { class: 'panel' }, tombol ? el('div', { class: 'aksi' }, tombol) : null, kanvas);
}

export function ajakan(teks, tautan, labelTautan) {
  return el('div', { class: 'ajakan' }, el('p', {}, teks), el('a', { href: tautan }, labelTautan));
}

/** replaceChildren yang mengabaikan null/false. */
export function isi(wadah, ...anak) {
  wadah.replaceChildren(...anak.flat(Infinity).filter(Boolean));
}
