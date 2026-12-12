// Mengenali jenis sheet dari baris header-nya, bukan dari nama file.
import { normTeks } from './teks.js';

export const JENIS = {
  dataTim: { label: 'Data Tim (SIM Puspresnas)', wajib: ['ID Tim', 'Judul Luaran', 'Bidang Kompetisi'] },
  review: { label: 'Laporan Review (SIM Puspresnas)', wajib: ['Tim/Judul', 'Review Dosen', 'Nilai Rata-rata'] },
};

const BATAS_BARIS_HEADER = 15;

/** Indeks baris header (0-based) yang memuat semua label wajib, atau -1. */
export function cariBarisHeader(baris, wajib) {
  const n = Math.min(baris.length, BATAS_BARIS_HEADER);
  for (let i = 0; i < n; i++) {
    const sel = new Set((baris[i] || []).map(normTeks));
    if (wajib.every((w) => sel.has(w))) return i;
  }
  return -1;
}

/** Jenis sebuah sheet: 'dataTim' | 'review' | null. */
export function jenisSheet(baris) {
  for (const [jenis, { wajib }] of Object.entries(JENIS)) {
    if (cariBarisHeader(baris || [], wajib) >= 0) return jenis;
  }
  return null;
}

/**
 * @param {{[nama: string]: any[][]}} sheets
 * @returns {{jenis: 'dataTim'|'review'|null, sheet: string|null, peringatan: string[]}}
 */
export function deteksiWorkbook(sheets) {
  let hasil = { jenis: null, sheet: null, peringatan: [] };
  for (const [nama, baris] of Object.entries(sheets || {})) {
    const jenis = jenisSheet(baris);
    if (!jenis) continue;
    if (!hasil.sheet) {
      hasil = { jenis, sheet: nama, peringatan: [] };
    } else {
      hasil.peringatan.push(`Sheet "${nama}" juga berformat ${JENIS[jenis].label} dan diabaikan; yang dipakai sheet "${hasil.sheet}".`);
    }
  }
  return hasil;
}
