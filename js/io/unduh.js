// Unduhan Excel dan PNG. Berkas dibuat di browser.

/** Alamat dan hash SheetJS; sama dengan modulepreload di index.html (dijaga tes). */
export const SHEETJS = { url: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs', integrity: 'sha384-Z4EKe5a5DXkOl0inZS9gbLhWC3oWGsUGEe39GJ62+77NMKyfNjPWtP1Ilgb1Jzzy' };

/** Halaman publik tidak memuat SheetJS sejak awal: saat pertama dipakai, berkasnya dimuat dengan pemeriksaan integritas. */
function siapkanExcel() {
  if (document.querySelector(`link[rel="modulepreload"][href="${SHEETJS.url}"]`)) return Promise.resolve();
  return new Promise((ok, gagal) => {
    const l = document.createElement('link');
    l.rel = 'modulepreload'; l.integrity = SHEETJS.integrity; l.crossOrigin = 'anonymous'; l.href = SHEETJS.url;
    l.onload = () => ok();
    l.onerror = () => { l.remove(); gagal(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet, lalu coba lagi.')); };
    document.head.append(l);
  });
}

/** @param {string} namaBerkas  @param {{nama: string, kolom: {kunci: string, label: string}[], baris: object[]}[]} lembar */
export async function unduhExcel(namaBerkas, lembar) {
  await siapkanExcel();
  const { XLSX } = await import('../lib.js');
  const wb = XLSX.utils.book_new();
  for (const l of lembar) {
    const data = l.baris.map((b) => Object.fromEntries(l.kolom.map((k) => [k.label, b[k.kunci]])));
    const ws = XLSX.utils.json_to_sheet(data, { header: l.kolom.map((k) => k.label) });
    XLSX.utils.book_append_sheet(wb, ws, l.nama.slice(0, 31));
  }
  XLSX.writeFile(wb, namaBerkas.endsWith('.xlsx') ? namaBerkas : `${namaBerkas}.xlsx`);
}

/** Unduh workbook dari array 2D per sheet: {namaSheet: [[kepala...], [nilai...], ...]}. */
export async function unduhSheet(namaBerkas, sheets) {
  const { XLSX } = await import('../lib.js');
  const wb = XLSX.utils.book_new();
  for (const [nama, aoa] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), nama.slice(0, 31));
  XLSX.writeFile(wb, namaBerkas.endsWith('.xlsx') ? namaBerkas : `${namaBerkas}.xlsx`);
}

/** Unduh teks sebagai berkas (mis. data/statistik.js). */
export function unduhTeks(namaBerkas, teks, mime = 'text/javascript') {
  const url = URL.createObjectURL(new Blob([teks], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url; a.download = namaBerkas;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Simpan grafik ECharts sebagai PNG. */
export function unduhPng(chart, namaBerkas) {
  const url = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' });
  const a = document.createElement('a');
  a.href = url;
  a.download = namaBerkas.endsWith('.png') ? namaBerkas : `${namaBerkas}.png`;
  a.click();
}
