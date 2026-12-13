// Data turunan dari state yang dipakai beberapa halaman (dihitung sekali per perubahan state).
import { gabungTim, hitungFunnel, hasilAkhir } from '../core/agregasi.js';
import { peringkatPT } from '../core/peringkat.js';
import { cocokkanCalon, cocokkanKeTim } from '../core/calonAkun.js';

let kunci = null;
let hasil = null;
const cacheNilai = new WeakMap();

/**
 * Daftar TimReview efektif: Perangkingan (sumber nilai utama) digabung dengan Laporan Review (anggota lengkap);
 * tim yang hanya ada di salah satu sumber tetap ikut. null bila keduanya belum dimuat.
 */
export function timReview(s) {
  if (!s.review && !s.perangkingan) return null;
  if (cacheNilai.has(s)) return cacheNilai.get(s);
  const rv = new Map((s.review?.tim || []).map((t) => [t.id, t]));
  const hasil = [];
  for (const p of s.perangkingan?.tim || []) {
    const r = rv.get(p.id);
    hasil.push(r ? { ...r, ...p, anggota: r.anggota.length ? r.anggota : p.anggota, ketua: r.ketua ?? p.ketua, reviewKsn: r.reviewKsn, statusUpload: r.statusUpload ?? p.statusUpload } : p);
    rv.delete(p.id);
  }
  hasil.push(...rv.values());
  cacheNilai.set(s, hasil);
  return hasil;
}

/** Jumlah ID yang nilai rata-ratanya berbeda antara Perangkingan dan Laporan Review. */
export function bedaNilai(s) {
  if (!s.review || !s.perangkingan) return 0;
  const rv = new Map(s.review.tim.map((t) => [t.id, t.nilaiRata ?? 0]));
  return s.perangkingan.tim.filter((p) => rv.has(p.id) && Math.abs((p.nilaiRata ?? 0) - rv.get(p.id)) > 1e-9).length;
}

/** @returns {{tim: Array, cocok: {cocok: Array, takCocok: Array} | null, hasil: {didanai: object|null, insentif: object|null, pimnas: object|null}}} */
export function turunan(s) {
  if (kunci === s) return hasil;
  const bersih = s.dataTim?.bersih ?? null;
  const cocok = s.calonAkun && bersih ? cocokkanCalon(s.calonAkun.calon, bersih) : null;
  const ids = cocok ? new Set(cocok.cocok.map((x) => x.tim.id)) : null;
  // NRP ketua (Laporan Review) -> tim bersih, untuk mencocokkan NIM di PDF pengumuman
  let nrpKetua = null;
  let nrpAnggota = null;
  const nilai = timReview(s);
  const cadangan = s.dataTim?.anggota ?? null;
  if (bersih && (nilai || cadangan)) {
    const perId = new Map(bersih.map((t) => [t.id, t]));
    const adaNilai = new Set((nilai || []).map((r) => r.id));
    // Data Tim ringkas menyumbang ketua untuk tim yang tidak ada di Laporan Review/Perangkingan
    const rv = [...(nilai || []).filter((r) => perId.has(r.id)),
      ...(cadangan ? [...cadangan].filter(([id, a]) => perId.has(id) && !adaNilai.has(id) && a.length).map(([id, a]) => ({ id, ketua: a[0], anggota: a })) : [])];
    nrpKetua = new Map(rv.filter((r) => r.ketua?.nrp).map((r) => [r.ketua.nrp, perId.get(r.id)]));
    nrpAnggota = new Map(rv.flatMap((r) => r.anggota.slice(1).filter((a) => a.nrp).map((a) => [a.nrp, perId.get(r.id)])));
  }
  const hasilPdf = {};
  for (const k of ['didanai', 'insentif', 'pimnas']) {
    const pdf = s[k === 'didanai' ? 'pendanaan' : k];
    hasilPdf[k] = pdf && bersih ? cocokkanKeTim(judulPT(s, k === 'didanai' ? 'pendanaan' : k), bersih, { nrpKetua, nrpAnggota }) : null;
  }
  hasilPdf.simbelmawa = s.simbelmawa?.usulan.length && bersih ? cocokkanKeTim(s.simbelmawa.usulan, bersih, { nrpKetua, nrpAnggota }) : null;
  const tandai = Object.fromEntries(Object.entries(hasilPdf).filter(([k]) => k !== 'simbelmawa').map(([k, h]) => [k, new Set(h ? h.cocok.map((x) => x.tim.id) : [])]));
  const tim = bersih
    ? gabungTim(bersih, nilai, undefined, ids, cadangan).map((t) => ({
      ...t, didanai: tandai.didanai.has(t.id), insentif: tandai.insentif.has(t.id), pimnas: tandai.pimnas.has(t.id),
    }))
    : [];
  kunci = s;
  hasil = { tim, cocok, hasil: hasilPdf };
  return hasil;
}

