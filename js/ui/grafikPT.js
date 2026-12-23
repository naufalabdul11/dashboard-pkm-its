// Grafik peringkat PT vertikal berlogo, dipakai dashboard pengurus (Pendanaan) dan halaman publik nasional.
import { WARNA } from './komponen.js';
import { logoPT, inisialPT } from './logo.js';

/**
 * Peringkat PT vertikal: batang per PT, logo PT (atau lencana inisial) di ujung batang, PT kita berwarna emas.
 * @param {{logo?: (kode: string) => string|null}} opsi `logo` bisa diganti untuk tes
 */
const escHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function opsiTeratas(teratas, kodePT, opsi = {}) {
  const cariLogo = opsi.logo || ((k) => logoPT(k));
  const logo = teratas.map((r) => cariLogo(r.kodePT) || cariLogo(r.nama));
  const rich = {
    nilai: { fontWeight: 700, color: '#14233B', fontSize: 13, padding: [2, 0, 0, 0] },
    inisial: { backgroundColor: '#E6EEFA', color: '#0C2D5E', borderRadius: 14, width: 28, height: 28, align: 'center', fontSize: 10, fontWeight: 700 },
  };
  logo.forEach((l, i) => { if (l) rich[`logo${i}`] = { backgroundColor: { image: l }, width: 28, height: 28 }; });
  return {
    lebarMin: teratas.length * 46 + 40, // dibaca grafik(), bukan opsi ECharts
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p) => `#${teratas[p[0].dataIndex].peringkat} ${escHtml(teratas[p[0].dataIndex].nama)}: ${Number(p[0].value).toLocaleString('id-ID')}` },
    grid: { left: 8, right: 8, top: 56, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: teratas.map((r) => inisialPT(r.nama)), axisLabel: { interval: 0, fontWeight: 600 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{
      type: 'bar', barMaxWidth: 44,
      label: { show: true, position: 'top', rich,
        formatter: (p) => `${logo[p.dataIndex] ? `{logo${p.dataIndex}|}` : `{inisial|${inisialPT(teratas[p.dataIndex].nama)}}`}\n{nilai|${Number(p.value).toLocaleString('id-ID')}}` },
      data: teratas.map((r) => ({ value: r.total, itemStyle: { color: r.kodePT === kodePT ? WARNA.emas : WARNA.kesatria } })),
    }],
  };
}

