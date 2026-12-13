// Halaman "Pendanaan & PIMNAS": posisi PT kita di pengumuman Kemdiktisaintek dan daftar tim PT kita.
import { ambil, setelKodePT } from '../state.js';
import { hasilAkhir, rincianHasil, TIDAK_DIKENAL } from '../core/agregasi.js';
import { departemenDariNrp, namaFakultas } from '../core/rujukan.js';
import { peringkatPT } from '../core/peringkat.js';
import { BIDANG } from '../core/bidang.js';
import { el, kartu, tabel, grafik, ajakan, isi, judulHalaman, WARNA } from './komponen.js';
import { turunan, judulPT } from './turunan.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const SUMBER = [
  { kunci: 'didanai', pdf: 'pendanaan', label: 'Skema pendanaan', status: 'Didanai' },
  { kunci: 'insentif', pdf: 'insentif', label: 'Skema insentif', status: 'Insentif' },
  { kunci: 'pimnas', pdf: 'pimnas', label: 'Peserta PIMNAS', status: 'PIMNAS' },
];
const CARA = { nim: 'NIM ketua', 'nim-anggota': 'NIM anggota (ketua berganti)', 'judul+bidang': 'Judul + bidang', judul: 'Judul', 'ketua+bidang': 'Ketua + bidang' };
const rp = (n) => `Rp${n.toLocaleString('id-ID')}`;

function opsiTeratas(teratas, kodePT) {
  const urut = [...teratas].reverse();
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 8, right: 32, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', minInterval: 1 },
    yAxis: { type: 'category', data: urut.map((r) => `#${r.peringkat} ${r.nama}`), axisLabel: { width: 260, overflow: 'truncate' } },
    series: [{
      type: 'bar', label: { show: true, position: 'right' },
      data: urut.map((r) => ({ value: r.total, itemStyle: { color: r.kodePT === kodePT ? WARNA.emas : WARNA.kesatria } })),
    }],
  };
}

