// Himpunan Mahasiswa Departemen (HMD): pencocokan nama dan Data HMD (templat dashboard / ekspor Google Form).
import { normTeks } from './teks.js';
import { RUJUKAN } from '../data/rujukan.js';
import { cariBarisHeader } from './deteksi.js';

export const TEMPLAT_KOLOM = ['HMD', 'Mahasiswa aktif', 'Total pengurus', 'Pengurus ikut PKM', 'Database PKM (Ya/Tidak)', 'Nilai poin 1 (0-1)', 'Nilai poin 2 (0-1)'];

// nama panjang di form 2025 yang tidak memuat kode HMD
const ALIAS = { HIMPUNANANMAHASISWAMESIN: 'HMM', HIMPUNANMAHASISWAMESIN: 'HMM', HIMPUNANMAHASISWATEKNIKFISIKA: 'HMTF', HIMPUNANMAHASISWATEKNIKMESIN: 'HMM' };

/** Nama HMD bebas -> kode HMD di rujukan, atau null. */
export function kodeHmd(nama, rujukan = RUJUKAN) {
  const kode = new Set(rujukan.map((r) => r.hmd.toUpperCase()));
  const n = normTeks(nama).toUpperCase();
  if (!n) return null;
  const rapat = (s) => s.replace(/[\s.\-]+/g, '');
  const dasar = n.replace(/\([^)]*\)/g, '');
  // akhiran " ITS" / "-ITS" hanya dibuang bila dipisah spasi/strip (HIMABITS memang berakhiran ITS)
  for (const calon of [rapat(dasar), rapat(dasar.replace(/[-\s]+ITS\s*$/, ''))]) if (kode.has(calon)) return calon;
  const tanpaKurung = rapat(dasar.replace(/[-\s]+ITS\s*$/, ''));
  for (const m of n.matchAll(/\(([A-Z]+)\)/g)) if (kode.has(m[1])) return m[1];
  if (ALIAS[tanpaKurung] && kode.has(ALIAS[tanpaKurung])) return ALIAS[tanpaKurung];
  return null;
}

// "1.250" / "1,250" = seribu dua ratus lima puluh (pemisah ribuan); "12,5" = desimal
const RIBUAN = /^\d{1,3}([.,]\d{3})+$/;
const angkaMurni = (v) => (typeof v === 'number' ? Number.isInteger(v) : /^\s*(\d+|\d{1,3}([.,]\d{3})+)\s*$/.test(String(v ?? '')));
function angkaPertama(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const m = String(v ?? '').match(/\d+(?:[.,]\d+)*/);
  if (!m) return null;
  if (RIBUAN.test(m[0])) return Number(m[0].replace(/[.,]/g, ''));
  const d = m[0].match(/^\d+(?:[.,]\d+)?/)[0];
  return Number(d.replace(',', '.'));
}
const yaTidak = (v) => (/^\s*ya\b/i.test(String(v ?? '')) ? true : /^\s*tidak\b/i.test(String(v ?? '')) ? false : null);

const FORM = {
  nama: 'Nama HMD', mahasiswa: 'Total jumlah mahasiswa aktif', pengurus: 'Total jumlah pengurus',
  pengurusIkut: 'Jumlah pengurus yang ikut', database: 'Apakah HMD memiliki database',
};
const TEMPLAT = { nama: 'HMD', mahasiswa: 'Mahasiswa aktif', pengurus: 'Total pengurus', pengurusIkut: 'Pengurus ikut PKM',
  database: 'Database PKM (Ya/Tidak)', poin1: 'Nilai poin 1 (0-1)', poin2: 'Nilai poin 2 (0-1)' };

/**
 * @param {any[][]} baris
 * @param {'templat'|'form'} jenis
 * @returns {{hmd: {[kode: string]: {nama, mahasiswa, pengurus, pengurusIkut, database, poin1, poin2, cek: string[]}}, peringatan: string[]}}
 */
export function parseDataHmd(baris, jenis) {
  const peta = jenis === 'form' ? FORM : TEMPLAT;
  const wajib = jenis === 'form' ? ['Nama HMD', 'Total jumlah mahasiswa aktif departemen'] : ['HMD', 'Mahasiswa aktif'];
  const iH = cariBarisHeader(baris, wajib);
  if (iH < 0) return { hmd: {}, peringatan: ['Header Data HMD tidak ditemukan.'] };
  const h = baris[iH].map(normTeks);
  const kol = Object.fromEntries(Object.entries(peta).map(([k, label]) => [k, h.findIndex((x) => (jenis === 'form' ? x.startsWith(label) : x === label))]));
  const sel = (r, k) => (kol[k] >= 0 ? r[kol[k]] : null);
  const hmd = {};
  const peringatan = [];
  for (const r of baris.slice(iH + 1)) {
    if (!r || r.every((c) => normTeks(c) === '')) continue;
    const nama = normTeks(sel(r, 'nama'));
    const kode = kodeHmd(nama);
    if (!kode) { peringatan.push(`HMD tidak dikenal: "${nama || '(kosong)'}" — tambahkan ke rujukan atau perbaiki namanya.`); continue; }
    if (hmd[kode]) peringatan.push(`HMD ${kode} muncul lebih dari sekali; baris terakhir yang dipakai.`);
    const cek = [];
    const ambilAngka = (k) => {
      const v = sel(r, k);
      if (v === null || v === undefined || normTeks(v) === '') return null;
      if (!angkaMurni(v)) cek.push(k);
      return angkaPertama(v);
    };
    const poin = (k) => {
      if (jenis !== 'templat') return null;
      const v = sel(r, k);
      if (v === null || v === undefined || normTeks(v) === '') return null;
      const x = angkaPertama(v);
      if (x === null || x < 0 || x > 1) { peringatan.push(`Nilai ${k === 'poin1' ? 'poin 1' : 'poin 2'} HMD ${kode} harus 0–1; diabaikan.`); return null; }
      return x;
    };
    hmd[kode] = { nama, mahasiswa: ambilAngka('mahasiswa'), pengurus: ambilAngka('pengurus'), pengurusIkut: ambilAngka('pengurusIkut'),
      database: yaTidak(sel(r, 'database')), poin1: poin('poin1'), poin2: poin('poin2'), cek };
    if (cek.length) peringatan.push(`Data HMD ${kode} perlu dicek (${cek.join(', ')} bukan angka murni).`);
  }
  return { hmd, peringatan };
}
