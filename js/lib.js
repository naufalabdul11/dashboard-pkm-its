// URL pustaka CDN untuk Excel dan grafik (versi dikunci). Hash SRI ada di index.html (modulepreload).
// pdf.js sengaja dipisah ke js/libPdf.js agar gangguan pdf.js tidak ikut merusak Excel dan grafik.
export * as XLSX from 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs';
export * as echarts from 'https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.esm.min.js';
