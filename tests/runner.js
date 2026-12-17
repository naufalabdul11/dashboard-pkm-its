// Runner tes mini tanpa dependensi. Dipakai oleh tests/index.html.
const daftar = [];

export function test(nama, fn) {
  daftar.push({ nama, fn });
}

function samaDalam(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && samaDalam(a[k], b[k]));
}

const tampil = (v) => {
  try { return JSON.stringify(v); } catch { return String(v); }
};

export function sama(aktual, harapan, pesan) {
  if (!samaDalam(aktual, harapan)) {
    throw new Error(`${pesan ? pesan + ': ' : ''}diharapkan ${tampil(harapan)}, didapat ${tampil(aktual)}`);
  }
}

export function benar(kondisi, pesan) {
  if (!kondisi) throw new Error(pesan || 'kondisi bernilai salah');
}

export async function jalankan(el) {
  const detail = [];
  for (const { nama, fn } of daftar) {
    if (el) el.dataset.berjalan = nama; // untuk melacak tes yang menggantung
    try {
      await fn();
      detail.push({ nama, ok: true, pesan: '' });
    } catch (e) {
      detail.push({ nama, ok: false, pesan: e && e.message ? e.message : String(e) });
    }
  }
  const lulus = detail.filter((d) => d.ok).length;
  const gagal = detail.length - lulus;
  window.__HASIL = { lulus, gagal, detail };
  if (el) {
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const baris = detail.map((d) =>
      `<li class="${d.ok ? 'ok' : 'gagal'}">${d.ok ? '✔' : '✘'} ${esc(d.nama)}${d.ok ? '' : ' — ' + esc(d.pesan)}</li>`);
    el.innerHTML = `<ul>${baris.join('')}</ul><pre id="hasil-akhir" data-lulus="${lulus}" data-gagal="${gagal}">LULUS: ${lulus}\nGAGAL: ${gagal}</pre>`;
  }
  return window.__HASIL;
}
