// Ekspor "Unduh Perangkingan" SIM Puspresnas (sheet "Data Review PKM"): datar, satu baris per tim.
// Hasilnya berbentuk TimReview (lihat review.js) supaya halaman lain tidak perlu tahu sumbernya.
import { JENIS, cariBarisHeader } from './deteksi.js';
import { normTeks, parseAngka } from './teks.js';
import { normBidang } from './bidang.js';

/** @returns {{tim: import('./review.js').TimReview[], peringatan: string[]}} */
export function parsePerangkingan(baris) {
  const iH = cariBarisHeader(baris, JENIS.perangkingan.wajib);
  if (iH < 0) return { tim: [], peringatan: ['Header Perangkingan tidak ditemukan.'] };
  const h = baris[iH].map(normTeks);
  const k = (label) => h.indexOf(label);
  const sel = (r, label) => (k(label) >= 0 ? r[k(label)] : null);
  const teks = (r, label) => normTeks(sel(r, label));
  const tim = [];
  const sudah = new Set();
  const peringatan = [];
  for (const r of baris.slice(iH + 1)) {
    const id = teks(r || [], 'ID Tim');
    if (!id) continue;
    if (sudah.has(id)) { peringatan.push(`ID Tim ${id} muncul lebih dari sekali di Perangkingan; baris pertama yang dipakai.`); continue; }
    sudah.add(id);
    const ketua = { nrp: teks(r, 'NRP Ketua Tim'), nama: teks(r, 'Nama Ketua Tim'), departemen: teks(r, 'Departemen Ketua Tim') };
    const reviewDosen = [1, 2, 3].filter((i) => k(`Reviewer Dosen ${i}`) >= 0)
      .map((i) => ({ nama: teks(r, `Reviewer Dosen ${i}`), nilai: parseAngka(sel(r, `Nilai Dosen ${i}`)), catatan: teks(r, `Catatan Dosen ${i}`) }))
      .filter((x) => x.nama || x.nilai !== null);
    const nilaiRata = parseAngka(sel(r, 'Nilai Rata-rata'));
    tim.push({
      id, judul: teks(r, 'Judul'), bidang: normBidang(teks(r, 'Bidang')), bidangAsli: teks(r, 'Bidang'),
      statusUpload: 'SUDAH', // ekspor ini diambil dari tahap pelatihan "Upload Proposal"
      anggota: ketua.nrp || ketua.nama ? [ketua] : [], ketua: ketua.nrp || ketua.nama ? ketua : null,
      pembimbing: teks(r, 'Pembimbing Utama') ? { nidn: teks(r, 'NIDN Pembimbing'), nama: teks(r, 'Pembimbing Utama'), departemen: teks(r, 'Departemen Pembimbing') } : null,
      reviewDosen, reviewKsn: [], nilaiRata,
    });
  }
  return { tim, peringatan };
}
