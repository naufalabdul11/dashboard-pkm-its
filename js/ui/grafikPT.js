// Grafik peringkat PT vertikal berlogo, dipakai dashboard pengurus (Pendanaan) dan halaman publik nasional.
import { WARNA } from './komponen.js';
import { logoPT, inisialPT } from './logo.js';

/**
 * Peringkat PT vertikal: batang per PT, logo PT (atau lencana inisial) di ujung batang, PT kita berwarna emas.
 * @param {{logo?: (kode: string) => string|null}} opsi `logo` bisa diganti untuk tes
 */
const escHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Label di ujung batang: logo (atau lencana inisial) di atas, angka tepat di bawahnya, keduanya di tengah batang. */
function labelLogo(baris, cariLogo) {
  const logo = baris.map((r) => cariLogo(r.kodePT ?? r.kode) || cariLogo(r.nama));
  // tanpa align per baris, ECharts meratakan tiap baris ke kiri blok label
  const rich = {
    nilai: { fontWeight: 700, color: '#14233B', fontSize: 13, padding: [2, 0, 0, 0], align: 'center' },
    inisial: { backgroundColor: '#E6EEFA', color: '#0C2D5E', borderRadius: 14, width: 28, height: 28, align: 'center', fontSize: 10, fontWeight: 700 },
  };
  logo.forEach((l, i) => { if (l) rich[`logo${i}`] = { backgroundColor: { image: l }, width: 28, height: 28, align: 'center' }; });
  return { show: true, position: 'top', align: 'center', rich,
    formatter: (p) => `${logo[p.dataIndex] ? `{logo${p.dataIndex}|}` : `{inisial|${inisialPT(baris[p.dataIndex].nama)}}`}\n{nilai|${Number(p.value).toLocaleString('id-ID')}}` };
}

export function opsiTeratas(teratas, kodePT, opsi = {}) {
  return {
    lebarMin: teratas.length * 46 + 40, // dibaca grafik(), bukan opsi ECharts
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p) => `#${teratas[p[0].dataIndex].peringkat} ${escHtml(teratas[p[0].dataIndex].nama)}: ${Number(p[0].value).toLocaleString('id-ID')}` },
    grid: { left: 8, right: 8, top: 56, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: teratas.map((r) => inisialPT(r.nama)), axisLabel: { interval: 0, fontWeight: 600 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{
      type: 'bar', barMaxWidth: 44,
      label: labelLogo(teratas, opsi.logo || logoPT),
      data: teratas.map((r) => ({ value: r.total, itemStyle: { color: r.kodePT === kodePT ? WARNA.emas : WARNA.kesatria } })),
    }],
  };
}


const WARNA_MEDALI = { Emas: '#D9A62B', Perak: '#A9B4C2', Perunggu: '#B0703C' };

/**
 * Klasemen medali: batang bertumpuk emas-perak-perunggu per PT, urut peringkat juara umum (bukan jumlah medali).
 * @param {{kode, nama, peringkat, emas, perak, perunggu}[]} baris hasil klasemenMedali().baris
 */
export function opsiMedali(baris, kodePT, opsi = {}) {
  const total = baris.map((b) => b.emas + b.perak + b.perunggu);
  const jenis = [['Emas', 'emas'], ['Perak', 'perak'], ['Perunggu', 'perunggu']];
  return {
    lebarMin: baris.length * 46 + 40,
    legend: { top: 0, data: jenis.map(([n]) => n), selectedMode: false },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (p) => { const b = baris[p[0].dataIndex]; return `#${b.peringkat} ${escHtml(b.nama)}<br>${jenis.map(([n, k]) => `${n}: ${b[k]}`).join('<br>')}<br>Total: ${total[p[0].dataIndex]}`; } },
    grid: { left: 8, right: 8, top: 84, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: baris.map((b) => inisialPT(b.nama)),
      axisLabel: { interval: 0, fontWeight: 600, rich: { kita: { color: '#8A6412', fontWeight: 800 } },
        formatter: (v, i) => (baris[i].kode === kodePT ? `{kita|${v}}` : v) } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      ...jenis.map(([n, k]) => ({ name: n, type: 'bar', stack: 'medali', barMaxWidth: 44, itemStyle: { color: WARNA_MEDALI[n] }, data: baris.map((b) => b[k]) })),
      // titik tak terlihat di puncak tumpukan, pembawa logo dan total
      { name: 'Total', type: 'scatter', symbolSize: 1, silent: true, itemStyle: { color: 'transparent' }, label: labelLogo(baris, opsi.logo || logoPT), data: total },
    ],
  };
}
