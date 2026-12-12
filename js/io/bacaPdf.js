// Membaca PDF di browser dengan pdf.js menjadi butir teks berkoordinat. File tidak dikirim ke mana pun.

/**
 * @param {File|ArrayBuffer|Uint8Array} sumber
 * @returns {Promise<{halaman: {teks: string, lebar: number, butir: {s: string, x: number, y: number, w: number}[]}[]}>}
 *   y diukur dari ATAS halaman.
 */
export async function bacaPdf(sumber) {
  const { pdfjs, pdfjsWorker, PDF_WORKER } = await import('../lib.js');
  // pdf.js memakai "fake worker" di thread utama bila globalThis.pdfjsWorker tersedia.
  globalThis.pdfjsWorker ||= pdfjsWorker;
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER;
  const data = sumber instanceof ArrayBuffer ? new Uint8Array(sumber)
    : sumber instanceof Uint8Array ? sumber : new Uint8Array(await sumber.arrayBuffer());
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true, useSystemFonts: false }).promise;
  const halaman = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i);
      const vp = pg.getViewport({ scale: 1 });
      const isi = await pg.getTextContent();
      const butir = isi.items
        .filter((it) => typeof it.str === 'string' && it.str.trim() !== '')
        .map((it) => ({ s: it.str, x: it.transform[4], y: vp.height - it.transform[5], w: it.width }));
      halaman.push({ teks: butir.map((b) => b.s).join(' '), lebar: vp.width, butir });
      pg.cleanup();
    }
  } finally {
    await doc.destroy();
  }
  return { halaman };
}
