// Unduhan Excel dan PNG. Berkas dibuat di browser.

/** @param {string} namaBerkas  @param {{nama: string, kolom: {kunci: string, label: string}[], baris: object[]}[]} lembar */
export async function unduhExcel(namaBerkas, lembar) {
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

/** Simpan grafik ECharts sebagai PNG. */
export function unduhPng(chart, namaBerkas) {
  const url = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' });
  const a = document.createElement('a');
  a.href = url;
  a.download = namaBerkas.endsWith('.png') ? namaBerkas : `${namaBerkas}.png`;
  a.click();
}
