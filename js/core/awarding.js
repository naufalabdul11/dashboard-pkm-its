// Awarding PIMNAS: rekap peraih medali per kelas dan peringkat perguruan tinggi secara langsung.
// Peringkat mengikuti aturan juara umum tahun isian (aturanPimnas.js); 2025: 0,8 × (3E+2P+1B) presentasi + 0,2 × (3E+2P+1B) poster.
// Favorit dicatat tetapi TIDAK masuk skor (keputusan pemilik, 13 Des 2026).
import { normTeks } from './teks.js';
import { normBidang } from './bidang.js';
import { nilaiPimnas, peringkatkan } from './aturanPimnas.js';

/** Jumlah kelas per bidang di PIMNAS 38 (presentasi dan poster sama). */
export const KELAS_AWAL = { RE: 5, RSH: 3, K: 3, PM: 3, KC: 2, PI: 1, KI: 1, VGK: 1, GFT: 1 };
export const PENILAIAN = ['presentasi', 'poster'];
export const PERINGKAT = ['emas', 'perak', 'perunggu', 'favorit'];
const BOBOT = { emas: 3, perak: 2, perunggu: 1 };
const LABEL_PENILAIAN = { presentasi: 'Presentasi', poster: 'Poster' };

export const SINGKATAN = {
  UGM: 'Universitas Gadjah Mada', ITB: 'Institut Teknologi Bandung', IPB: 'Institut Pertanian Bogor', UI: 'Universitas Indonesia',
  ITS: 'Institut Teknologi Sepuluh Nopember', UNAIR: 'Universitas Airlangga', UB: 'Universitas Brawijaya', UNDIP: 'Universitas Diponegoro',
  UNHAS: 'Universitas Hasanuddin', UNY: 'Universitas Negeri Yogyakarta', UNS: 'Universitas Sebelas Maret', UPI: 'Universitas Pendidikan Indonesia',
  UNPAD: 'Universitas Padjadjaran', UNNES: 'Universitas Negeri Semarang', UM: 'Universitas Negeri Malang', UNESA: 'Universitas Negeri Surabaya',
  UNDIKSHA: 'Universitas Pendidikan Ganesha', UNAND: 'Universitas Andalas', UNILA: 'Universitas Lampung', UNEJ: 'Universitas Jember',
  UNSRI: 'Universitas Sriwijaya', UNRI: 'Universitas Riau', UNSOED: 'Universitas Jenderal Soedirman', USK: 'Universitas Syiah Kuala',
  USU: 'Universitas Sumatera Utara', UNUD: 'Universitas Udayana', UNM: 'Universitas Negeri Makassar', UNIMED: 'Universitas Negeri Medan', UNP: 'Universitas Negeri Padang',
  UMS: 'Universitas Muhammadiyah Surakarta', UMM: 'Universitas Muhammadiyah Malang', POLINEMA: 'Politeknik Negeri Malang', UHO: 'Universitas Halu Oleo',
  PENS: 'Politeknik Elektronika Negeri Surabaya', ITERA: 'Institut Teknologi Sumatera',
};

export const kunciEntri = (penilaian, bidang, kelas) => `${penilaian}|${bidang}|${kelas}`;

/** @returns {{kelas: Object<string, number>, entri: Object<string, object>}} */
export function isianKosong(kelas = KELAS_AWAL, tahun = null) {
  return { tahun, kelas: { ...kelas }, entri: {} };
}

/** Isian baru dengan satu entri kelas diganti (isian lama tidak diubah). */
export function setelEntri(isian, penilaian, bidang, kelas, nilai) {
  const e = { emas: '', perak: '', perunggu: '', favorit: '', timKita: {}, ...nilai };
  return { ...isian, entri: { ...isian.entri, [kunciEntri(penilaian, bidang, kelas)]: e } };
}

/** Isian baru dengan jumlah kelas satu bidang diganti; entri kelas yang ada tetap. */
export function setelJumlahKelas(isian, bidang, n) {
  return { ...isian, kelas: { ...isian.kelas, [bidang]: Math.max(0, Math.min(20, Math.round(Number(n) || 0))) } };
}

/** Nama PT diseragamkan ke daftar peserta bila cocok. @returns {{nama: string, dikenal: boolean} | null} */
export function normPT(nama, daftarPT = []) {
  const t = normTeks(nama);
  if (!t) return null;
  const calon = SINGKATAN[t.toUpperCase()] || t;
  const kecil = calon.toLowerCase();
  const cocok = daftarPT.find((p) => normTeks(p).toLowerCase() === kecil);
  return cocok ? { nama: normTeks(cocok), dikenal: true } : { nama: calon, dikenal: false };
}

const kolom = (peringkat, penilaian) => `${peringkat}${penilaian === 'presentasi' ? 'Presentasi' : 'Poster'}`;

/** Peringkat PT dari isian awarding menurut aturan juara umum tahun isian (aturanPimnas.js). */
export function skorAwarding(isian, daftarPT = []) {
  const m = new Map(); // kunci huruf kecil: "universitas x" dan "Universitas X" satu PT; ejaan pertama ditampilkan
  for (const [k, e] of Object.entries(isian.entri || {})) {
    const [penilaian] = k.split('|');
    for (const p of PERINGKAT) {
      const n = normPT(e[p], daftarPT);
      if (!n) continue;
      const kunci = n.nama.toLowerCase();
      if (!m.has(kunci)) {
        m.set(kunci, { pt: n.nama, emasPresentasi: 0, perakPresentasi: 0, perungguPresentasi: 0, emasPoster: 0, perakPoster: 0, perungguPoster: 0, favorit: 0, skor: 0, peringkat: 0, dikenal: n.dikenal });
      }
      const r = m.get(kunci);
      if (p === 'favorit') r.favorit++;
      else r[kolom(p, penilaian)]++;
    }
  }
  return peringkatkan([...m.values()].map((r) => { const { nilai, urut } = nilaiPimnas(r, isian.tahun); return { ...r, skor: nilai, urut }; }), (r) => r.pt);
}

