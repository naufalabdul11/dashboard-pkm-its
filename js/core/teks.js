// Normalisasi teks dan angka. Aturan harus identik dengan tools/turunkan_aturan.py.

/** Rapikan spasi (termasuk baris baru dan spasi tak-putus) dan pangkas. null/undefined -> "". */
export function normTeks(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/\s+/g, ' ').trim();
}

/** Kunci pembanding judul: normTeks lalu huruf kecil (docs/aturan-2025.md (b)). */
export function normJudul(s) {
  return normTeks(s).toLowerCase();
}

/** Angka dari sel: menerima number atau teks dengan koma/titik desimal. Selain itu null. */
export function parseAngka(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const t = v.trim().replace(',', '.');
  if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}
