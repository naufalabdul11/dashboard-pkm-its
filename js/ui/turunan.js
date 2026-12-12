// Data turunan dari state yang dipakai beberapa halaman (dihitung sekali per perubahan state).
import { gabungTim } from '../core/agregasi.js';
import { cocokkanCalon } from '../core/calonAkun.js';

let kunci = null;
let hasil = null;

/** @returns {{tim: Array, cocok: {cocok: Array, takCocok: Array} | null}} */
export function turunan(s) {
  if (kunci === s) return hasil;
  const cocok = s.calonAkun && s.dataTim ? cocokkanCalon(s.calonAkun.calon, s.dataTim.bersih) : null;
  const ids = cocok ? new Set(cocok.cocok.map((x) => x.tim.id)) : null;
  const tim = s.dataTim ? gabungTim(s.dataTim.bersih, s.review?.tim ?? null, undefined, ids) : [];
  kunci = s;
  hasil = { tim, cocok };
  return hasil;
}
