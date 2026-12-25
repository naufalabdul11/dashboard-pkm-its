// Lembar Excel untuk dua halaman publik. Isinya hanya angka agregat yang juga tampil di halaman.
import { BIDANG } from './bidang.js';
import { namaFakultas } from './rujukan.js';
import { teratas, klasemenMedali } from './nasional.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const kol = (...k) => k.map(([kunci, label]) => ({ kunci, label }));
const JENIS = [['pendanaan', 'Pendanaan'], ['insentif', 'Insentif'], ['pimnas', 'Peserta PIMNAS']];

/** Satu tahun data nasional: satu lembar per pengumuman (semua PT) dan klasemen medali. */
export function lembarNasional(N, tahun) {
  const lembar = [];
  for (const [j, nama] of JENIS) {
    const isi = N.tahun[tahun]?.[j];
    if (!isi) continue;
    const bidang = BIDANG.map((b) => b.kode).filter((k) => Object.values(isi).some((v) => v.bidang?.[k]));
    const adaDana = Object.values(isi).some((v) => v.dana);
    lembar.push({ nama,
      kolom: [...kol(['peringkat', 'Peringkat'], ['kode', 'Kode PT'], ['nama', 'Perguruan tinggi'], ['total', 'Jumlah judul']), ...bidang.map((k) => ({ kunci: k, label: NAMA_BIDANG[k] })), ...(adaDana ? kol(['dana', 'Dana (Rp)']) : [])],
      baris: teratas(N, tahun, j, Infinity).map((r) => ({ peringkat: r.peringkat, kode: /^\d/.test(r.kode) ? r.kode : '', nama: r.nama, total: r.total,
        ...Object.fromEntries(bidang.map((k) => [k, isi[r.kode].bidang?.[k] ?? 0])), dana: isi[r.kode].dana ?? null })) });
  }
  const m = klasemenMedali(N, tahun);
  if (m) lembar.push({ nama: 'Medali PIMNAS', baris: m.baris,
    kolom: kol(['peringkat', 'Peringkat'], ['nama', 'Perguruan tinggi'], ...['Presentasi', 'Poster'].flatMap((p) => ['emas', 'perak', 'perunggu'].map((x) => [x + p, `${x[0].toUpperCase()}${x.slice(1)} ${p.toLowerCase()}`])), ['nilai', 'Nilai juara umum']) });
  return lembar;
}

/** Statistik satu PT, semua tahun: jumlah per tahap, per bidang, dan per fakultas. */
export function lembarStatistik(stat) {
  const HASIL = [['didanai', 'Didanai'], ['insentif', 'Insentif'], ['pimnas', 'PIMNAS']];
  const rinci = (kunci, kolom, label) => ({
    kolom: kol(['tahun', 'Tahun'], ['nama', kolom], ...HASIL),
    baris: stat.tahun.flatMap((t) => [...new Set(HASIL.flatMap(([h]) => Object.keys(t[kunci]?.[h] || {})))].map((k) => ({
      tahun: t.tahun, nama: label(k), ...Object.fromEntries(HASIL.map(([h]) => [h, t[kunci][h] ? t[kunci][h][k] ?? 0 : null])) }))),
  });
  return [
    { nama: 'Per tahun',
      kolom: kol(['tahun', 'Tahun'], ['pendaftar', 'Pendaftar Liga PKM'], ['minimal300', 'Nilai ≥ 300'], ['akun', 'Akun Simbelmawa'], ...HASIL, ['emas', 'Emas PIMNAS'], ['perak', 'Perak PIMNAS'], ['perunggu', 'Perunggu PIMNAS'], ['peringkat', 'Peringkat pendanaan nasional']),
      baris: stat.tahun.map((t) => ({ tahun: t.tahun, ...t.tahap, ...(t.medali || {}), peringkat: t.peringkat?.pendanaan?.peringkat ?? null })) },
    { nama: 'Per bidang', ...rinci('perBidang', 'Bidang', (k) => NAMA_BIDANG[k] || k) },
    { nama: 'Per fakultas', ...rinci('perFakultas', 'Fakultas', namaFakultas) },
  ];
}
