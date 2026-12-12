// Membaca file Excel/CSV di browser dengan SheetJS. File tidak pernah dikirim ke mana pun.

/** @returns {Promise<{[namaSheet: string]: any[][]}>} */
export async function bacaFile(file) {
  const { XLSX } = await import('../lib.js');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { cellDates: true });
  const hasil = {};
  for (const nama of wb.SheetNames) {
    hasil[nama] = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, defval: null, raw: true, blankrows: true });
  }
  return hasil;
}
