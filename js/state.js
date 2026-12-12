// Penyimpanan data di memori. Tidak ada yang disimpan ke disk atau dikirim ke mana pun.
const awal = () => ({ dataTim: null, review: null, calonAkun: null });
let data = awal();
const pelanggan = new Set();

const kabari = () => pelanggan.forEach((fn) => fn(data));

export function ambil() {
  return data;
}

/** Ganti data satu jenis ('dataTim' | 'review' | 'calonAkun'). Data jenis yang sama selalu diganti, tidak ditambah. */
export function setel(jenis, isi) {
  if (!(jenis in data)) throw new Error(`Jenis data tidak dikenal: ${jenis}`);
  data = { ...data, [jenis]: isi };
  kabari();
}

export function kosongkan() {
  data = awal();
  kabari();
}

/** @returns {() => void} fungsi untuk berhenti berlangganan */
export function langgan(fn) {
  pelanggan.add(fn);
  return () => pelanggan.delete(fn);
}
