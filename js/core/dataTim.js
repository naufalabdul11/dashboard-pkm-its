// Parser ekspor "Data Tim" SIM Puspresnas.
import { normTeks } from './teks.js';
import { normBidang } from './bidang.js';
import { JENIS, cariBarisHeader } from './deteksi.js';

/**
 * @typedef {{id: string, judul: string, ketua: string, bidang: string|null, bidangAsli: string,
 *   tahapan: string, dibuat: any, diperbarui: any}} TimDaftar
 * @param {any[][]} baris
 * @returns {{tim: TimDaftar[], peringatan: string[]}}
 */
export function parseDataTim(baris) {
  const iH = cariBarisHeader(baris, JENIS.dataTim.wajib);
  if (iH < 0) return { tim: [], peringatan: ['Header Data Tim tidak ditemukan.'] };
  const header = baris[iH].map(normTeks);
  const kol = (nama) => header.indexOf(nama);
  const k = {
    id: kol('ID Tim'), judul: kol('Judul Luaran'), ketua: kol('Nama Ketua'), bidang: kol('Bidang Kompetisi'),
    tahapan: kol('Tahapan Kompetisi'), dibuat: kol('Tanggal Dibuat'), diperbarui: kol('Terakhir Diperbarui'),
  };
  const ambil = (r, i) => (i >= 0 ? r[i] : null);
  const tim = [];
  const takDikenal = new Map();
  let tanpaId = 0;
  for (const r of baris.slice(iH + 1)) {
    if (!r || r.every((c) => normTeks(c) === '')) continue;
    const id = normTeks(ambil(r, k.id));
    if (!id) { tanpaId++; continue; }
    const bidangAsli = normTeks(ambil(r, k.bidang));
    const bidang = normBidang(bidangAsli);
    if (!bidang) takDikenal.set(bidangAsli, (takDikenal.get(bidangAsli) || 0) + 1);
    tim.push({
      id, judul: normTeks(ambil(r, k.judul)), ketua: normTeks(ambil(r, k.ketua)), bidang, bidangAsli,
      tahapan: normTeks(ambil(r, k.tahapan)), dibuat: ambil(r, k.dibuat), diperbarui: ambil(r, k.diperbarui),
    });
  }
  const peringatan = [...takDikenal].map(([nama, n]) => `Bidang tidak dikenal: "${nama || '(kosong)'}" (${n} tim) — dimasukkan ke "Tidak dikenal".`);
  if (tanpaId) peringatan.push(`${tanpaId} baris tanpa ID Tim dilewati.`);
  return { tim, peringatan };
}
