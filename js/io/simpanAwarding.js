// Isian awarding PIMNAS disimpan otomatis di browser ini (localStorage) per tahun, supaya tidak hilang bila tab tertutup
// di lokasi PIMNAS. Isinya hanya nama perguruan tinggi dan NIM ketua tim kita (tanpa data pribadi lain).
const kunci = (tahun) => `pkm-awarding-${tahun}`;
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export function simpanIsian(tahun, isian, simpan = ls()) {
  try { simpan?.setItem(kunci(tahun), JSON.stringify(isian)); return true; } catch { return false; }
}

/** @returns {object|null} isian tersimpan untuk tahun itu */
export function muatIsian(tahun, simpan = ls()) {
  try {
    const t = simpan?.getItem(kunci(tahun));
    const o = t ? JSON.parse(t) : null;
    return o && o.kelas && o.entri ? o : null;
  } catch { return null; }
}

export function hapusIsian(tahun, simpan = ls()) {
  try { simpan?.removeItem(kunci(tahun)); } catch { /* diabaikan */ }
}
