// Ranking per bidang (docs/aturan-2025.md (e)).
import { bernilai } from './review.js';
import { BIDANG } from './bidang.js';

/**
 * @param {Array} tim TimGabung (tim bersih + review)
 * @returns {{[kode: string]: {peringkat: number, id: string, judul: string, ketua: string, departemen: string, nilaiRata: number}[]}}
 */
export function rankingPerBidang(tim) {
  const per = new Map();
  for (const t of tim) {
    if (!t.bidang || !bernilai(t.review)) continue;
    if (!per.has(t.bidang)) per.set(t.bidang, []);
    per.get(t.bidang).push(t);
  }
  const hasil = {};
  for (const { kode } of BIDANG) {
    const daftar = per.get(kode);
    if (!daftar) continue;
    daftar.sort((a, b) => b.review.nilaiRata - a.review.nilaiRata || a.judul.localeCompare(b.judul, 'id'));
    let peringkat = 0;
    hasil[kode] = daftar.map((t, i) => {
      if (i === 0 || t.review.nilaiRata !== daftar[i - 1].review.nilaiRata) peringkat = i + 1;
      return { peringkat, id: t.id, judul: t.judul, ketua: t.ketua, departemen: t.departemen, nilaiRata: t.review.nilaiRata };
    });
  }
  return hasil;
}
