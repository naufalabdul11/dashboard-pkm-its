// Statistik publik untuk mahasiswa: hanya angka agregat per tahun (tanpa nama, NRP, judul, maupun departemen).
// Diterbitkan pengurus sebagai modul data/statistik.js dan dibaca halaman publik.html.
import { rekapTahunan, rekapPer, rekapMedali } from './basisData.js';
import { BIDANG } from './bidang.js';
import { FAKULTAS } from './rujukan.js';

export const VERSI_STATISTIK = 1;
const TAHAP_KUNCI = ['pendaftar', 'minimal300', 'akun', 'didanai', 'insentif', 'pimnas'];
const TAHAP_DB = { pendaftar: 'liga', minimal300: 'minimal300', akun: 'akun', didanai: 'didanai', insentif: 'insentif', pimnas: 'pimnas' };
const RINCI = ['pendaftar', 'didanai', 'pimnas'];
const JENIS = ['pendanaan', 'insentif', 'pimnas'];

/** Kunci dan label string yang boleh muncul di berkas statistik (selain nama PT kita). */
const IZIN = new Set([
  'versi', 'contoh', 'dibuat', 'pt', 'tahun', 'tahap', 'perBidang', 'perFakultas', 'medali', 'peringkat', 'dari',
  'emas', 'perak', 'perunggu', ...TAHAP_KUNCI, ...JENIS,
  ...BIDANG.map((b) => b.kode), ...Object.keys(FAKULTAS),
]);

const perKategori = (db, kunci, tahap) => {
  const r = rekapPer(db, kunci, TAHAP_DB[tahap]);
  return Object.fromEntries(r.tahun.map((th, j) => {
    if (r.nilai.length && r.nilai.every((row) => row[j] === null)) return [th, null];
    const isi = Object.fromEntries(r.kategori.map((k, i) => [k, r.nilai[i][j]]).filter(([k, v]) => v && IZIN.has(k)));
    return [th, r.kategori.length || r.nilai.length ? isi : null];
  }));
};

/**
 * @param {Map<number, object>} db database antar-tahun
 * @returns {{versi, contoh, dibuat, pt, tahun: object[]}}
 */
export function bangunStatistik(db, { ptKita, kodePT, contoh = false, dibuat = new Date().toISOString().slice(0, 10) }) {
  const rekap = rekapTahunan(db);
  const medali = new Map(rekapMedali(db, ptKita).map((m) => [m.tahun, m]));
  const rinci = (kunci) => Object.fromEntries(RINCI.map((t) => [t, perKategori(db, kunci, t)]));
  const bidang = rinci('bidang');
  const fakultas = rinci('fakultas');
  const tahun = rekap.map((r) => {
    const tahap = Object.fromEntries(TAHAP_KUNCI.map((k) => [k, r[k] ?? null]));
    const m = medali.get(r.tahun);
    const pt = db.get(r.tahun).pt || [];
    const peringkat = Object.fromEntries(JENIS.map((j) => {
      const baris = pt.filter((x) => x.jenis === j);
      const kita = baris.find((x) => x.kodePT === kodePT);
      return [j, kita ? { peringkat: 1 + baris.filter((x) => (x.total ?? 0) > (kita.total ?? 0)).length, dari: baris.filter((x) => (x.total ?? 0) > 0).length } : null];
    }));
    return {
      tahun: r.tahun, tahap,
      perBidang: Object.fromEntries(RINCI.map((t) => [t, tahap[t] === null ? null : bidang[t][r.tahun] ?? {}])),
      perFakultas: Object.fromEntries(RINCI.map((t) => [t, tahap[t] === null ? null : fakultas[t][r.tahun] ?? {}])),
      medali: m && m.emas !== null ? { emas: m.emas, perak: m.perak, perunggu: m.perunggu } : null,
      peringkat,
    };
  });
  return { versi: VERSI_STATISTIK, contoh: !!contoh, dibuat, pt: ptKita, tahun };
}

/** Periksa berkas statistik: hanya kunci/label yang diizinkan dan bilangan bulat kecil. */
export function periksaStatistik(obj) {
  const masalah = [];
  const pt = typeof obj?.pt === 'string' ? obj.pt : null;
  const jalan = (v, jalur) => {
    if (v === null || typeof v === 'boolean') return;
    if (typeof v === 'number') {
      if (!Number.isInteger(v) || v < 0 || v >= 1e7) masalah.push(`${jalur}: angka ${v} tidak wajar`);
      return;
    }
    if (typeof v === 'string') {
      if (jalur === 'dibuat' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      if (jalur === 'pt' || v === pt || IZIN.has(v)) return;
      masalah.push(`${jalur}: teks tidak diizinkan`);
      return;
    }
    if (Array.isArray(v)) { v.forEach((x, i) => jalan(x, `${jalur}[${i}]`)); return; }
    if (typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (!IZIN.has(k)) { masalah.push(`${jalur ? `${jalur}.` : ''}${k}: kunci tidak diizinkan`); continue; }
        jalan(x, jalur ? `${jalur}.${k}` : k);
      }
      return;
    }
    masalah.push(`${jalur}: jenis data tidak dikenal`);
  };
  if (!obj || typeof obj !== 'object') return { ok: false, masalah: ['bukan objek statistik'] };
  jalan(obj, '');
  if (obj.versi !== VERSI_STATISTIK) masalah.push('versi: tidak dikenal');
  return { ok: masalah.length === 0, masalah };
}

/** Teks modul data/statistik.js. */
export function keModul(stat) {
  return `// Statistik PKM ${stat.pt} untuk halaman publik (diterbitkan ${stat.dibuat} dari Dashboard PKM ITS).\n`
    + `// Hanya angka agregat. Dibuat otomatis: jangan diedit manual.\nexport const STATISTIK = ${JSON.stringify(stat)};\n`;
}
