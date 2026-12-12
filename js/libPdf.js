// pdf.js (versi dikunci; SRI di index.html). Worker dimuat sebagai modul di thread utama (bukan Web Worker)
// supaya ikut diperiksa SRI lewat modulepreload dan berjalan sama di browser biasa maupun headless.
export * as pdfjs from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
export * as pdfjsWorker from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
export const PDF_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
