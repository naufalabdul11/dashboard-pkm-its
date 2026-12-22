// Halaman Perbandingan: jumlah tim per tahap antar-tahun, dan per bidang/fakultas/departemen.
import { ambil } from '../state.js';
import { el, isi, judulHalaman, bagian, tabel, grafik, ajakan, WARNA, PALET } from './komponen.js';
import { rekapTahunan, rekapPer, rekapMedali, TAHAP, LABEL_TAHAP } from '../core/basisData.js';
import { pesertaDariState } from '../core/awarding.js';
import { BIDANG } from '../core/bidang.js';
import { namaFakultas } from '../core/rujukan.js';
import { nasional } from './dataNasional.js';
import { peringkatPerTahun } from '../core/nasional.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const KUNCI_REKAP = { liga: 'pendaftar', minimal300: 'minimal300', akun: 'akun', didanai: 'didanai', insentif: 'insentif', pimnas: 'pimnas' };
const strip = (v) => (v === null || v === undefined ? '—' : v);
const label = { bidang: (k) => NAMA_BIDANG[k] || k, fakultas: (k) => namaFakultas(k), departemen: (k) => k };
let pilih = { kunci: 'bidang', tahap: 'didanai' };

function bagianKategori(db) {
  const r = rekapPer(db, pilih.kunci, pilih.tahap);
  const atas = r.kategori.slice(0, 12);
  const opsi = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0 },
    grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
    xAxis: { type: 'value', minInterval: 1 },
    yAxis: { type: 'category', data: atas.map(label[pilih.kunci]).reverse(), axisLabel: { width: 220, overflow: 'truncate' } },
    series: r.tahun.map((th, j) => ({ name: String(th), type: 'bar', data: atas.map((k) => r.nilai[r.kategori.indexOf(k)][j] ?? '-').reverse() })),
  };
  const baris = r.kategori.map((k, i) => ({ kategori: label[pilih.kunci](k), ...Object.fromEntries(r.tahun.map((th, j) => [String(th), strip(r.nilai[i][j])])) }));
  return el('div', {},
    r.kategori.length ? grafik(opsi, { namaUnduh: `perbandingan-${pilih.kunci}-${pilih.tahap}`, label: `Tim ${LABEL_TAHAP[pilih.tahap]} per ${pilih.kunci} per tahun`, tinggi: 120 + atas.length * 28 * Math.max(1, r.tahun.length / 2) }) : el('p', { class: 'kosong' }, 'Tidak ada tim yang mencapai tahap ini.'),
    tabel([{ kunci: 'kategori', label: pilih.kunci === 'bidang' ? 'Bidang' : pilih.kunci === 'fakultas' ? 'Fakultas' : 'Departemen' },
      ...r.tahun.map((th) => ({ kunci: String(th), label: String(th) }))], baris, { namaUnduh: `perbandingan-${pilih.kunci}-${pilih.tahap}` }));
}

export function render(wadah) {
  const db = ambil().basisData;
  const judul = judulHalaman('Perbandingan', 'Perjalanan PKM dari tahun ke tahun: pendaftar Liga sampai PIMNAS.');
  if (!db?.size) {
    isi(wadah, judul, ajakan('Belum ada data antar-tahun. Unggah arsip tahunan atau database manual KSN di halaman Unggah Data.', '#unggah', 'Buka halaman Unggah Data'));
    return;
  }
  const rekap = rekapTahunan(db);
  const tahun = rekap.map((r) => String(r.tahun));
  const warnaTahap = (t, i) => (t === 'pimnas' ? WARNA.emas : PALET.filter((w) => w !== WARNA.emas)[i % 5]);
  const opsiGaris = {
    tooltip: { trigger: 'axis' },
    legend: { top: 0 },
    grid: { left: 8, right: 24, top: 40, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: tahun },
    yAxis: { type: 'value', minInterval: 1 },
    // hanya hasil nasional: tahap Liga (ratusan–ribuan) membuat garis didanai/PIMNAS (puluhan) tak terbaca
    series: ['didanai', 'insentif', 'pimnas'].map((t, i) => ({
      name: LABEL_TAHAP[t], type: 'line', connectNulls: false, symbolSize: 8, color: warnaTahap(t, i), label: { show: true, position: 'top' },
      data: rekap.map((r) => r[KUNCI_REKAP[t]] ?? '-'),
    })),
  };
  const medali = new Map(rekapMedali(db, pesertaDariState(ambil()).kita).map((m) => [m.tahun, m]));
  const kolom = [{ kunci: 'tahun', label: 'Tahun' }, ...TAHAP.map((t) => ({ kunci: KUNCI_REKAP[t], label: LABEL_TAHAP[t] })),
    { kunci: 'emas', label: 'Emas PT kita' }, { kunci: 'perak', label: 'Perak PT kita' }, { kunci: 'perunggu', label: 'Perunggu PT kita' },
    { kunci: 'nasional', label: 'Peringkat pendanaan nasional' }];
  const pn = nasional()?.tahun ? peringkatPerTahun(nasional(), ambil().kodePT) : {};
  const nilaiKolom = (k, r) => {
    if (k.kunci === 'tahun') return String(r.tahun);
    if (k.kunci === 'nasional') return !(r.tahun in pn) ? '—' : pn[r.tahun] ?? 'tidak didanai';
    return strip(k.kunci in r ? r[k.kunci] : medali.get(r.tahun)?.[k.kunci]);
  };
  const baris = rekap.map((r) => Object.fromEntries(kolom.map((k) => [k.kunci, nilaiKolom(k, r)])));
  const wadahKategori = el('div', {}, bagianKategori(db));
  const ubah = (k) => (e) => { pilih = { ...pilih, [k]: e.target.value }; wadahKategori.replaceChildren(bagianKategori(db)); };
  isi(wadah, judul,
    bagian('Per tahun', 'banding',
      el('p', { class: 'catatan' }, '"—" berarti data tahap itu tidak ada untuk tahun tersebut (mis. riwayat 2022–2024 hanya mencatat pendanaan dan PIMNAS). Peringkat pendanaan nasional diambil dari data nasional (pengumuman resmi Kemdiktisaintek); "tidak didanai" berarti PT kita tidak tercantum di pengumuman tahun itu.'),
      el('div', { id: 'tabel-tahunan' }, tabel(kolom, baris, { namaUnduh: 'perbandingan-per-tahun' })),
      el('h3', {}, 'Hasil nasional per tahun'),
      grafik(opsiGaris, { namaUnduh: 'hasil-nasional-per-tahun', label: 'Jumlah tim didanai, insentif, dan PIMNAS per tahun', tinggi: 320 })),
    bagian('Per kategori', 'liga',
      el('div', { class: 'baris-saring' },
        el('label', { class: 'isian-saring', for: 'banding-kunci' }, 'Kelompokkan per ',
          el('select', { id: 'banding-kunci', onchange: ubah('kunci') }, [['bidang', 'Bidang'], ['fakultas', 'Fakultas'], ['departemen', 'Departemen ketua']]
            .map(([v, t]) => el('option', { value: v, selected: v === pilih.kunci ? '' : null }, t)))),
        el('label', { class: 'isian-saring', for: 'banding-tahap' }, 'Tahap ',
          el('select', { id: 'banding-tahap', onchange: ubah('tahap') }, TAHAP.map((t) => el('option', { value: t, selected: t === pilih.tahap ? '' : null }, LABEL_TAHAP[t]))))),
      wadahKategori));
}
