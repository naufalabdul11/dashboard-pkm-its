// Halaman Review: progres per dosen, selisih nilai antar-reviewer, ranking per bidang.
import { ambil } from '../state.js';
import { progresDosen, selisihNilai, belumDinilai } from '../core/review.js';
import { rankingPerBidang } from '../core/ranking.js';
import { BIDANG } from '../core/bidang.js';
import { unduhExcel } from '../io/unduh.js';
import { el, kartu, tabel, grafik, ajakan, isi, judulHalaman, WARNA } from './komponen.js';
import { turunan } from './turunan.js';

const BATAS_AWAL = 100;
const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('id-ID') : n);

/** Isian batas selisih: bilangan bulat >= 0; selain itu kembali ke 100 dengan pesan. */
export function parseBatas(teks) {
  const t = String(teks ?? '').trim();
  if (/^\d+$/.test(t)) return { batas: Number(t), pesan: null };
  return { batas: BATAS_AWAL, pesan: `Batas tidak valid, memakai ${BATAS_AWAL}.` };
}

function opsiProgres(dosen) {
  const urut = [...dosen].reverse();
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0 },
    grid: { left: 8, right: 24, top: 32, bottom: 8, containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: urut.map((d) => d.nama), axisLabel: { width: 240, overflow: 'truncate' } },
    series: [
      { name: 'Sudah dinilai', type: 'bar', stack: 'r', data: urut.map((d) => d.sudah), itemStyle: { color: WARNA.kesatria } },
      { name: 'Belum dinilai', type: 'bar', stack: 'r', data: urut.map((d) => d.belum), itemStyle: { color: WARNA.baja } },
    ],
  };
}

