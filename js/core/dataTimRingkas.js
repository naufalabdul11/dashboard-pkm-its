// Ekspor "Unduh Data Tim" SIM Puspresnas (daftar-summary-pkm, sheet "Data Tim PKM"): bertingkat,
// satu baris per tim berisi KETUA dan dosen pembimbing (anggota lain tidak ikut). Tidak memuat tahun/tahapan.
import { normTeks } from './teks.js';
import { normBidang } from './bidang.js';
import { JENIS, cariBarisHeader } from './deteksi.js';
import { petaKolom } from './review.js';

export const BATAS_SATU_TAHUN = 3500;

/**
 * @returns {{tim: import('./dataTim.js').TimDaftar[], anggota: Map<string, {nrp, nama, departemen}[]>,
 *   pembimbing: Map<string, {nidn, nama, departemen}>, peringatan: string[]}}
 */
export function parseDataTimRingkas(baris) {
  const iH = cariBarisHeader(baris, JENIS.dataTimRingkas.wajib);
  if (iH < 0) return { tim: [], anggota: new Map(), pembimbing: new Map(), peringatan: ['Header Data Tim (ringkas) tidak ditemukan.'] };
  const peta = petaKolom(baris[iH].map(normTeks), baris[iH + 1] || []);
  const sel = (r, g, sub = '') => { const c = peta[g]?.[sub]; return c === undefined ? null : r[c]; };
  const teks = (r, g, sub) => normTeks(sel(r, g, sub));
  const tim = [];
  const anggota = new Map();
  const pembimbing = new Map();
  const takDikenal = new Map();
  let cur = null;
  let ganda = 0;
  for (const r of baris.slice(iH + 2)) {
    if (!r || r.every((c) => normTeks(c) === '')) continue;
    const id = teks(r, 'ID Tim');
    const mhs = { nrp: teks(r, 'Mahasiswa', 'NRP').replace(/\.0$/, ''), nama: teks(r, 'Mahasiswa', 'Nama'), departemen: teks(r, 'Mahasiswa', 'Departemen') };
    if (id && anggota.has(id)) { ganda++; cur = null; continue; }
    if (id) {
      const bidangAsli = teks(r, 'Bidang');
      const bidang = normBidang(bidangAsli);
      if (!bidang) takDikenal.set(bidangAsli, (takDikenal.get(bidangAsli) || 0) + 1);
      cur = { id, judul: teks(r, 'Tim/Judul'), ketua: mhs.nama, bidang, bidangAsli, statusUpload: teks(r, 'Status Upload').toUpperCase(), tahapan: '', dibuat: null, diperbarui: null };
      tim.push(cur);
      anggota.set(id, []);
      const dosen = { nidn: teks(r, 'Dosen', 'NIDN'), nama: teks(r, 'Dosen', 'Nama'), departemen: teks(r, 'Dosen', 'Departemen') };
      if (dosen.nama || dosen.nidn) pembimbing.set(id, dosen);
    }
    if (cur && (mhs.nrp || mhs.nama)) anggota.get(cur.id).push(mhs); // baris lanjutan (bila ada) = anggota lain
  }
  const peringatan = [...takDikenal].map(([nama, n]) => `Bidang tidak dikenal: "${nama || '(kosong)'}" (${n} tim) — dimasukkan ke "Tidak dikenal".`);
  if (ganda) peringatan.push(`${ganda} ID Tim muncul lebih dari sekali; baris pertama yang dipakai.`);
  if (tim.length > BATAS_SATU_TAHUN) {
    peringatan.push(`File berisi ${tim.length.toLocaleString('id-ID')} tim — kemungkinan semua tahun. Di SIM Puspresnas, pilih Filter Kompetisi tahun yang diinginkan sebelum "Unduh Data Tim".`);
  }
  return { tim, anggota, pembimbing, peringatan };
}