export function render(wadah) {
  const s = ambil();
  const ada = SUMBER.filter((x) => s[x.pdf]);
  if (!ada.length) {
    isi(wadah, judulHalaman('Pendanaan nasional', 'Posisi perguruan tinggi kita di pengumuman pendanaan, insentif, dan PIMNAS.'),
      ajakan('Unggah PDF pengumuman skema pendanaan, skema insentif, dan/atau peserta PIMNAS dari Kemdiktisaintek.', '#unggah', 'Buka halaman Unggah Data'));
    return;
  }
  const kode = s.kodePT;
  const namaPT = ada.map((x) => s[x.pdf].rekap.find((r) => r.kodePT === kode)?.nama).find(Boolean);
  // PDF lama tanpa judulSemua: daftar tim terikat kode PT saat diunggah
  const basi = ada.filter((x) => !s[x.pdf].judulSemua && s[x.pdf].kodePT !== kode).map((x) => x.label);
  const hasil = hasilAkhir(s);
  const nilai = Object.fromEntries(hasil.map((h) => [h.kunci, h]));
  const per = Object.fromEntries(ada.map((x) => [x.kunci, peringkatPT(s[x.pdf].rekap, kode)]));
  const { tim, hasil: cocok } = turunan(s);
  const perId = new Map(tim.map((t) => [t.id, t]));

  // --- kode PT
  const input = el('input', { type: 'text', id: 'kode-pt', value: kode, class: 'isian-kecil', inputmode: 'numeric', 'aria-label': 'Kode PT',
    onchange: (e) => { setelKodePT(e.target.value); render(wadah); } });

  // --- peringkat per bidang
  const barisPeringkat = ada.flatMap((x) => Object.entries(per[x.kunci].perBidang).map(([b, p]) => ({
    sumber: x.label, bidang: NAMA_BIDANG[b] || b, nilai: p.nilai, peringkat: p.peringkat ?? '—', dari: p.dari,
  })));

  // --- tim PT kita
  const barisTim = ada.flatMap((x) => {
    const c = cocok[x.kunci];
    if (!c) {
      return judulPT(s, x.pdf).map((j) => ({ status: x.status, bidang: NAMA_BIDANG[j.bidang] || '', judul: j.judul, ketua: j.ketua,
        departemen: departemenDariNrp(j.nim)?.departemen ?? TIDAK_DIKENAL, cara: 'Data Tim belum diunggah' }));
    }
    return [
      ...c.cocok.map((m) => ({ status: x.status, bidang: NAMA_BIDANG[m.item.bidang] || '', judul: m.item.judul, ketua: m.item.ketua,
        departemen: departemenDariNrp(m.item.nim)?.departemen ?? perId.get(m.tim.id)?.departemen ?? TIDAK_DIKENAL, cara: CARA[m.cara] })),
      ...c.takCocok.map((j) => ({ status: x.status, bidang: NAMA_BIDANG[j.bidang] || '', judul: j.judul, ketua: j.ketua,
        departemen: departemenDariNrp(j.nim)?.departemen ?? TIDAK_DIKENAL, cara: 'Tidak cocok dengan tim Liga' })),
    ];
  });
  const takCocok = barisTim.filter((r) => r.cara === 'Tidak cocok dengan tim Liga').length;

  // --- rincian per departemen / fakultas
  // per departemen/fakultas ketua saat pengumuman (dari NIM di PDF), termasuk judul yang tidak cocok dengan tim Liga
  const hasilSemua = Object.fromEntries(ada.map((x) => [x.kunci, cocok[x.kunci] || { cocok: [], takCocok: judulPT(s, x.pdf) }]));
  const rinci = (k) => rincianHasil(hasilSemua, perId, k).map((r) => (k === 'fakultas' ? { ...r, nama: namaFakultas(r.nama) } : r));
  const KOLOM_RINCI = (label) => [{ kunci: 'nama', label }, { kunci: 'didanai', label: 'Didanai' }, { kunci: 'insentif', label: 'Insentif' }, { kunci: 'pimnas', label: 'PIMNAS' }];

  isi(wadah,
    judulHalaman('Pendanaan nasional', 'Posisi perguruan tinggi kita di pengumuman pendanaan, insentif, dan PIMNAS.'),
    el('div', { class: 'baris-isian' }, el('label', {}, 'Kode PT: ', input),
      el('span', {}, namaPT ? namaPT : `Kode ${kode} tidak ditemukan di PDF yang diunggah.`)),
    basi.length ? el('ul', { class: 'pesan' }, el('li', { class: 'peringatan' },
      `Daftar tim pada ${basi.join(', ')} dibaca untuk kode PT lain. Unggah ulang PDF-nya agar daftar tim mengikuti kode ${kode}.`)) : null,
    el('div', { class: 'kartu-baris' },
      kartu('Didanai (skema pendanaan)', nilai.didanai.nilai, nilai.didanai.dana ? rp(nilai.didanai.dana) : s.pendanaan ? null : 'PDF belum diunggah', { ikon: 'dana' }),
      kartu('Insentif (AI/GFT)', nilai.insentif.nilai, nilai.insentif.dana ? rp(nilai.insentif.dana) : s.insentif ? null : 'PDF belum diunggah', { ikon: 'dana' }),
      kartu('Peserta PIMNAS', nilai.pimnas.nilai, s.pimnas ? null : 'PDF belum diunggah', { ikon: 'pimnas', kelas: nilai.pimnas.nilai > 0 ? 'emas' : '' }),
      kartu('Peringkat pendanaan', per.didanai?.total.peringkat ?? null,
        per.didanai ? `dari ${per.didanai.total.dari.toLocaleString('id-ID')} PT peraih pendanaan` : 'PDF pendanaan belum diunggah')),
    el('h3', {}, 'Peringkat per bidang'),
    tabel([{ kunci: 'sumber', label: 'Pengumuman' }, { kunci: 'bidang', label: 'Bidang' }, { kunci: 'nilai', label: 'Judul PT kita' },
      { kunci: 'peringkat', label: 'Peringkat' }, { kunci: 'dari', label: 'Dari (PT)' }], barisPeringkat,
    { namaUnduh: 'peringkat-per-bidang', namaLembar: 'Peringkat per bidang' }),
    ada.map((x) => [
      el('h3', {}, `10 besar perguruan tinggi — ${x.label}`),
      grafik(opsiTeratas(per[x.kunci].teratas, kode), { namaUnduh: `10-besar-${x.pdf}`, label: `10 besar ${x.label}`, tinggi: 360 }),
    ]),
    el('h3', {}, 'Tim PT kita'),
    takCocok ? el('p', { class: 'catatan' }, `${takCocok} judul tidak cocok dengan tim Liga (judul/ketua berubah atau tim tidak ikut Liga).`) : null,
    el('div', { id: 'tabel-tim-kita' }, tabel([
      { kunci: 'status', label: 'Status' }, { kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' },
      { kunci: 'ketua', label: 'Ketua' }, { kunci: 'departemen', label: 'Departemen' }, { kunci: 'cara', label: 'Dicocokkan lewat' },
    ], barisTim, { namaUnduh: 'tim-pt-kita-pendanaan-pimnas', namaLembar: 'Tim PT kita' })),
    [
      el('h3', {}, 'Per departemen (ketua saat pengumuman)'),
      tabel(KOLOM_RINCI('Departemen'), rinci('departemen'), { namaUnduh: 'hasil-per-departemen', namaLembar: 'Per departemen' }),
      el('h3', {}, 'Per fakultas'),
      tabel(KOLOM_RINCI('Fakultas'), rinci('fakultas'), { namaUnduh: 'hasil-per-fakultas', namaLembar: 'Per fakultas' }),
    ]);
}
