// Data turunan dari state yang dipakai beberapa halaman (dihitung sekali per perubahan state).
import { gabungTim } from '../core/agregasi.js';
import { cocokkanCalon, cocokkanKeTim } from '../core/calonAkun.js';

let kunci = null;
let hasil = null;

/** @returns {{tim: Array, cocok: {cocok: Array, takCocok: Array} | null, hasil: {didanai: object|null, insentif: object|null, pimnas: object|null}}} */
export function turunan(s) {
  if (kunci === s) return hasil;
  const bersih = s.dataTim?.bersih ?? null;
  const cocok = s.calonAkun && bersih ? cocokkanCalon(s.calonAkun.calon, bersih) : null;
  const ids = cocok ? new Set(cocok.cocok.map((x) => x.tim.id)) : null;
  // NRP ketua (Laporan Review) -> tim bersih, untuk mencocokkan NIM di PDF pengumuman
  let nrpKetua = null;
  let nrpAnggota = null;
  if (bersih && s.review) {
    const perId = new Map(bersih.map((t) => [t.id, t]));
    const rv = s.review.tim.filter((r) => perId.has(r.id));
    nrpKetua = new Map(rv.filter((r) => r.ketua?.nrp).map((r) => [r.ketua.nrp, perId.get(r.id)]));
    nrpAnggota = new Map(rv.flatMap((r) => r.anggota.slice(1).filter((a) => a.nrp).map((a) => [a.nrp, perId.get(r.id)])));
  }
  const hasilPdf = {};
  for (const k of ['didanai', 'insentif', 'pimnas']) {
    const pdf = s[k === 'didanai' ? 'pendanaan' : k];
    hasilPdf[k] = pdf && bersih ? cocokkanKeTim(pdf.judulKita, bersih, { nrpKetua, nrpAnggota }) : null;
  }
  hasilPdf.simbelmawa = s.simbelmawa?.usulan.length && bersih ? cocokkanKeTim(s.simbelmawa.usulan, bersih, { nrpKetua, nrpAnggota }) : null;
  const tandai = Object.fromEntries(Object.entries(hasilPdf).filter(([k]) => k !== 'simbelmawa').map(([k, h]) => [k, new Set(h ? h.cocok.map((x) => x.tim.id) : [])]));
  const tim = bersih
    ? gabungTim(bersih, s.review?.tim ?? null, undefined, ids).map((t) => ({
      ...t, didanai: tandai.didanai.has(t.id), insentif: tandai.insentif.has(t.id), pimnas: tandai.pimnas.has(t.id),
    }))
    : [];
  kunci = s;
  hasil = { tim, cocok, hasil: hasilPdf };
  return hasil;
}
