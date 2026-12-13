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

/** Departemen dari nama prodi ("S1 Teknik Elektro", "S.Tr. Teknik Rekayasa Otomasi"); null bila tidak dikenal. */
export function departemenDariProdi(prodi, rujukan = RUJUKAN) {
  const p = normTeks(prodi);
  if (!p) return null;
  const tanpaJenjang = p.replace(/^(S1|S-1|S2|S3|D3|D4|S\.Tr\.)\s+/i, '');
  return cariDepartemen(p, rujukan) || cariDepartemen(tanpaJenjang, rujukan);
}

/**
 * Departemen dari 4 digit awal NRP/NIM lewat tabel kode prodi (dipakai untuk ketua di PDF pengumuman).
 * @returns {{departemen: string, fakultas: string, hmd: string} | null}
 */
export function departemenDariNrp(nrp, kodeNrp = KODE_NRP, rujukan = RUJUKAN) {
  const awal = normTeks(nrp).slice(0, 4);
  if (!/^\d{4}$/.test(awal)) return null;
  const k = kodeNrp.find((x) => x.kode === awal);
  return k ? departemenDariProdi(k.prodi, rujukan) : null;
}

// Julukan fakultas ITS -> nama lengkap (kode di data = julukan).
export const FAKULTAS = {
  SCIENTICS: 'Fakultas Sains dan Analitika Data',
  INDSYS: 'Fakultas Teknologi Industri dan Rekayasa Sistem',
  CIVPLAN: 'Fakultas Teknik Sipil, Perencanaan, dan Kebumian',
  MARTECH: 'Fakultas Teknologi Kelautan',
  ELECTICS: 'Fakultas Teknologi Elektro dan Informatika Cerdas',
  CREABIZ: 'Fakultas Desain Kreatif dan Bisnis Digital',
  VOCATION: 'Fakultas Vokasi',
  MEDICS: 'Fakultas Kedokteran dan Kesehatan',
};

/** "MEDICS" -> "Fakultas Kedokteran dan Kesehatan (MEDICS)"; kode lain dikembalikan apa adanya. */
export function namaFakultas(kode) {
  return FAKULTAS[kode] ? `${FAKULTAS[kode]} (${kode})` : kode;
}