/** Medali PT kita: hitungan per penilaian, skor, dan daftar entri (dengan ID tim kita bila diisi). */
export function medaliKita(isian, ptKita, daftarPT = []) {
  const kita = normPT(ptKita, daftarPT)?.nama?.toLowerCase();
  const kosong = () => ({ emas: 0, perak: 0, perunggu: 0, favorit: 0 });
  const h = { presentasi: kosong(), poster: kosong(), skor: 0, entri: [] };
  if (!kita) return h;
  for (const [k, e] of Object.entries(isian.entri || {})) {
    const [penilaian, bidang, kelas] = k.split('|');
    for (const p of PERINGKAT) {
      if (normPT(e[p], daftarPT)?.nama?.toLowerCase() !== kita) continue;
      h[penilaian][p]++;
      h.entri.push({ penilaian, bidang, kelas: Number(kelas), peringkat: p, timKita: e.timKita?.[p] || null });
    }
  }
  const c = Object.fromEntries(PENILAIAN.flatMap((pn) => ['emas', 'perak', 'perunggu'].map((p) => [kolom(p, pn), h[pn][p]])));
  h.skor = nilaiPimnas(c, isian.tahun).nilai;
  return h;
}

const KEPALA = ['Penilaian', 'Bidang', 'Kelas', 'EMAS', 'PERAK', 'PERUNGGU', 'FAVORIT', 'Tim kita'];

/** Baca sheet "Awarding" (bentuk template KSN PIMNAS 38). @returns {object|null} isian */
export function dariTemplateExcel(sheets) {
  const aoa = sheets?.Awarding;
  if (!aoa) return null;
  const iK = aoa.findIndex((r) => (r || []).some((c) => normTeks(c) === 'Penilaian') && (r || []).some((c) => normTeks(c).toUpperCase() === 'EMAS'));
  if (iK < 0) return null;
  const h = aoa[iK].map((c) => normTeks(c).toUpperCase());
  const i = (n) => h.indexOf(n.toUpperCase());
  const kelasMaks = {};
  let isian = isianKosong({});
  let pen = null;
  let bid = null;
  for (const r of aoa.slice(iK + 1)) {
    if (!r) continue;
    const p = normTeks(r[i('Penilaian')]).toLowerCase();
    if (PENILAIAN.includes(p)) pen = p;
    const b = normBidang(r[i('Bidang')]);
    if (b) bid = b;
    const k = Number(r[i('Kelas')]);
    if (!pen || !bid || !Number.isInteger(k) || k < 1) continue;
    kelasMaks[bid] = Math.max(kelasMaks[bid] || 0, k);
    const timKita = Object.fromEntries(normTeks(i('Tim kita') >= 0 ? r[i('Tim kita')] : '').split(';').map((x) => x.split(':').map(normTeks)).filter((x) => x.length === 2 && x[0] && x[1]));
    const e = { emas: normTeks(r[i('EMAS')]), perak: normTeks(r[i('PERAK')]), perunggu: normTeks(r[i('PERUNGGU')]), favorit: normTeks(r[i('FAVORIT')]), timKita };
    if (PERINGKAT.some((x) => e[x])) isian = setelEntri(isian, pen, bid, k, e);
  }
  return { ...isian, kelas: kelasMaks };
}

/** Isian -> sheet "Awarding" (bentuk template) dan "Peringkat PT" (nilai, bukan rumus). */
export function keSheetAwarding(isian, daftarPT = []) {
  const aw = [KEPALA];
  for (const pen of PENILAIAN) {
    let awalPen = true;
    for (const [bid, n] of Object.entries(isian.kelas)) {
      for (let k = 1; k <= n; k++) {
        const e = isian.entri[kunciEntri(pen, bid, k)] || {};
        const tim = Object.entries(e.timKita || {}).filter(([, v]) => v).map(([p, v]) => `${p}:${v}`).join(';');
        aw.push([awalPen ? LABEL_PENILAIAN[pen] : null, k === 1 ? bid : null, k, e.emas || null, e.perak || null, e.perunggu || null, e.favorit || null, tim || null]);
        awalPen = false;
      }
    }
  }
  const pt = [['Peringkat', 'Perguruan Tinggi', 'Emas Presentasi', 'Perak Presentasi', 'Perunggu Presentasi', 'Emas Poster', 'Perak Poster', 'Perunggu Poster', 'Favorit', 'Total Nilai PT']];
  for (const r of skorAwarding(isian, daftarPT)) {
    pt.push([r.peringkat, r.pt, r.emasPresentasi, r.perakPresentasi, r.perungguPresentasi, r.emasPoster, r.perakPoster, r.perungguPoster, r.favorit, r.skor]);
  }
  return { Awarding: aw, 'Peringkat PT': pt };
}

/** Nama perguruan tinggi peserta (dari PDF PIMNAS, cadangan PDF pendanaan) dan nama PT kita. */
export function pesertaDariState(s) {
  const rekap = s.pimnas?.rekap?.length ? s.pimnas.rekap : (s.pendanaan?.rekap || []);
  const daftar = [...new Set(rekap.map((r) => r.nama).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
  const kita = [s.pimnas, s.pendanaan, s.insentif].flatMap((p) => p?.rekap || []).find((r) => r.kodePT === s.kodePT)?.nama
    || (s.kodePT === '002002' ? 'Institut Teknologi Sepuluh Nopember' : '');
  return { daftar, kita };
}
