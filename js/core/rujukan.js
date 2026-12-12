// Pencarian departemen -> fakultas -> HMD.
import { normTeks } from './teks.js';
import { RUJUKAN } from '../data/rujukan.js';

const kunci = (s) => normTeks(s).toLowerCase().replace(/^departemen\s+/, '');

const cache = new WeakMap();
function indeks(rujukan) {
  if (!cache.has(rujukan)) {
    const m = new Map();
    for (const r of rujukan) {
      for (const nama of [r.departemen, ...(r.alias || [])]) {
        const k = kunci(nama);
        if (k && !m.has(k)) m.set(k, r);
      }
    }
    cache.set(rujukan, m);
  }
  return cache.get(rujukan);
}

/** @returns {{departemen: string, fakultas: string, hmd: string} | null} */
export function cariDepartemen(nama, rujukan = RUJUKAN) {
  const r = indeks(rujukan).get(kunci(nama));
  return r ? { departemen: r.departemen, fakultas: r.fakultas, hmd: r.hmd } : null;
}
