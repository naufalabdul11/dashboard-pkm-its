// Data contoh (SINTETIS) untuk demo: berkas di demo/ diproses lewat pipeline unggah yang sama dengan file asli.
import { bacaFile } from '../io/bacaFile.js';
import { bacaPdf } from '../io/bacaPdf.js';
import { prosesWorkbook, prosesPdf, prosesTempelan } from './unggah.js';

const keBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/**
 * Proses daftar berkas {nama, jenis: 'xlsx'|'pdf'|'tempel', base64} berurutan.
 * @returns {Promise<{nama: string, jenis: string|null, peringatan: string[]}[]>}
 */
export async function muatBerkas(berkas) {
  const hasil = [];
  for (const b of berkas) {
    const bytes = keBytes(b.base64);
    let h;
    if (b.jenis === 'xlsx') h = prosesWorkbook(b.nama, await bacaFile(new File([bytes], b.nama)));
    else if (b.jenis === 'pdf') h = prosesPdf(b.nama, (await bacaPdf(bytes.buffer)).halaman);
    else h = prosesTempelan({ html: new TextDecoder().decode(bytes) });
    hasil.push({ nama: b.nama, jenis: h.jenis ?? null, peringatan: h.peringatan ?? [] });
  }
  return hasil;
}
