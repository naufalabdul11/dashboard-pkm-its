// Data nasional untuk dashboard pengurus (data/nasional.js, data publik). Bisa diganti untuk tes lewat setelNasional.
import { NASIONAL } from '../../data/nasional.js';

let data = NASIONAL;
/** Data nasional yang dipakai halaman (null bila tidak ada). */
export const nasional = () => data;
/** Ganti data nasional (tes); null mengembalikan data bawaan. */
export function setelNasional(N) { data = N ?? NASIONAL; }
