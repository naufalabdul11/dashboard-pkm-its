// Tautan ke dokumen di repo (GitHub menampilkan .md dengan rapi; GitHub Pages tidak).
import { el } from './komponen.js';

export const URL_DOK = 'https://github.com/naufalabdul11/dashboard-pkm-its/blob/main/docs/';
export const tautanDok = (berkas, teks) => el('a', { href: URL_DOK + berkas, target: '_blank', rel: 'noopener noreferrer' }, teks);
