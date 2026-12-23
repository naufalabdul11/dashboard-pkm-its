// Logo perguruan tinggi (berkas lokal di assets/logo-pt/, lihat tools/unduh_logo_pt.py) dan lencana inisial cadangan.
import { LOGO_PT, NAMA_KE_KODE } from '../data/logoPt.js';
import { SINGKATAN } from '../core/awarding.js';
import { normTeks } from '../core/teks.js';

const SINGKAT_DARI_NAMA = Object.fromEntries(Object.entries(SINGKATAN).map(([s, n]) => [n.toLowerCase(), s]));
const KATA_SAMBUNG = new Set(['dan', 'di', 'of', 'the', '&', '-']);

/** Berkas logo untuk kode PT (6 digit) atau nama PT; null bila tidak ada. */
export function logoPT(kodeAtauNama) {
  const t = normTeks(kodeAtauNama);
  if (!t) return null;
  return LOGO_PT[t] || LOGO_PT[NAMA_KE_KODE[t.toLowerCase()]] || null;
}

/** Singkatan PT: singkatan umum (ITS, UGM) atau huruf awal kata (maks. 4). */
export function inisialPT(nama) {
  const t = normTeks(nama);
  const nomor = t.match(/^(.*\D)0*(\d{1,3})$/); // "Universitas Contoh 015" -> UC15, bukan UC0
  if (nomor) return inisialPT(nomor[1]).slice(0, 3) + nomor[2];
  if (SINGKAT_DARI_NAMA[t.toLowerCase()]) return SINGKAT_DARI_NAMA[t.toLowerCase()];
  const kata = t.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w && !KATA_SAMBUNG.has(w.toLowerCase()));
  const awal = kata.map((w) => w[0].toUpperCase()).join('').slice(0, 4);
  // singkatan resmi PT lain (mis. "UNM") tidak boleh dipakai: tambah huruf dari kata terakhir
  return SINGKATAN[awal] ? awal.slice(0, -1) + kata.at(-1).slice(0, 3).toUpperCase() : awal;
}