const KOLOM_SELISIH = [
  { kunci: 'id', label: 'ID Tim', ringkas: true }, { kunci: 'judul', label: 'Judul' }, { kunci: 'bidang', label: 'Bidang' },
  { kunci: 'nilaiTeks', label: 'Nilai reviewer' }, { kunci: 'selisih', label: 'Selisih' }, { kunci: 'nilaiRata', label: 'Rata-rata' },
];
const KOLOM_RANKING = [
  { kunci: 'peringkat', label: 'Peringkat' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' },
  { kunci: 'departemen', label: 'Departemen' }, { kunci: 'nilaiRata', label: 'Nilai rata-rata' }, { kunci: 'calon', label: 'Calon akun' },
];

export function render(wadah) {
  const s = ambil();
  if (!s.dataTim || !(s.review || s.perangkingan)) {
    isi(wadah, judulHalaman('Review dan ranking', 'Progres penilaian dosen, selisih nilai antar-reviewer, dan ranking per bidang.'),
      ajakan('Unggah Data Tim dan Laporan Review (atau Perangkingan) dari SIM Puspresnas untuk melihat progres review, selisih nilai, dan ranking.', '#unggah', 'Buka halaman Unggah Data'));
    return;
  }
  const { tim } = turunan(s);
  const p = progresDosen(tim);
  const tugas = p.dosen.reduce((n, d) => n + d.tugas, 0);
  const sudah = p.dosen.reduce((n, d) => n + d.sudah, 0);

  // --- selisih nilai
  const wadahSelisih = el('div', { id: 'tabel-selisih' });
  const pesanBatas = el('p', { class: 'kecil', id: 'pesan-batas' });
  const gambarSelisih = (teks) => {
    const { batas, pesan } = parseBatas(teks);
    pesanBatas.textContent = pesan || '';
    const baris = selisihNilai(tim, batas).map((t) => ({
      ...t, bidang: NAMA_BIDANG[t.bidang] || 'Tidak dikenal', nilaiTeks: t.nilai.map(fmt).join(' · '),
    }));
    isi(wadahSelisih,
      el('p', {}, `${fmt(baris.length)} tim dengan selisih nilai antar-reviewer > ${fmt(batas)}.`),
      tabel(KOLOM_SELISIH, baris, { namaUnduh: `selisih-nilai-lebih-${batas}`, namaLembar: 'Selisih nilai' }));
  };
  const input = el('input', { type: 'text', inputmode: 'numeric', id: 'batas-selisih', value: String(BATAS_AWAL), class: 'isian-kecil',
    'aria-label': 'Batas selisih nilai', oninput: (e) => gambarSelisih(e.target.value) });
  gambarSelisih(String(BATAS_AWAL));

  // --- ranking
  const rank = rankingPerBidang(tim);
  const calonPerId = new Map(tim.map((t) => [t.id, t.calonAkun]));
  const barisRank = (kode) => (rank[kode] || []).map((r) => ({ ...r, calon: calonPerId.get(r.id) ? '✓' : '' }));
  const kodeAda = Object.keys(rank);
  const wadahRank = el('div', { id: 'tabel-ranking' });
  const gambarRank = (kode) => isi(wadahRank, tabel(KOLOM_RANKING, barisRank(kode)));
  const pilih = el('select', { id: 'pilih-bidang', 'aria-label': 'Pilih bidang', onchange: (e) => gambarRank(e.target.value) },
    kodeAda.map((k) => el('option', { value: k }, NAMA_BIDANG[k])));
  if (kodeAda.length) gambarRank(kodeAda[0]);
  const unduhRank = el('button', { class: 'tombol kecil', type: 'button',
    onclick: () => unduhExcel('ranking-per-bidang', kodeAda.map((k) => ({ nama: `PKM-${k}`, kolom: KOLOM_RANKING, baris: barisRank(k) }))) },
  'Unduh Excel (semua bidang)');

  isi(wadah,
    judulHalaman('Review dan ranking', 'Progres penilaian dosen, selisih nilai antar-reviewer, dan ranking per bidang.'),
    el('div', { class: 'kartu-baris' },
      kartu('Tugas review', tugas, `${fmt(p.dosen.length)} dosen penalaran`, { ikon: 'review' }),
      kartu('Sudah dinilai', sudah, tugas ? `${fmt(Math.round((sudah / tugas) * 1000) / 10)}% dari tugas` : null, { ikon: 'nilai' }),
      kartu('Belum dinilai', tugas - sudah, `${fmt(p.dosen.reduce((n, d) => n + d.belumUnggah, 0))} karena proposal belum diunggah`, { ikon: 'unggah' }),
      kartu('Tim tanpa reviewer', p.tanpaReviewer, 'Tim bersih yang belum punya reviewer dosen', { ikon: 'orang' })),
    el('h3', {}, 'Progres per dosen'),
    grafik(opsiProgres(p.dosen), { namaUnduh: 'progres-review-dosen', label: 'Progres review per dosen', tinggi: Math.max(280, p.dosen.length * 22 + 80) }),
    tabel([
      { kunci: 'nama', label: 'Dosen' }, { kunci: 'tugas', label: 'Tugas' }, { kunci: 'sudah', label: 'Sudah' },
      { kunci: 'belum', label: 'Belum' }, { kunci: 'belumUnggah', label: 'Belum unggah' }, { kunci: 'persen', label: '% selesai' },
    ], p.dosen, { namaUnduh: 'progres-review-dosen', namaLembar: 'Progres dosen' }),
    el('h3', {}, 'Proposal belum dinilai'),
    el('div', { id: 'tabel-belum-dinilai' }, tabel([
      { kunci: 'id', label: 'ID Tim', ringkas: true }, { kunci: 'judul', label: 'Judul' }, { kunci: 'bidangNama', label: 'Bidang' },
      { kunci: 'statusUpload', label: 'Status upload' }, { kunci: 'reviewer', label: 'Reviewer' }, { kunci: 'sudahMenilai', label: 'Sudah menilai' },
    ], belumDinilai(tim).map((t) => ({ ...t, bidangNama: NAMA_BIDANG[t.bidang] || 'Tidak dikenal' })),
    { namaUnduh: 'proposal-belum-dinilai', namaLembar: 'Belum dinilai' })),
    el('h3', {}, 'Selisih nilai antar-reviewer'),
    el('label', { class: 'baris-isian' }, 'Tampilkan tim dengan selisih lebih dari ', input, ' poin'),
    pesanBatas,
    wadahSelisih,
    el('h3', {}, 'Ranking per bidang'),
    kodeAda.length
      ? el('div', { class: 'baris-isian' }, el('label', {}, 'Bidang: ', pilih), unduhRank)
      : el('p', { class: 'kosong' }, 'Belum ada tim yang bernilai.'),
    wadahRank);
}
