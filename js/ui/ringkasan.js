// Halaman Ringkasan: kartu angka utama dan funnel.
import { ambil } from '../state.js';
import { hitungFunnel } from '../core/agregasi.js';
import { el, kartu, grafik, ajakan, isi } from './komponen.js';
import { turunan } from './turunan.js';

const BIRU = ['#013880', '#1d6fd1', '#3d8fe6', '#f2b705', '#0a7a6f'];
const ABU = '#cfd6e3';
const fmt = (n) => n.toLocaleString('id-ID');

export function render(wadah) {
  const s = ambil();
  if (!s.dataTim && !s.calonAkun) {
    isi(wadah, el('h2', {}, 'Ringkasan'),
      ajakan('Mulai dengan mengunggah Data Tim dari SIM Puspresnas. Semua pengolahan terjadi di browser Anda.', '#unggah', 'Buka halaman Unggah Data →'));
    return;
  }
  const f = hitungFunnel({ mentah: s.dataTim?.mentah ?? null, bersih: s.dataTim?.bersih ?? null, review: s.review?.tim ?? null, calon: s.calonAkun?.calon ?? null });
  const [pendaftar, bersih, bernilai, min300, calon] = f.map((x) => x.nilai);
  const persen = bernilai ? Math.round((min300 / bernilai) * 1000) / 10 : null;
  const tanpaReview = 'Laporan Review belum diunggah';
  const { cocok } = turunan(s);
  const maks = Math.max(...f.map((x) => x.nilai ?? 0), 1);

  let terakhir = maks;
  const data = f.map((x, i) => {
    const ada = x.nilai !== null;
    if (ada) terakhir = x.nilai;
    return {
      name: x.label,
      value: ada ? x.nilai : terakhir,
      itemStyle: { color: ada ? BIRU[i] : ABU },
      label: { color: ada && i !== 3 ? '#fff' : '#1d2433', formatter: ada ? `${x.label}: ${fmt(x.nilai)}` : `${x.label}: belum diunggah` },
    };
  });
  const opsi = {
    tooltip: { trigger: 'item', formatter: (p) => p.data.label.formatter },
    series: [{ type: 'funnel', sort: 'none', min: 0, max: maks, minSize: '18%', gap: 4, left: '10%', width: '80%',
      label: { position: 'inside', fontSize: 14, fontWeight: 600 }, data }],
  };
  isi(wadah,
    el('h2', {}, 'Ringkasan'),
    el('div', { class: 'kartu-baris' },
      kartu('Pendaftar', pendaftar, s.dataTim ? `Ekspor: ${s.dataTim.berkas}` : 'Data Tim belum diunggah'),
      kartu('Setelah pembersihan', bersih, s.dataTim ? `${fmt(pendaftar - bersih)} entri dibuang` : null),
      kartu('Bernilai', bernilai, bernilai === null ? tanpaReview : 'Nilai rata-rata > 0'),
      kartu('Nilai ≥ 300', min300, min300 === null ? tanpaReview : persen === null ? 'Belum ada tim yang bernilai' : `${persen.toLocaleString('id-ID')}% dari yang bernilai`),
      kartu('Calon akun Simbelmawa', calon, calon === null ? 'Pengumuman calon akun belum diunggah'
        : cocok ? `${fmt(cocok.cocok.length)} cocok dengan Data Tim` : 'Unggah Data Tim untuk mencocokkan')),
    el('h3', {}, 'Funnel Liga PKM'),
    grafik(opsi, { namaUnduh: 'funnel-liga-pkm', label: 'Funnel tahap Liga PKM', tinggi: 380 }));
}
