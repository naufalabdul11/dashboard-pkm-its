// URL pustaka CDN untuk Excel (versi dikunci). Hash SRI ada di index.html (modulepreload). Grafik: js/libGrafik.js.
// pdf.js sengaja dipisah ke js/libPdf.js agar gangguan pdf.js tidak ikut merusak Excel dan grafik.
export * as XLSX from 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs';
