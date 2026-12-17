// Simpan database antar-tahun di laptop ini (IndexedDB). MATI secara bawaan; tidak pernah dikirim ke mana pun.
// Sakelar disimpan di localStorage ('pkm-simpan'); datanya di IndexedDB 'dashboard-pkm-its', store 'arsip', kunci = tahun.
const NAMA = 'dashboard-pkm-its';
const STORE = 'arsip';
const KUNCI_SAKELAR = 'pkm-simpan';

export function aktif() {
  try { return globalThis.localStorage?.getItem(KUNCI_SAKELAR) === 'ya'; } catch { return false; }
}

export function setelAktif(ya) {
  try {
    if (ya) globalThis.localStorage?.setItem(KUNCI_SAKELAR, 'ya');
    else globalThis.localStorage?.removeItem(KUNCI_SAKELAR);
  } catch { /* localStorage diblokir: sakelar tetap mati */ }
}

const minta = (r) => new Promise((ok, gagal) => { r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error); });

function buka(idb) {
  return new Promise((ok, gagal) => {
    if (!idb) { gagal(new Error('IndexedDB tidak tersedia')); return; }
    let r;
    try { r = idb.open(NAMA, 1); } catch (e) { gagal(e); return; }
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error || new Error('gagal membuka'));
    r.onblocked = () => gagal(new Error('diblokir tab lain'));
  });
}

const pesanGagal = (e) => `Browser ini tidak bisa menyimpan data di laptop (${e?.message || e}). Data tetap ada selama tab ini terbuka.`;

/**
 * Simpan (tambah/ganti) setiap tahun di `db`. Tahun lain yang sudah tersimpan dibiarkan; menghapus hanya lewat hapusSemua().
 * @param {Map<number, object>} db @returns {Promise<{ok: boolean, pesan?: string}>}
 */
export async function simpan(db, idb = globalThis.indexedDB) {
  try {
    const d = await buka(idb);
    await new Promise((ok, gagal) => {
      const tx = d.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      // upsert per tahun: tahun yang tersimpan tapi tidak ada di memori TIDAK dihapus
      for (const [tahun, arsip] of db) st.put(arsip, tahun);
      tx.oncomplete = () => ok();
      tx.onerror = () => gagal(tx.error);
      tx.onabort = () => gagal(tx.error || new Error('dibatalkan'));
    });
    d.close();
    return { ok: true };
  } catch (e) {
    return { ok: false, pesan: pesanGagal(e) };
  }
}

/** @returns {Promise<Map<number, object>|null>} null bila kosong atau tidak bisa dibaca */
export async function muat(idb = globalThis.indexedDB) {
  try {
    const d = await buka(idb);
    const tx = d.transaction(STORE, 'readonly');
    const st = tx.objectStore(STORE);
    const [kunci, isi] = await Promise.all([minta(st.getAllKeys()), minta(st.getAll())]);
    d.close();
    if (!kunci.length) return null;
    return new Map(kunci.map((k, i) => [Number(k), isi[i]]).sort((a, b) => a[0] - b[0]));
  } catch {
    return null;
  }
}

/** Hapus seluruh database tersimpan di laptop ini dan matikan sakelar. */
export async function hapusSemua(idb = globalThis.indexedDB) {
  setelAktif(false);
  try { if (idb) await minta(idb.deleteDatabase(NAMA)); } catch { /* tidak ada yang perlu dihapus */ }
}
