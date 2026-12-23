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

const JENIS_MEDALI = [['Emas', 'emas'], ['Perak', 'perak'], ['Perunggu', 'perunggu']];
const PENILAIAN = [['Presentasi', 'presentasi'], ['Poster', 'poster']];
/** Garis miring putih penanda batang poster, supaya beda dari presentasi tanpa mengubah warna medali. */
const GARIS_POSTER = { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 4], rotation: -Math.PI / 4, color: 'rgba(255,255,255,.6)' };

/**
 * Klasemen medali: dua batang bertumpuk per PT (kiri presentasi, kanan poster bergaris), urut peringkat juara umum (bukan jumlah medali).
 * @param {{kode, nama, peringkat, emasPresentasi, perakPresentasi, perungguPresentasi, emasPoster, perakPoster, perungguPoster}[]} baris hasil klasemenMedali().baris
 */
export function opsiMedali(baris, kodePT, opsi = {}) {
  const total = Object.fromEntries(PENILAIAN.map(([P, p]) => [p, baris.map((b) => JENIS_MEDALI.reduce((n, [, m]) => n + b[m + P], 0))]));
  const logo = labelLogo(baris, opsi.logo || logoPT);
  return {
    lebarMin: baris.length * 60 + 40,
    legend: { top: 0, left: 0, data: JENIS_MEDALI.map(([n]) => ({ name: n, itemStyle: { color: WARNA_MEDALI[n], decal: { symbol: 'none' } } })), selectedMode: false },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (p) => { const i = p[0].dataIndex, b = baris[i];
        return `#${b.peringkat} ${escHtml(b.nama)}<br>${PENILAIAN.map(([P]) => `${P}: ${JENIS_MEDALI.map(([, m]) => `${b[m + P]} ${m}`).join(', ')}`).join('<br>')}<br>Total: ${total.presentasi[i] + total.poster[i]}`; } },
    grid: { left: 8, right: 8, top: 84, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: baris.map((b) => inisialPT(b.nama)),
      axisLabel: { interval: 0, fontWeight: 600, rich: { kita: { color: '#8A6412', fontWeight: 800 } },
        formatter: (v, i) => (baris[i].kode === kodePT ? `{kita|${v}}` : v) } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      ...PENILAIAN.flatMap(([P, p]) => [
        ...JENIS_MEDALI.map(([n, m]) => ({ name: n, type: 'bar', stack: p, barMaxWidth: 26, barGap: '12%', barCategoryGap: '24%',
          itemStyle: { color: WARNA_MEDALI[n], ...(p === 'poster' ? { decal: GARIS_POSTER } : {}) }, data: baris.map((b) => b[m + P]) })),
        // batang setinggi nol di puncak tumpukan, pembawa jumlah medali
        { name: `Jumlah ${p}`, type: 'bar', stack: p, silent: true, data: baris.map(() => 0),
          label: { show: true, position: 'top', distance: 3, fontWeight: 700, fontSize: 12, color: '#14233B', formatter: (x) => String(total[p][x.dataIndex]) } },
      ]),
      // titik tak terlihat di atas batang tertinggi, pembawa logo
      { name: 'Logo', type: 'scatter', symbolSize: 1, silent: true, itemStyle: { color: 'transparent' },
        label: { ...logo, distance: 22, formatter: (x) => logo.formatter({ ...x, value: 0 }).split('\n')[0] },
        data: baris.map((_, i) => Math.max(total.presentasi[i], total.poster[i])) },
    ],
  };
}

/**
 * Rekap juara umum PIMNAS: satu batang per PT setinggi nilai juara umum, nomor juara di sumbu. Rincian medali ada di opsiMedali.
 * @param {{kode, nama, peringkat, nilai, emas, perak, perunggu}[]} baris hasil klasemenMedali().baris
 */
export function opsiJuara(baris, kodePT, opsi = {}) {
  const o = opsiTeratas(baris.map((b) => ({ ...b, kodePT: b.kode, total: b.nilai })), kodePT, opsi);
  return { ...o,
    tooltip: { ...o.tooltip, formatter: (p) => { const b = baris[p[0].dataIndex];
      return `Juara ${b.peringkat}: ${escHtml(b.nama)}<br>Nilai: ${b.nilai.toLocaleString('id-ID')}<br>${b.emas} emas, ${b.perak} perak, ${b.perunggu} perunggu`; } },
    xAxis: { ...o.xAxis, data: baris.map((b) => `${b.peringkat}\n${inisialPT(b.nama)}`), axisLabel: { ...o.xAxis.axisLabel, lineHeight: 17 } },
    yAxis: { type: 'value' } };
}
