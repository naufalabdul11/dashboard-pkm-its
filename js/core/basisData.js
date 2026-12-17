// Kueri database multi-tahun (Map tahun -> arsip): saring tim dan rekap antar-tahun.
// Nilai null berarti "tidak ada data untuk tahap itu di tahun itu" (mis. riwayat 2022–2024 tanpa data Liga), bukan 0.
import { normTeks } from './teks.js';

/** Tahap berurutan dari awal sampai akhir perjalanan PKM. */
export const TAHAP = ['liga', 'minimal300', 'akun', 'didanai', 'insentif', 'pimnas'];
export const LABEL_TAHAP = {
  liga: 'Pendaftar Liga', minimal300: 'Nilai ≥ 300', akun: 'Akun Simbelmawa', didanai: 'Didanai', insentif: 'Insentif', pimnas: 'PIMNAS',
};
const KUNCI_REKAP = { liga: 'pendaftar', minimal300: 'minimal300', akun: 'akun', didanai: 'didanai', insentif: 'insentif', pimnas: 'pimnas' };

const semuaTim = (db) => [...db.values()].flatMap((a) => a.tim);
/** Jumlah tim yang mencapai tahap; null bila semua baris tahun itu tidak punya data tahap tersebut. */
const hitung = (tim, tahap) => (tim.some((t) => t[tahap] !== null && t[tahap] !== undefined) ? tim.filter((t) => t[tahap] === true).length : null);

/**
 * @param {Map<number, {tim: object[], anggota: object[]}>} db
 * @param {{tahun?: number[], bidang?: string[], fakultas?: string[], departemen?: string[], tahap?: string, cari?: string}} f
 */
export function saringTim(db, f = {}) {
  const ada = (daftar, v) => !daftar || !daftar.length || daftar.includes(v);
  const cari = normTeks(f.cari).toLowerCase();
  let namaPerTim = null;
  if (cari) {
    namaPerTim = new Map();
    for (const a of db.values()) {
      for (const g of a.anggota) {
        const kunci = `${g.tahun}|${g.id}`;
        namaPerTim.set(kunci, `${namaPerTim.get(kunci) || ''} ${normTeks(g.nama).toLowerCase()}`);
      }
    }
  }
  return semuaTim(db)
    .filter((t) => ada(f.tahun, t.tahun) && ada(f.bidang, t.bidang) && ada(f.fakultas, t.fakultas) && ada(f.departemen, t.departemen))
    .filter((t) => !f.tahap || t[f.tahap] === true)
    .filter((t) => !cari || normTeks(t.judul).toLowerCase().includes(cari) || normTeks(t.id).toLowerCase().includes(cari)
      || (namaPerTim.get(`${t.tahun}|${t.id}`) || '').includes(cari))
    .sort((a, b) => b.tahun - a.tahun || String(a.bidang ?? '').localeCompare(String(b.bidang ?? '')) || String(a.judul ?? '').localeCompare(String(b.judul ?? ''), 'id'));
}

/** Satu baris per tahun (urut naik): jumlah tim per tahap. */
export function rekapTahunan(db) {
  return [...db.keys()].sort((a, b) => a - b).map((tahun) => {
    const tim = db.get(tahun).tim;
    return { tahun, ...Object.fromEntries(TAHAP.map((t) => [KUNCI_REKAP[t], hitung(tim, t)])) };
  });
}

/**
 * Jumlah tim yang mencapai `tahap`, per kategori (`kunci`) per tahun.
 * @returns {{kategori: string[], tahun: number[], nilai: (number|null)[][]}} nilai[i][j] = kategori i, tahun j
 */
export function rekapPer(db, kunci, tahap) {
  const tahun = [...db.keys()].sort((a, b) => a - b);
  const adaData = tahun.map((th) => hitung(db.get(th).tim, tahap) !== null);
  const m = new Map();
  tahun.forEach((th, j) => {
    for (const t of db.get(th).tim) {
      if (t[tahap] !== true) continue;
      const k = t[kunci] ?? 'Tidak dikenal';
      if (!m.has(k)) m.set(k, tahun.map(() => 0));
      m.get(k)[j]++;
    }
  });
  const kategori = [...m.keys()].sort((a, b) => m.get(b).reduce((x, y) => x + y, 0) - m.get(a).reduce((x, y) => x + y, 0) || String(a).localeCompare(String(b), 'id'));
  return { kategori, tahun, nilai: kategori.map((k) => m.get(k).map((v, j) => (adaData[j] ? v : null))) };
}

/** Label tahap terjauh yang dicapai tim, atau '—'. */
export function tahapTertinggi(t) {
  const urut = ['pimnas', 'insentif', 'didanai', 'akun', 'minimal300', 'liga'];
  const k = urut.find((x) => t[x] === true);
  return k ? LABEL_TAHAP[k] : '—';
}

/** Medali PT kita per tahun (urut naik); null untuk tahun tanpa data medali sama sekali. Favorit tidak masuk skor. */
export function rekapMedali(db, ptKita) {
  const kita = normTeks(ptKita).toLowerCase();
  return [...db.keys()].sort((a, b) => a - b).map((tahun) => {
    const m = db.get(tahun).medali || [];
    if (!m.length) return { tahun, emas: null, perak: null, perunggu: null, favorit: null, skor: null };
    const punya = m.filter((x) => normTeks(x.pt).toLowerCase() === kita);
    const n = (p, pen) => punya.filter((x) => x.peringkat === p && (!pen || x.penilaian === pen)).length;
    const nilai = (pen) => 3 * n('emas', pen) + 2 * n('perak', pen) + n('perunggu', pen);
    return { tahun, emas: n('emas'), perak: n('perak'), perunggu: n('perunggu'), favorit: n('favorit'), skor: (8 * nilai('presentasi') + 2 * nilai('poster')) / 10 };
  });
}
