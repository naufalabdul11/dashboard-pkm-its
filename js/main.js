// Router hash sederhana: #ringkasan, #liga, #review, #simbelmawa, #pendanaan, #penghargaan, #database, #perbandingan, #unggah, #tentang.
import { langgan, ambil, setel } from './state.js';
import * as lokal from './io/simpanLokal.js';
import { perbaruiSpanduk, muatContoh } from './ui/contoh.js';
import { tahunDataset } from './ui/turunan.js';
import { ikon, pasangSprite } from './ui/ikon.js';

// ikon navigasi (sprite buatan sendiri)
pasangSprite();
document.querySelectorAll('[data-ikon]').forEach((a) => a.prepend(ikon(a.dataset.ikon)));

const RUTE = {
  ringkasan: () => import('./ui/ringkasan.js'),
  unggah: () => import('./ui/unggah.js'),
  liga: () => import('./ui/liga.js'),
  review: () => import('./ui/review.js'),
  simbelmawa: () => import('./ui/simbelmawa.js'),
  pendanaan: () => import('./ui/pendanaan.js'),
  awarding: () => import('./ui/awarding.js'),
  penghargaan: () => import('./ui/penghargaan.js'),
  database: () => import('./ui/database.js'),
  perbandingan: () => import('./ui/perbandingan.js'),
  tentang: () => import('./ui/tentang.js'),
};
const wadah = document.getElementById('isi');

/** Ponsel: menu mendatar digulir supaya halaman aktif terlihat (tanpa menggulir dokumen). */
function gulirMenu() {
  const a = document.querySelector('.samping [aria-current]');
  const nav = a?.closest('.samping');
  if (nav && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += a.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - a.offsetWidth) / 2;
}

async function tampil() {
  const nama = location.hash.slice(1) in RUTE ? location.hash.slice(1) : 'ringkasan';
  document.querySelectorAll('[data-rute]').forEach((a) => {
    if (a.dataset.rute === nama) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  gulirMenu();
  try {
    const modul = await RUTE[nama]();
    if (nama !== (location.hash.slice(1) in RUTE ? location.hash.slice(1) : 'ringkasan')) return; // sudah pindah halaman selagi memuat
    modul.render(wadah);
  } catch (e) {
    wadah.textContent = `Halaman gagal dimuat: ${e.message}`;
    console.error(e);
  }
}

document.fonts?.ready.then(gulirMenu); // lebar menu berubah setelah huruf selesai dimuat
window.addEventListener('resize', gulirMenu);
window.addEventListener('hashchange', () => tampil().then(() => window.scrollTo(0, 0)));
// Halaman selain Unggah digambar ulang saat data berubah (Unggah menggambar dirinya sendiri).
const spanduk = document.getElementById('spanduk-contoh');
const labelTahun = document.getElementById('label-tahun');
const tulisTahun = (s) => { if (labelTahun) labelTahun.textContent = `PKM ${tahunDataset(s)}`; };
langgan((s) => { perbaruiSpanduk(spanduk, s); tulisTahun(s); if (!['#unggah', '#awarding'].includes(location.hash)) tampil(); });
perbaruiSpanduk(spanduk, ambil());
tulisTahun(ambil());
tampil();
// "Simpan di laptop ini" menyala: muat database antar-tahun yang tersimpan (tidak untuk tautan demo)
const demo = new URLSearchParams(location.search).has('contoh');
// gabungkan dengan yang mungkin sudah diunggah sebelum pemuatan selesai (tahun di memori menang); tidak untuk data contoh
if (!demo && lokal.aktif()) lokal.muat().then((db) => { if (db && !ambil().contoh) setel('basisData', new Map([...db, ...(ambil().basisData || new Map())].sort((a, b) => a[0] - b[0]))); });
// ?contoh=1 di alamat: langsung muat data contoh (tautan demo)
if (demo) {
  history.replaceState(null, '', location.pathname + location.hash); // muat ulang tidak memuat contoh lagi
  muatContoh({ tanpaKonfirmasi: true }).then(() => { if (location.hash === '#unggah') tampil(); });
}
