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
 * @param {{dinilai?: Set<string>|null}} opsi ID tim yang sudah dinilai (Laporan Review). Dari sekelompok duplikat,
 *   yang disimpan adalah yang pertama sudah dinilai; bila tidak ada, yang pertama.
 * @returns {{bersih: any[], dibuang: {tim: any, alasan: 'uji-coba'|'duplikat', keterangan: string}[], judulBedaBidang: any[][]}}
 */
export function bersihkan(tim, opsi = {}) {
  const dinilai = opsi.dinilai || null;
  const dibuang = [];
  const kelompok = new Map();
  for (const t of tim) {
    if (ujiCoba(t.judul)) {
      dibuang.push({ tim: t, alasan: 'uji-coba', keterangan: `Judul uji coba: "${t.judul}"` });
      continue;
    }
    const kunci = `${normJudul(t.judul)}|${kunciBidang(t)}`;
    if (!kelompok.has(kunci)) kelompok.set(kunci, []);
    kelompok.get(kunci).push(t);
  }
  const disimpan = new Set();
  for (const g of kelompok.values()) {
    const simpan = (dinilai && g.find((t) => dinilai.has(t.id))) || g[0];
    disimpan.add(simpan);
    const alasan = simpan !== g[0] ? ' (yang sudah dinilai)' : '';
    for (const t of g) if (t !== simpan) dibuang.push({ tim: t, alasan: 'duplikat', keterangan: `Duplikat judul + bidang dari ID ${simpan.id}${alasan}` });
  }
  const bersih = tim.filter((t) => disimpan.has(t));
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
