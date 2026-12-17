// Halaman "Pendanaan & PIMNAS": posisi PT kita di pengumuman Kemdiktisaintek dan daftar tim PT kita.
import { ambil, setelKodePT } from '../state.js';
import { hasilAkhir, rincianHasil, TIDAK_DIKENAL } from '../core/agregasi.js';
import { departemenDariNrp, namaFakultas } from '../core/rujukan.js';
import { peringkatPT } from '../core/peringkat.js';
import { BIDANG } from '../core/bidang.js';
import { el, kartu, tabel, grafik, ajakan, isi, judulHalaman, WARNA } from './komponen.js';
import { turunan, judulPT } from './turunan.js';
import { logoPT, inisialPT } from './logo.js';
import { daftarPTPengumuman, judulPerPT, bandingPT } from '../core/strategi.js';
import { normTeks } from '../core/teks.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const SUMBER = [
  { kunci: 'didanai', pdf: 'pendanaan', label: 'Skema pendanaan', status: 'Didanai' },
  { kunci: 'insentif', pdf: 'insentif', label: 'Skema insentif', status: 'Insentif' },
  { kunci: 'pimnas', pdf: 'pimnas', label: 'Peserta PIMNAS', status: 'PIMNAS' },
];
const CARA = { nim: 'NIM ketua', 'nim-anggota': 'NIM anggota (ketua berganti)', 'judul+bidang': 'Judul + bidang', judul: 'Judul', 'ketua+bidang': 'Ketua + bidang' };
const rp = (n) => `Rp${n.toLocaleString('id-ID')}`;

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

/** Bagian strategi: pilih PT lain, lihat judul tim per jenis/bidang, dan bandingkan per bidang dengan PT kita. */
function bagianStrategi(s) {
  const daftar = daftarPTPengumuman(s).filter((p) => p.kodePT !== s.kodePT);
  const nilaiOpsi = (p) => `${p.kodePT} — ${p.nama}`;
  let pilih = { kode: '', jenis: '' };
  const hasil = el('div', {});
  const NAMA_JENIS = { pendanaan: 'Didanai', insentif: 'Insentif', pimnas: 'PIMNAS' };
  const segarkan = () => {
    if (!pilih.kode) { hasil.replaceChildren(el('p', { class: 'kecil' }, 'Pilih perguruan tinggi untuk melihat judul tim dan perbandingannya dengan PT kita.')); return; }
    const nama = daftar.find((p) => p.kodePT === pilih.kode)?.nama || pilih.kode;
    const judul = judulPerPT(s, { kodePT: pilih.kode, jenis: pilih.jenis || undefined });
    const b = bandingPT(s, s.kodePT, pilih.kode);
    hasil.replaceChildren(
      el('h3', {}, `Per bidang: PT kita vs ${nama}`),
      el('div', { id: 'strategi-banding' }, tabel([{ kunci: 'bidang', label: 'Bidang' },
        ...['pendanaan', 'insentif', 'pimnas'].flatMap((j) => [{ kunci: `a_${j}`, label: `${NAMA_JENIS[j]} (kita)` }, { kunci: `b_${j}`, label: `${NAMA_JENIS[j]} (${nama})` }])],
      b.map((x) => ({ bidang: NAMA_BIDANG[x.bidang] || x.bidang, ...Object.fromEntries(['pendanaan', 'insentif', 'pimnas'].flatMap((j) => [[`a_${j}`, x.a[j]], [`b_${j}`, x.b[j]]])) })),
      { namaUnduh: `banding-${pilih.kode}` })),
      el('h3', {}, `Judul tim ${nama}`),
      el('div', { id: 'strategi-judul' }, tabel([{ kunci: 'jenis', label: 'Pengumuman' }, { kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' }],
        judul.map((x) => ({ ...x, jenis: NAMA_JENIS[x.jenis], bidang: NAMA_BIDANG[x.bidang] || x.bidang || '—' })), { namaUnduh: `judul-${pilih.kode}` })),
      judul.length ? null : el('p', { class: 'kecil' }, 'Daftar judul PT ini tidak ada di PDF yang dimuat (unggah PDF dengan lampiran daftar judul).'));
  };
  segarkan();
  return el('section', { class: 'panel bagian' },
    el('h2', {}, 'Strategi: lihat perguruan tinggi lain'),
    el('p', { class: 'catatan' }, 'Dari PDF pengumuman publik. NIM mahasiswa tidak ditampilkan.'),
    el('datalist', { id: 'strategi-daftar' }, daftar.map((p) => el('option', { value: nilaiOpsi(p) }))),
    el('div', { class: 'baris-saring' },
      el('label', { class: 'isian-saring', for: 'strategi-pt' }, 'Perguruan tinggi ',
        el('input', { id: 'strategi-pt', list: 'strategi-daftar', placeholder: 'Ketik nama atau kode PT', onchange: (e) => {
          const t = normTeks(e.target.value);
          const kode = (t.match(/^\d{6}/) || [])[0] || daftar.find((p) => p.nama.toLowerCase() === t.toLowerCase())?.kodePT || '';
          pilih = { ...pilih, kode }; segarkan();
        } })),
      el('label', { class: 'isian-saring', for: 'strategi-jenis' }, 'Pengumuman ',
        el('select', { id: 'strategi-jenis', onchange: (e) => { pilih = { ...pilih, jenis: e.target.value }; segarkan(); } },
          el('option', { value: '' }, 'Semua'), ['pendanaan', 'insentif', 'pimnas'].filter((j) => s[j]).map((j) => el('option', { value: j }, NAMA_JENIS[j]))))),
    hasil);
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
      grafik(opsiTeratas(per[x.kunci].teratas, kode), { namaUnduh: `10-besar-${x.pdf}`, label: `10 besar ${x.label}`, tinggi: 400 }),
      el('p', { class: 'kecil' }, per[x.kunci].teratas.map((r) => `${inisialPT(r.nama)} = ${r.nama}`).join('; ')),
    ]),
    bagianStrategi(s),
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
