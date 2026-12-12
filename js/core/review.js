// Parser ekspor "Laporan Review" SIM Puspresnas (format bertingkat).
// Baris header grup, lalu baris subjudul; satu blok per tim (baris berjudul),
// diikuti baris lanjutan untuk anggota lain dan reviewer berikutnya.
import { normTeks, parseAngka } from './teks.js';
import { normBidang } from './bidang.js';
import { JENIS, cariBarisHeader } from './deteksi.js';

const GRUP = ['Bidang', 'Tim/Judul', 'Status Upload', 'Mahasiswa', 'Dosen', 'Review Mahasiswa', 'Review Dosen', 'Nilai Rata-rata', 'ID Tim'];

/** Peta {grup: {subjudul: indeksKolom}}; grup satu kolom memakai subjudul '' . */
function petaKolom(hGrup, hSub) {
  const awal = GRUP.map((g) => [g, hGrup.indexOf(g)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]);
  const peta = {};
  awal.forEach(([g, i], n) => {
    const akhir = n + 1 < awal.length ? awal[n + 1][1] : i + 1;
    peta[g] = { '': i };
    for (let c = i; c < akhir; c++) {
      const sub = normTeks(hSub[c]);
      if (sub && !(sub in peta[g])) peta[g][sub] = c;
    }
  });
  return peta;
}

const isi = (v) => normTeks(v) !== '';

/**
 * @param {any[][]} baris
 * @returns {{tim: TimReview[], peringatan: string[]}}
 */
export function parseReview(baris) {
  const iH = cariBarisHeader(baris, JENIS.review.wajib);
  if (iH < 0) return { tim: [], peringatan: ['Header Laporan Review tidak ditemukan.'] };
  const peta = petaKolom(baris[iH].map(normTeks), baris[iH + 1] || []);
  const sel = (r, g, sub = '') => {
    const c = peta[g]?.[sub];
    return c === undefined ? null : r[c];
  };
  const orang = (r, g, kunciId) => {
    const id = kunciId.toLowerCase();
    const o = { [id]: normTeks(sel(r, g, kunciId)), nama: normTeks(sel(r, g, 'Nama')), departemen: normTeks(sel(r, g, 'Departemen')) };
    return o[id] || o.nama ? o : null;
  };
  const penilaian = (r, g) => {
    const o = { nama: normTeks(sel(r, g, 'Nama')), nilai: parseAngka(sel(r, g, 'Nilai')), catatan: normTeks(sel(r, g, 'Catatan')) };
    return o.nama || o.nilai !== null ? o : null;
  };

  const tim = [];
  const sudah = new Set();
  let ganda = 0;
  let cur = null;
  for (const r of baris.slice(iH + 2)) {
    if (!r || r.every((c) => !isi(c))) continue;
    if (isi(sel(r, 'Tim/Judul'))) {
      const id = normTeks(sel(r, 'ID Tim'));
      if (sudah.has(id)) { ganda++; cur = null; continue; }
      sudah.add(id);
      const bidangAsli = normTeks(sel(r, 'Bidang'));
      cur = {
        id, judul: normTeks(sel(r, 'Tim/Judul')), bidang: normBidang(bidangAsli), bidangAsli,
        statusUpload: normTeks(sel(r, 'Status Upload')).toUpperCase(),
        anggota: [], ketua: null, pembimbing: orang(r, 'Dosen', 'NIDN'),
        reviewDosen: [], reviewKsn: [], nilaiRata: parseAngka(sel(r, 'Nilai Rata-rata')),
      };
      tim.push(cur);
    }
    if (!cur) continue;
    const m = orang(r, 'Mahasiswa', 'NRP');
    if (m) cur.anggota.push(m);
    const d = penilaian(r, 'Review Dosen');
    if (d) cur.reviewDosen.push(d);
    const k = penilaian(r, 'Review Mahasiswa');
    if (k) cur.reviewKsn.push(k);
    cur.ketua = cur.anggota[0] || null;
  }
  const peringatan = [];
  if (ganda) peringatan.push(`${ganda} blok dengan ID Tim ganda di Laporan Review; yang dipakai blok pertama.`);
  return { tim, peringatan };
}

