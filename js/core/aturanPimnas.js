// Aturan juara umum PIMNAS per tahun (Pedoman/Panduan PIMNAS, "Penetapan Juara Umum"). Favorit tidak pernah dihitung.
// - sampai 2024: emas dulu, presentasi 80% dan poster 20%, dikali 3; seri dilihat perak, lalu perunggu.
// - 2025       : satu skor 3-2-1 (emas-perak-perunggu), presentasi 80% dan poster 20% (template awarding KSN).
// - mulai 2026 : emas dulu, presentasi 85% dan poster 15%; seri dilihat perak, lalu perunggu.
const ATURAN = [
  { sampai: 2024, jenis: 'emas', presentasi: 80, poster: 20, faktor: 3 },
  { sampai: 2025, jenis: 'skor', presentasi: 80, poster: 20, faktor: 1 },
  { sampai: Infinity, jenis: 'emas', presentasi: 85, poster: 15, faktor: 1 },
];

/** Aturan untuk satu tahun; tanpa tahun -> aturan skor 3-2-1 (isian lama yang belum bertahun). */
export const aturanPimnas = (tahun) => (tahun ? ATURAN.find((a) => Number(tahun) <= a.sampai) : ATURAN[1]);

/**
 * Nilai satu PT dari hitungan medali {emasPresentasi, perakPresentasi, perungguPresentasi, emasPoster, perakPoster, perungguPoster}.
 * @returns {{nilai: number, urut: number[]}} urut = bilangan bulat untuk membandingkan peringkat (berjenjang)
 */
export function nilaiPimnas(c, tahun) {
  const a = aturanPimnas(tahun);
  const b = (m) => a.presentasi * (c[`${m}Presentasi`] || 0) + a.poster * (c[`${m}Poster`] || 0);
  if (a.jenis === 'skor') { const s = 3 * b('emas') + 2 * b('perak') + b('perunggu'); return { nilai: s / 100, urut: [s] }; }
  return { nilai: (a.faktor * b('emas')) / 100, urut: [b('emas'), b('perak'), b('perunggu')] };
}

/** Urutkan turun menurut nilai lalu nama, dan beri `peringkat` (seri = peringkat sama). */
export function peringkatkan(baris, nama) {
  const banding = (x, y) => { const i = x.urut.findIndex((v, n) => v !== y.urut[n]); return i < 0 ? 0 : y.urut[i] - x.urut[i]; };
  baris.sort((x, y) => banding(x, y) || nama(x).localeCompare(nama(y), 'id'));
  for (const r of baris) r.peringkat = 1 + baris.filter((x) => banding(x, r) < 0).length;
  return baris;
}

/** Penjelasan aturan dalam satu kalimat. */
export function teksAturan(tahun) {
  const a = aturanPimnas(tahun);
  return a.jenis === 'skor'
    ? `skor ${a.presentasi}% presentasi + ${a.poster}% poster (emas 3, perak 2, perunggu 1)`
    : `medali emas (presentasi ${a.presentasi}%, poster ${a.poster}%${a.faktor > 1 ? `, dikali ${a.faktor}` : ''}); bila sama, dilihat perak lalu perunggu`;
}
