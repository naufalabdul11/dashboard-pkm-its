// Halaman Liga: rincian per bidang, departemen ketua, dan fakultas.
import { ambil } from '../state.js';
import { rincian, departemenTakDikenal } from '../core/agregasi.js';
import { turunan, timReview } from './turunan.js';
import { namaFakultas } from '../core/rujukan.js';
import { LABEL_UJUNG, el, tabel, grafik, ajakan, isi, judulHalaman, WARNA } from './komponen.js';

const BAGIAN = [
  { kunci: 'bidang', judul: 'Per bidang', kolom: 'Bidang', berkas: 'rincian-bidang' },
  { kunci: 'departemen', judul: 'Per departemen (departemen ketua)', kolom: 'Departemen', berkas: 'rincian-departemen' },
  { kunci: 'fakultas', judul: 'Per fakultas', kolom: 'Fakultas', berkas: 'rincian-fakultas' },
];

function opsiBatang(baris, adaReview) {
  const nama = baris.map((b) => b.nama).reverse();
  const seri = [{ name: 'Pendaftar (bersih)', type: 'bar', label: LABEL_UJUNG, data: baris.map((b) => b.pendaftar).reverse(), itemStyle: { color: WARNA.kesatria } }];
  if (adaReview) seri.push({ name: 'Nilai ≥ 300', type: 'bar', label: LABEL_UJUNG, data: baris.map((b) => b.minimal300).reverse(), itemStyle: { color: WARNA.zirah } });
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0 },
    grid: { left: 8, right: 36, top: 32, bottom: 8, containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: nama, axisLabel: { width: 220, overflow: 'truncate' } },
    series: seri,
  };
}

export function render(wadah) {
  const s = ambil();
  if (!s.dataTim) {
    isi(wadah, judulHalaman('Pendaftar Liga', 'Pendaftar Liga PKM per bidang, departemen, dan fakultas.'), ajakan('Belum ada data. Unggah Data Tim (dan Laporan Review) terlebih dahulu.', '#unggah', 'Buka halaman Unggah Data'));
    return;
  }
  const adaReview = Boolean(s.review || s.perangkingan);
  const { tim } = turunan(s);
  isi(wadah,
    judulHalaman('Pendaftar Liga', 'Pendaftar Liga PKM per bidang, departemen, dan fakultas.'),
    el('p', {}, `${s.dataTim.bersih.length.toLocaleString('id-ID')} tim bersih. Departemen dan fakultas mengikuti departemen ketua tim.`),
    adaReview ? null : el('ul', { class: 'pesan' }, el('li', { class: 'peringatan' }, 'Laporan Review atau Perangkingan belum diunggah: departemen, fakultas, dan nilai belum bisa dihitung.')),
    (() => {
      const tak = departemenTakDikenal(s.dataTim.bersih, timReview(s));
      if (!tak.length) return null;
      return el('ul', { class: 'pesan' }, el('li', { class: 'peringatan' },
        `Departemen ketua yang belum ada di tabel rujukan (dihitung sebagai "Tidak dikenal"): `,
        tak.map((d) => `${d.nama} (${d.jumlah} tim)`).join('; '),
        '. Tambahkan namanya ke js/data/rujukan.js.'));
    })(),
    BAGIAN.map((b) => {
      const baris = rincian(tim, b.kunci).map((r) => (b.kunci === 'fakultas' ? { ...r, nama: namaFakultas(r.nama) } : r));
      return [
        el('h3', {}, b.judul),
        grafik(opsiBatang(baris, adaReview), { namaUnduh: b.berkas, label: `Grafik ${b.judul.toLowerCase()}`, tinggi: Math.max(280, baris.length * 32 + 80) }),
        tabel([
          { kunci: 'nama', label: b.kolom }, { kunci: 'pendaftar', label: 'Pendaftar (bersih)' },
          { kunci: 'bernilai', label: 'Bernilai' }, { kunci: 'minimal300', label: 'Nilai ≥ 300' },
          { kunci: 'persen300', label: '% ≥ 300 dari bernilai' }, { kunci: 'calonAkun', label: 'Calon akun' },
          { kunci: 'didanai', label: 'Didanai' }, { kunci: 'insentif', label: 'Insentif' }, { kunci: 'pimnas', label: 'PIMNAS' },
        ], baris, { namaUnduh: b.berkas, namaLembar: b.judul }),
      ];
    }));
}
