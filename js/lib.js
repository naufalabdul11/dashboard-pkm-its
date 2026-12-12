// Satu-satunya tempat URL pustaka CDN (versi dikunci). Hash SRI ada di index.html (modulepreload).
export * as XLSX from 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs';
export * as echarts from 'https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.esm.min.js';
export * as pdfjs from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
// Worker pdf.js dimuat sebagai modul di thread utama (bukan Web Worker) supaya ikut diperiksa SRI
// lewat modulepreload dan berjalan sama di browser biasa maupun headless.
export * as pdfjsWorker from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
export const PDF_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
