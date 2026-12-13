// Funnel tahap 1–4 dan rincian per bidang / departemen / fakultas.
import { bernilai, lulus300 } from './review.js';
import { cariDepartemen, departemenDariNrp } from './rujukan.js';
import { BIDANG } from './bidang.js';
import { RUJUKAN } from '../data/rujukan.js';

export const TIDAK_DIKENAL = 'Tidak dikenal';
const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));

/**
 * Gabungkan tim bersih dengan data review (kunci: ID Tim). Departemen ketua dari 4 digit awal NRP (tabel kode prodi);
 * teks departemen SIM Puspresnas hanya cadangan — SIM pernah salah mencatat prodi baru (docs/aturan-2025.md (c2)).
 */
export function gabungTim(bersih, review, rujukan = RUJUKAN, calonCocokIds = null, anggotaCadangan = null) {
  const perId = new Map((review || []).map((t) => [t.id, t]));
  return (bersih || []).map((t) => {
    const rv = perId.get(t.id) || null;
    // anggota: dari Laporan Review/Perangkingan; cadangan dari Data Tim ringkas (hanya ketua)
    const anggota = rv?.anggota?.length ? rv.anggota : (anggotaCadangan?.get(t.id) || []);
    const ketua = rv?.ketua || anggota[0] || null;
    const d = ketua ? departemenDariNrp(ketua.nrp, undefined, rujukan) || cariDepartemen(ketua.departemen, rujukan) : null;
    return {
      ...t,
      review: rv,
      anggota,
      departemen: d?.departemen ?? TIDAK_DIKENAL,
      fakultas: d?.fakultas ?? TIDAK_DIKENAL,
      hmd: d?.hmd ?? TIDAK_DIKENAL,
      calonAkun: calonCocokIds ? calonCocokIds.has(t.id) : false,
    };
  });
}

/** Nama departemen ketua (apa adanya) yang tidak dikenali lewat NRP maupun tabel rujukan, beserta jumlah tim bersih. */
export function departemenTakDikenal(bersih, review, rujukan = RUJUKAN) {
  const perId = new Map((review || []).map((t) => [t.id, t]));
  const m = new Map();
  for (const t of bersih || []) {
    const k = perId.get(t.id)?.ketua;
    const nama = k?.departemen;
    if (nama && !departemenDariNrp(k.nrp, undefined, rujukan) && !cariDepartemen(nama, rujukan)) m.set(nama, (m.get(nama) || 0) + 1);
  }
  return [...m].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, 'id'));
}

/** @returns {{kunci: string, label: string, nilai: number|null}[]} */
export function hitungFunnel({ mentah, bersih, review, calon, akun }) {
  let nBernilai = null;
  let n300 = null;
  if (bersih && review) {
    const idBersih = new Set(bersih.map((t) => t.id));
    const rv = review.filter((t) => idBersih.has(t.id));
    nBernilai = rv.filter(bernilai).length;
    n300 = rv.filter(lulus300).length;
  }
  return [
    { kunci: 'pendaftar', label: 'Pendaftar', nilai: mentah ? mentah.length : null },
    { kunci: 'bersih', label: 'Setelah pembersihan', nilai: bersih ? bersih.length : null },
    { kunci: 'bernilai', label: 'Bernilai', nilai: nBernilai },
    { kunci: 'minimal300', label: 'Nilai ≥ 300', nilai: n300 },
    { kunci: 'calonAkun', label: 'Calon akun Simbelmawa', nilai: calon ? calon.length : null },
    { kunci: 'akun', label: 'Akun Simbelmawa', nilai: akun ?? null }, // jumlah tim di tempelan daftar usulan Simbelmawa
  ];
}

const namaKelompok = (t, kunci) => {
  if (kunci === 'bidang') return t.bidang ? NAMA_BIDANG[t.bidang] : TIDAK_DIKENAL;
  return t[kunci] || TIDAK_DIKENAL;
};

