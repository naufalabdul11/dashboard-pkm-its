// Pencarian departemen -> fakultas -> HMD.
import { normTeks } from './teks.js';
import { RUJUKAN } from '../data/rujukan.js';
import { KODE_NRP } from '../data/kodeNrp.js';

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

/**
 * Departemen dari 4 digit awal NRP/NIM lewat tabel kode prodi (dipakai untuk ketua di PDF pengumuman).
 * @returns {{departemen: string, fakultas: string, hmd: string} | null}
 */
export function departemenDariNrp(nrp, kodeNrp = KODE_NRP, rujukan = RUJUKAN) {
  const awal = normTeks(nrp).slice(0, 4);
  if (!/^\d{4}$/.test(awal)) return null;
  const k = kodeNrp.find((x) => x.kode === awal);
  if (!k) return null;
  const tanpaJenjang = normTeks(k.prodi).replace(/^(S1|S-1|S2|S3|D3|D4|S\.Tr\.)\s+/i, '');
  return cariDepartemen(k.prodi, rujukan) || cariDepartemen(tanpaJenjang, rujukan);
}
