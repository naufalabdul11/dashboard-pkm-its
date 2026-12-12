// Pembersihan data pendaftar sesuai docs/aturan-2025.md (a) dan (b).
import { normJudul } from './teks.js';

// (a) judul berupa kata berawalan "test" + paling banyak 2 kata lain
const RE_UJI = /^\s*test\w*(\s+\w+){0,2}\s*$/i;

export function ujiCoba(judul) {
  return RE_UJI.test(String(judul ?? ''));
}

const kunciBidang = (t) => t.bidang ?? `?${t.bidangAsli}`;

/**
 * @param {import('./dataTim.js').TimDaftar[]} tim
 * @returns {{bersih: any[], dibuang: {tim: any, alasan: 'uji-coba'|'duplikat', keterangan: string}[], judulBedaBidang: any[][]}}
 */
export function bersihkan(tim) {
  const dibuang = [];
  const pertama = new Map();
  const bersih = [];
  for (const t of tim) {
    if (ujiCoba(t.judul)) {
      dibuang.push({ tim: t, alasan: 'uji-coba', keterangan: `Judul uji coba: "${t.judul}"` });
      continue;
    }
    const kunci = `${normJudul(t.judul)}|${kunciBidang(t)}`;
    const asal = pertama.get(kunci);
    if (asal) {
      dibuang.push({ tim: t, alasan: 'duplikat', keterangan: `Duplikat judul + bidang dari ID ${asal.id}` });
      continue;
    }
    pertama.set(kunci, t);
    bersih.push(t);
  }
  // urutkan dibuang mengikuti urutan asli
  const urutan = new Map(tim.map((t, i) => [t, i]));
  dibuang.sort((a, b) => urutan.get(a.tim) - urutan.get(b.tim));

  const perJudul = new Map();
  for (const t of bersih) {
    const k = normJudul(t.judul);
    if (!perJudul.has(k)) perJudul.set(k, []);
    perJudul.get(k).push(t);
  }
  const judulBedaBidang = [...perJudul.values()].filter((g) => g.length > 1);
  return { bersih, dibuang, judulBedaBidang };
}
