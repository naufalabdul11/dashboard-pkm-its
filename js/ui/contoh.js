// Data contoh (SINTETIS) untuk demo: berkas di demo/ diproses lewat pipeline unggah yang sama dengan file asli.
import { bacaFile } from '../io/bacaFile.js';
import { bacaPdf } from '../io/bacaPdf.js';
import { prosesWorkbook, prosesPdf, prosesTempelan } from './unggah.js';
import { ambil, kosongkan, setelContoh } from '../state.js';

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

const adaData = (s) => ['dataTim', 'review', 'calonAkun', 'pendanaan', 'insentif', 'pimnas', 'simbelmawa', 'dataHmd', 'penilaian'].some((k) => s[k]);

/**
 * Ganti isi dashboard dengan data contoh. Bila sudah ada data (bukan contoh), minta konfirmasi dulu.
 * @returns {Promise<boolean>} false bila dibatalkan
 */
export async function muatContoh(opsi = {}) {
  const s = ambil();
  if (!opsi.tanpaKonfirmasi && adaData(s) && !s.contoh
    && !window.confirm('Data yang sudah dimuat akan diganti dengan data contoh. Lanjutkan?')) return false;
  const { BERKAS } = await import('../../demo/data-contoh.js');
  kosongkan();
  await muatBerkas(BERKAS);
  setelContoh(true);
  return true;
}

/** Tampilkan/sembunyikan spanduk "DATA CONTOH". */
export function perbaruiSpanduk(wadah, s) {
  wadah.hidden = !s.contoh;
  if (s.contoh && !wadah.childElementCount) {
    const t = document.createElement('strong');
    t.textContent = 'DATA CONTOH — bukan data asli. ';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tombol kecil';
    b.textContent = 'Hapus data contoh';
    b.addEventListener('click', () => kosongkan());
    wadah.replaceChildren(t, b);
  }
}
