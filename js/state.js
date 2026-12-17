// Penyimpanan data di memori. Tidak ada yang disimpan ke disk atau dikirim ke mana pun.
const KODE_PT_AWAL = '002002'; // ITS
const awal = () => ({ dataTim: null, review: null, perangkingan: null, calonAkun: null, pendanaan: null, insentif: null, pimnas: null, simbelmawa: null, dataHmd: null, penilaian: null, basisData: null, awarding: null, tenggat: null, kodePT: KODE_PT_AWAL, tahun: null, contoh: false });
let data = awal();
const pelanggan = new Set();

const kabari = () => pelanggan.forEach((fn) => fn(data));

export function ambil() {
  return data;
}

/** Ganti data satu jenis ('dataTim' | 'review' | 'calonAkun' | 'pendanaan' | 'insentif' | 'pimnas' | 'simbelmawa' | 'dataHmd' | 'penilaian'). Data jenis yang sama selalu diganti, tidak ditambah. */
export function setel(jenis, isi) {
  if (!(jenis in data) || ['kodePT', 'tenggat', 'contoh', 'tahun'].includes(jenis)) throw new Error(`Jenis data tidak dikenal: ${jenis}`);
  data = { ...data, [jenis]: isi };
  kabari();
}

/** Kosongkan semua data. `pertahankanDatabase`: database antar-tahun tetap (kecuali database contoh). */
export function kosongkan({ pertahankanDatabase = false } = {}) {
  const db = pertahankanDatabase && !data.contoh ? data.basisData : null;
  data = { ...awal(), basisData: db };
  kabari();
}

/** @returns {() => void} fungsi untuk berhenti berlangganan */
export function langgan(fn) {
  pelanggan.add(fn);
  return () => pelanggan.delete(fn);
}

/** Kode PT "kita" untuk peringkat dan daftar tim di PDF pengumuman (awal 002002 = ITS). */
export function setelKodePT(kode) {
  data = { ...data, kodePT: String(kode ?? '').trim() };
  kabari();
}

/** Tenggat unggah Simbelmawa (string datetime-local) atau null. */
export function setelTenggat(iso) {
  data = { ...data, tenggat: iso ? String(iso) : null };
  kabari();
}

/**
 * Dipanggil sebelum memproses unggahan pengguna: bila dashboard sedang berisi data contoh, SEMUA data contoh
 * dibuang dulu supaya data sintetis tidak tercampur dengan data asli. Kode PT dan tenggat dipertahankan.
 */
export function keluarDariContoh() {
  if (data.contoh) data = { ...awal(), kodePT: data.kodePT, tenggat: data.tenggat, tahun: data.tahun };
}

/** Tandai bahwa isi dashboard adalah data contoh (sintetis). */
export function setelContoh(ya) {
  data = { ...data, contoh: !!ya };
  kabari();
}

/** Tahun dataset (angka) atau null untuk kembali ke tahun otomatis. */
export function setelTahun(n) {
  const t = Number(n);
  data = { ...data, tahun: Number.isInteger(t) && t > 2000 && t < 2100 ? t : null };
  kabari();
}
