// Pengumuman calon penerima akun Simbelmawa (ITS): parser dan pencocokan ke tim bersih.
// Aturan: docs/aturan-2025.md (f). Harus identik dengan cocokkan_calon() di tools/turunkan_aturan.py.
import { normTeks, normJudul } from './teks.js';
import { normBidang } from './bidang.js';
import { JENIS, cariBarisHeader } from './deteksi.js';

/** @returns {{calon: {no: any, bidang: string|null, bidangAsli: string, judul: string, ketua: string, departemen: string, pembimbing: string}[], peringatan: string[]}} */
export function parseCalonAkun(baris) {
  const iH = cariBarisHeader(baris, JENIS.calonAkun.wajib);
  if (iH < 0) return { calon: [], peringatan: ['Header pengumuman calon akun tidak ditemukan.'] };
  const h = baris[iH].map(normTeks);
  const k = (n) => h.indexOf(n);
  const kol = { no: k('No'), bidang: k('Bidang PKM'), judul: k('Judul PKM'), ketua: k('Nama Ketua'), departemen: k('Departemen Ketua'), pembimbing: k('Dosen Pembimbing') };
  const ambil = (r, i) => (i >= 0 ? r[i] : null);
  const calon = [];
  const takDikenal = new Map();
  let tanpaJudul = 0;
  for (const r of baris.slice(iH + 1)) {
    if (!r || r.every((c) => normTeks(c) === '')) continue;
    const judul = normTeks(ambil(r, kol.judul));
    if (!judul) { tanpaJudul++; continue; }
    const bidangAsli = normTeks(ambil(r, kol.bidang));
    const bidang = normBidang(bidangAsli);
    if (!bidang) takDikenal.set(bidangAsli, (takDikenal.get(bidangAsli) || 0) + 1);
    calon.push({
      no: ambil(r, kol.no), bidang, bidangAsli, judul, ketua: normTeks(ambil(r, kol.ketua)),
      departemen: normTeks(ambil(r, kol.departemen)), pembimbing: normTeks(ambil(r, kol.pembimbing)),
    });
  }
  const peringatan = [...takDikenal].map(([n, j]) => `Bidang tidak dikenal di pengumuman calon akun: "${n || '(kosong)'}" (${j} tim).`);
  if (tanpaJudul) peringatan.push(`${tanpaJudul} baris calon tanpa judul dilewati.`);
  return { calon, peringatan };
}

const kunciKetua = (s) => normTeks(s).toLowerCase();

/**
 * Cocokkan calon ke tim bersih: (1) judul + bidang, (2) judul, (3) ketua + bidang (ketua tidak kosong),
 * tiap tahap untuk semua calon dulu. Satu tim dipakai sekali.
 * @returns {{cocok: {calon: object, tim: object, cara: 'judul+bidang'|'judul'|'ketua+bidang'}[], takCocok: object[]}}
 */
export function cocokkanCalon(calon, bersih) {
  const indeks = (fn) => {
    const m = new Map();
    for (const t of bersih || []) {
      const k = fn(t);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(t);
    }
    return m;
  };
  const cara = [
    ['judul+bidang', indeks((t) => `${normJudul(t.judul)}|${t.bidang}`), (c) => `${normJudul(c.judul)}|${c.bidang}`],
    ['judul', indeks((t) => normJudul(t.judul)), (c) => normJudul(c.judul)],
    // nama ketua kosong tidak boleh menjadi kunci (akan cocok dengan sembarang tim berketua kosong)
    ['ketua+bidang', indeks((t) => `${kunciKetua(t.ketua)}|${t.bidang}`), (c) => (kunciKetua(c.ketua) ? `${kunciKetua(c.ketua)}|${c.bidang}` : null)],
  ];
  // Tiap cara dijalankan untuk SEMUA calon sebelum cara berikutnya, agar calon yang cocok persis
  // tidak didahului calon lain yang hanya cocok judul.
  const terpakai = new Set();
  const hasilPer = new Map();
  const daftar = calon || [];
  for (const [nama, m, kunci] of cara) {
    daftar.forEach((c, i) => {
      if (hasilPer.has(i)) return;
      const k = kunci(c);
      const t = k === null ? null : (m.get(k) || []).find((x) => !terpakai.has(x));
      if (t) { terpakai.add(t); hasilPer.set(i, { calon: c, tim: t, cara: nama }); }
    });
  }
  const cocok = [];
  const takCocok = [];
  daftar.forEach((c, i) => (hasilPer.has(i) ? cocok.push(hasilPer.get(i)) : takCocok.push(c)));
  return { cocok, takCocok };
}
