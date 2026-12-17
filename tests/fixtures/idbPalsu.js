// IndexedDB tiruan (cukup untuk simpanLokal.js): open/deleteDatabase, satu object store, transaksi asinkron.
export function idbPalsu({ gagal = false } = {}) {
  const dbs = new Map();
  const nanti = (fn) => setTimeout(fn, 0);
  const permintaan = (hasil, galat = null) => {
    const r = { result: undefined, error: null };
    nanti(() => { if (galat) { r.error = galat; r.onerror?.({ target: r }); } else { r.result = hasil(); r.onsuccess?.({ target: r }); } });
    return r;
  };
  return {
    open(nama) {
      const r = { result: null, error: null };
      nanti(() => {
        if (gagal) { r.error = new Error('akses ditolak'); r.onerror?.({ target: r }); return; }
        const baru = !dbs.has(nama);
        if (baru) dbs.set(nama, new Map());
        const stores = dbs.get(nama);
        r.result = {
          objectStoreNames: { contains: (s) => stores.has(s) },
          createObjectStore: (s) => { stores.set(s, new Map()); },
          close() {},
          transaction(s) {
            const isi = stores.get(s);
            const tx = {};
            let menunggu = 0;
            const selesai = () => { if (--menunggu === 0) nanti(() => tx.oncomplete?.()); };
            const op = (fn) => { menunggu++; const p = permintaan(fn); const asal = p; nanti(() => nanti(selesai)); return asal; };
            tx.objectStore = () => ({
              clear: () => op(() => { isi.clear(); }),
              put: (v, k) => op(() => { isi.set(k, structuredClone(v)); return k; }),
              getAll: () => op(() => [...isi.values()].map((v) => structuredClone(v))),
              getAllKeys: () => op(() => [...isi.keys()]),
            });
            return tx;
          },
        };
        if (baru) r.onupgradeneeded?.({ target: r });
        r.onsuccess?.({ target: r });
      });
      return r;
    },
    deleteDatabase(nama) { return permintaan(() => { dbs.delete(nama); }); },
  };
}