/**
 * Tahun dataset: isian pengguna; selain itu dari kolom Tahapan Data Tim ("LIGA PKM ITS 2025"); selain itu
 * tahun berjalan (+1 mulai Oktober, karena Liga tahun berikutnya dibuka akhir tahun).
 */
export function tahunDataset(s, sekarang = new Date()) {
  if (s.tahun) return s.tahun;
  const t = Number((String(s.dataTim?.mentah?.find((x) => x.tahapan)?.tahapan ?? '').match(/20\d\d/) || [])[0]);
  if (t) return t;
  return sekarang.getFullYear() + (sekarang.getMonth() >= 9 ? 1 : 0);
}

/** Jumlah akun Simbelmawa: tim di tempelan daftar usulan; bila belum ada, total Rekap Tahapan (kolom Usulan). */
export function akunSimbelmawa(s) {
  const u = s.simbelmawa?.usulan?.length;
  if (u) return u;
  const r = s.simbelmawa?.rekapTahapan || [];
  return r.length ? r.reduce((n, b) => n + (b.usulan ?? 0), 0) : null;
}

/** Daftar judul PT kita dari PDF pengumuman, dihitung dari kode PT yang sedang aktif (tanpa unggah ulang). */
export function judulPT(s, jenis) {
  const pdf = s[jenis];
  if (!pdf) return [];
  if (!pdf.judulSemua) return pdf.judulKita || [];
  return pdf.judulSemua.filter((j) => j.kodePT === s.kodePT).map(({ kodePT, pt, ...j }) => j);
}

/**
 * Lima tahap "Perjalanan PKM" untuk pita di Ringkasan.
 * @returns {{nama: string, angka: number|null, ket: string, puncak?: boolean}[]}
 */
export function tahapPerjalanan(s) {
  const f = Object.fromEntries(hitungFunnel({ mentah: s.dataTim?.mentah ?? null, bersih: s.dataTim?.bersih ?? null, review: timReview(s),
    calon: s.calonAkun?.calon ?? null, akun: akunSimbelmawa(s) }).map((x) => [x.kunci, x.nilai]));
  const h = Object.fromEntries(hasilAkhir(s).map((x) => [x.kunci, x.nilai]));
  const BELUM = 'belum diunggah';
  const pct = (a, b) => `${Math.round((a / b) * 100)}%`;
  const dana = h.didanai === null && h.insentif === null ? null : (h.didanai ?? 0) + (h.insentif ?? 0);
  const pr = s.pendanaan ? peringkatPT(s.pendanaan.rekap, s.kodePT).total : null;
  return [
    { nama: 'Pendaftar Liga', angka: f.bersih ?? null, ket: f.bersih == null ? BELUM : 'setelah pembersihan' },
    { nama: 'Nilai ≥ 300', angka: f.minimal300 ?? null, ket: f.minimal300 == null ? BELUM : f.bernilai ? `${pct(f.minimal300, f.bernilai)} dari yang dinilai` : 'belum ada yang dinilai' },
    { nama: 'Akun Simbelmawa', angka: f.akun ?? null, ket: f.akun == null ? BELUM : f.bersih ? `${pct(f.akun, f.bersih)} dari pendaftar` : 'dari Simbelmawa' },
    { nama: 'Didanai + insentif', angka: dana, ket: dana === null ? BELUM : [h.didanai === null ? 'pendanaan belum diunggah' : `${h.didanai} pendanaan`,
      h.insentif === null ? 'insentif belum diunggah' : `${h.insentif} insentif`].join(', ') },
    { nama: 'PIMNAS', angka: h.pimnas ?? null, ket: h.pimnas == null ? BELUM : pr?.peringkat ? `peringkat ${pr.peringkat} nasional (pendanaan)` : 'peserta PIMNAS', puncak: (h.pimnas ?? 0) > 0 },
  ];
}
