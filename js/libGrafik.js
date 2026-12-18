// ECharts saja (versi dikunci, hash SRI di index.html dan publik.html), terpisah dari SheetJS
// supaya halaman publik bisa menggambar grafik tanpa mengizinkan cdn.sheetjs.com.
export * as echarts from 'https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.esm.min.js';