/**
 * @param {ReturnType<typeof gabungTim>} tim
 * @param {'bidang'|'departemen'|'fakultas'} kunci
 * @returns {{nama: string, pendaftar: number, bernilai: number, minimal300: number, persen300: number, calonAkun: number}[]}
 */
export function rincian(tim, kunci) {
  const m = new Map();
  for (const t of tim) {
    const nama = namaKelompok(t, kunci);
    if (!m.has(nama)) m.set(nama, { nama, pendaftar: 0, bernilai: 0, minimal300: 0, persen300: 0, calonAkun: 0, didanai: 0, insentif: 0, pimnas: 0 });
    const r = m.get(nama);
    r.pendaftar++;
    if (bernilai(t.review)) r.bernilai++;
    if (lulus300(t.review)) r.minimal300++;
    if (t.calonAkun) r.calonAkun++;
    if (t.didanai) r.didanai++;
    if (t.insentif) r.insentif++;
    if (t.pimnas) r.pimnas++;
  }
  const hasil = [...m.values()];
  for (const r of hasil) r.persen300 = r.bernilai ? Math.round((r.minimal300 / r.bernilai) * 1000) / 10 : 0;
  return hasil.sort((a, b) =>
    (a.nama === TIDAK_DIKENAL) - (b.nama === TIDAK_DIKENAL) || b.pendaftar - a.pendaftar || a.nama.localeCompare(b.nama, 'id'));
}

/**
 * Hasil akhir PT kita dari PDF pengumuman (dari rekap, sehingga ikut berubah bila kode PT diganti).
 * @returns {{kunci: 'didanai'|'insentif'|'pimnas', label: string, nilai: number|null, dana: number|null}[]}
 */
export function hasilAkhir(s) {
  const dari = (pdf) => (pdf ? pdf.rekap.find((r) => r.kodePT === s.kodePT) || { total: 0, dana: null } : null);
  return [
    ['didanai', 'Didanai (skema pendanaan)', s.pendanaan],
    ['insentif', 'Insentif (AI/GFT)', s.insentif],
    ['pimnas', 'Peserta PIMNAS', s.pimnas],
  ].map(([kunci, label, pdf]) => {
    const r = dari(pdf);
    return { kunci, label, nilai: r ? r.total : null, dana: r && kunci !== 'pimnas' ? (r.dana ?? null) : null };
  });
}

/**
 * Rincian Didanai/Insentif/PIMNAS per departemen atau fakultas KETUA SAAT PENGUMUMAN (docs/aturan-2025.md (g)):
 * departemen dari 4 digit awal NIM ketua di PDF; bila tidak bisa, dari ketua tim Liga yang cocok; selain itu "Tidak dikenal".
 * @param {{didanai: object|null, insentif: object|null, pimnas: object|null}} hasil keluaran cocokkanKeTim per jenis
 * @param {Map<string, {departemen: string, fakultas: string}>} perId TimGabung per ID
 * @param {'departemen'|'fakultas'} kunci
 */
export function rincianHasil(hasil, perId, kunci) {
  const m = new Map();
  const tambah = (nama, jenis) => {
    if (!m.has(nama)) m.set(nama, { nama, didanai: 0, insentif: 0, pimnas: 0 });
    m.get(nama)[jenis]++;
  };
  for (const jenis of ['didanai', 'insentif', 'pimnas']) {
    const h = hasil[jenis];
    if (!h) continue;
    const semua = [...h.cocok.map((x) => ({ item: x.item, tim: perId.get(x.tim.id) })), ...h.takCocok.map((item) => ({ item, tim: null }))];
    for (const { item, tim } of semua) {
      const d = departemenDariNrp(item.nim);
      tambah((d ? d[kunci] : tim?.[kunci]) || TIDAK_DIKENAL, jenis);
    }
  }
  const total = (r) => r.didanai + r.insentif + r.pimnas;
  return [...m.values()].sort((a, b) =>
    (a.nama === TIDAK_DIKENAL) - (b.nama === TIDAK_DIKENAL) || total(b) - total(a) || a.nama.localeCompare(b.nama, 'id'));
}
