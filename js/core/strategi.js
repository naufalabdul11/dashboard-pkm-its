// Strategi: melihat tim didanai/insentif/PIMNAS perguruan tinggi lain (data publik pengumuman Kemdiktisaintek).
// NIM mahasiswa tidak ikut ditampilkan.
import { normTeks } from './teks.js';

const JENIS = ['pendanaan', 'insentif', 'pimnas'];

/** Semua PT yang muncul di rekap pengumuman yang dimuat: {kodePT, nama}[] urut nama. */
export function daftarPTPengumuman(s) {
  const m = new Map();
  for (const j of JENIS) for (const r of s[j]?.rekap || []) if (!m.has(r.kodePT) || !m.get(r.kodePT)) m.set(r.kodePT, normTeks(r.nama));
  return [...m.entries()].map(([kodePT, nama]) => ({ kodePT, nama })).sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

/** Judul tim per PT/jenis/bidang dari daftar judul pengumuman (tanpa NIM). */
export function judulPerPT(s, { kodePT, jenis, bidang } = {}) {
  return JENIS.filter((j) => !jenis || j === jenis).flatMap((j) => (s[j]?.judulSemua || [])
    .filter((x) => (!kodePT || x.kodePT === kodePT) && (!bidang || x.bidang === bidang))
    .map((x) => ({ kodePT: x.kodePT, pt: x.pt, jenis: j, bidang: x.bidang, judul: x.judul, ketua: x.ketua })));
}

/** Jumlah judul per bidang untuk dua PT, dari rekap per PT (lengkap walau daftar judul terpotong). */
export function bandingPT(s, kodeA, kodeB) {
  const per = (kode, j) => s[j]?.rekap?.find((r) => r.kodePT === kode)?.perBidang || {};
  const bidang = [...new Set(JENIS.flatMap((j) => [...Object.keys(per(kodeA, j)), ...Object.keys(per(kodeB, j))]))].sort();
  const isi = (kode) => (b) => Object.fromEntries(JENIS.map((j) => [j, per(kode, j)[b] || 0]));
  return bidang.map((b) => ({ bidang: b, a: isi(kodeA)(b), b: isi(kodeB)(b) })).filter((x) => JENIS.some((j) => x.a[j] || x.b[j]));
}