/** docs/aturan-2025.md (c): nilai rata-rata berupa angka > 0. */
export function bernilai(t) {
  return typeof t?.nilaiRata === 'number' && t.nilaiRata > 0;
}

/** Bernilai dan nilai rata-rata >= 300 (Panduan §4.2). */
export function lulus300(t) {
  return bernilai(t) && t.nilaiRata >= 300;
}

/**
 * @typedef {{id: string, judul: string, bidang: string|null, bidangAsli: string, statusUpload: string,
 *   anggota: {nrp: string, nama: string, departemen: string}[], ketua: object|null, pembimbing: object|null,
 *   reviewDosen: {nama: string, nilai: number|null, catatan: string}[], reviewKsn: object[], nilaiRata: number|null}} TimReview
 */

/**
 * Progres review per dosen (docs/aturan-2025.md (e)). Masukan: TimGabung (tim bersih + review).
 * @returns {{dosen: {nama: string, tugas: number, sudah: number, belum: number, belumUnggah: number, persen: number}[], tanpaReviewer: number}}
 */
export function progresDosen(tim) {
  const m = new Map();
  let tanpaReviewer = 0;
  for (const t of tim) {
    const rv = t.review;
    if (!rv || rv.reviewDosen.length === 0) { tanpaReviewer++; continue; }
    for (const r of rv.reviewDosen) {
      const nama = normTeks(r.nama);
      if (!m.has(nama)) m.set(nama, { nama, tugas: 0, sudah: 0, belum: 0, belumUnggah: 0, persen: 0 });
      const d = m.get(nama);
      d.tugas++;
      if (typeof r.nilai === 'number' && r.nilai > 0) d.sudah++;
      else {
        d.belum++;
        if (rv.statusUpload !== 'SUDAH') d.belumUnggah++;
      }
    }
  }
  const dosen = [...m.values()];
  for (const d of dosen) d.persen = Math.round((d.sudah / d.tugas) * 1000) / 10;
  dosen.sort((a, b) => a.persen - b.persen || b.tugas - a.tugas || a.nama.localeCompare(b.nama, 'id'));
  return { dosen, tanpaReviewer };
}

/**
 * Tim dengan selisih nilai antar-reviewer dosen > batas (hanya nilai > 0, minimal 2 nilai).
 * @returns {{id: string, judul: string, bidang: string|null, nilai: number[], selisih: number, nilaiRata: number|null}[]}
 */
export function selisihNilai(tim, batas = 100) {
  const hasil = [];
  for (const t of tim) {
    const nilai = (t.review?.reviewDosen || []).map((r) => r.nilai).filter((n) => typeof n === 'number' && n > 0);
    if (nilai.length < 2) continue;
    const selisih = Math.max(...nilai) - Math.min(...nilai);
    if (selisih > batas) hasil.push({ id: t.id, judul: t.judul, bidang: t.bidang, nilai, selisih, nilaiRata: t.review.nilaiRata });
  }
  return hasil.sort((a, b) => b.selisih - a.selisih || a.judul.localeCompare(b.judul, 'id'));
}

/**
 * Tim bersih yang belum bernilai, dengan jumlah reviewer dan yang sudah menilai (urutan masukan).
 * @returns {{id: string, judul: string, bidang: string|null, statusUpload: string, reviewer: number, sudahMenilai: number}[]}
 */
export function belumDinilai(tim) {
  return tim.filter((t) => !bernilai(t.review)).map((t) => {
    const rd = t.review?.reviewDosen || [];
    return {
      id: t.id, judul: t.judul, bidang: t.bidang, statusUpload: t.review?.statusUpload ?? '',
      reviewer: rd.length, sudahMenilai: rd.filter((r) => typeof r.nilai === 'number' && r.nilai > 0).length,
    };
  });
}
