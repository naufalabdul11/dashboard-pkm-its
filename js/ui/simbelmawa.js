// Halaman "Simbelmawa": progres unggah usulan per bidang terhadap tenggat, tim tertinggal, dan pelaporan.
import { ambil, setelTenggat } from '../state.js';
import { ringkasUsulan, ringkasPelaporan, sisaWaktu } from '../core/simbelmawa.js';
import { departemenDariProdi, departemenDariNrp } from '../core/rujukan.js';
import { BIDANG } from '../core/bidang.js';
import { TIDAK_DIKENAL } from '../core/agregasi.js';
import { el, kartu, tabel, grafik, ajakan, isi } from './komponen.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const urutBidang = (kode) => { const i = BIDANG.findIndex((b) => b.kode === kode); return i < 0 ? 99 : i; };
const departemen = (x) => departemenDariProdi(x.prodi)?.departemen ?? departemenDariNrp(x.nim)?.departemen ?? TIDAK_DIKENAL;
const TAHAP = [['total', 'Terdaftar'], ['isian', 'Isian lengkap'], ['submit', 'Submit'], ['validasiDosen', 'Disetujui dosen'], ['validasiPimpinan', 'Disetujui pimpinan']];
const WARNA = ['#cfd6e3', '#3d8fe6', '#1d6fd1', '#0a7a6f', '#013880'];

function teksSisa(s) {
  const w = sisaWaktu(s.tenggat);
  if (!w) return null;
  return w.lewat ? 'Tenggat terlewat' : `${w.hari} hari ${w.jam} jam`;
}

export function render(wadah) {
  const s = ambil();
  const usulan = s.simbelmawa?.usulan || [];
  const pelaporan = s.simbelmawa?.pelaporan || [];
  if (!usulan.length && !pelaporan.length) {
    isi(wadah, el('h2', {}, 'Simbelmawa'),
      ajakan('Salin tabel daftar usulan (per bidang) atau halaman pelaporan dari Simbelmawa, lalu tempel di halaman Unggah Data.', '#unggah', 'Buka halaman Unggah Data →'));
    return;
  }
  const inputTenggat = el('input', { type: 'datetime-local', id: 'tenggat', value: s.tenggat || '', class: 'isian-kecil', 'aria-label': 'Tenggat unggah',
    onchange: (e) => { setelTenggat(e.target.value); render(wadah); } });
  const bagian = [el('h2', {}, 'Simbelmawa'), el('div', { class: 'baris-isian' }, el('label', {}, 'Tenggat unggah: ', inputTenggat))];

  if (usulan.length) {
    const r = ringkasUsulan(usulan);
    const jumlah = (k) => Object.values(r.perBidang).reduce((n, b) => n + b[k], 0);
    const kode = Object.keys(r.perBidang).sort((a, b) => urutBidang(a) - urutBidang(b));
    const barisBidang = kode.map((k) => ({ bidang: NAMA_BIDANG[k] || TIDAK_DIKENAL, ...r.perBidang[k] }));
    bagian.push(
      el('div', { class: 'kartu-baris' },
        kartu('Terdaftar', r.total, 'Tim di daftar usulan'),
        kartu('Isian lengkap', jumlah('isian')),
        kartu('Submit', jumlah('submit')),
        kartu('Disetujui dosen', jumlah('validasiDosen')),
        kartu('Disetujui pimpinan', jumlah('validasiPimpinan')),
        kartu('Sisa waktu', teksSisa(s), s.tenggat ? null : 'Isi tenggat di atas')),
      el('h3', {}, 'Progres per bidang'),
      grafik({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 },
        grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
        xAxis: { type: 'category', data: kode.map((k) => k) }, yAxis: { type: 'value', minInterval: 1 },
        series: TAHAP.map(([k, label], i) => ({ name: label, type: 'bar', data: kode.map((b) => r.perBidang[b][k]), itemStyle: { color: WARNA[i] } })),
      }, { namaUnduh: 'progres-simbelmawa-per-bidang', label: 'Progres unggah per bidang', tinggi: 340 }),
      tabel([{ kunci: 'bidang', label: 'Bidang' }, ...TAHAP.map(([k, label]) => ({ kunci: k, label }))], barisBidang,
        { namaUnduh: 'progres-simbelmawa-per-bidang', namaLembar: 'Per bidang' }),
      el('h3', {}, `Tim tertinggal (${r.tertinggal.length})`),
      el('div', { id: 'tabel-tertinggal' }, tabel([
        { kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' },
        { kunci: 'departemen', label: 'Departemen' }, { kunci: 'tahap', label: 'Tahap terakhir' }, { kunci: 'kekurangan', label: 'Kekurangan' },
      ], r.tertinggal.map((u) => ({ ...u, bidang: NAMA_BIDANG[u.bidang] || TIDAK_DIKENAL, departemen: departemen(u), kekurangan: u.kekurangan.join('; ') })),
      { namaUnduh: 'tim-tertinggal-simbelmawa', namaLembar: 'Tim tertinggal' })),
    );
  }

  if (pelaporan.length) {
    const p = ringkasPelaporan(pelaporan);
    const kode = Object.keys(p.perBidang).sort((a, b) => urutBidang(a) - urutBidang(b));
    bagian.push(
      el('h3', {}, 'Pelaporan'),
      el('div', { class: 'kartu-baris' }, kartu('Laporan terdaftar', p.total), kartu('Disetujui dosen pendamping', p.disetujui), kartu('Belum disetujui', p.belum)),
      tabel([{ kunci: 'bidang', label: 'Bidang' }, { kunci: 'total', label: 'Tim' }, { kunci: 'disetujui', label: 'Disetujui' }],
        kode.map((k) => ({ bidang: NAMA_BIDANG[k] || TIDAK_DIKENAL, ...p.perBidang[k] })), { namaUnduh: 'pelaporan-per-bidang', namaLembar: 'Pelaporan' }),
      el('h3', {}, 'Laporan belum disetujui'),
      el('div', { id: 'tabel-pelaporan-belum' }, tabel([
        { kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' },
        { kunci: 'departemen', label: 'Departemen' }, { kunci: 'validasiDosen', label: 'Validasi dosen pendamping' },
      ], pelaporan.filter((l) => !/^disetujui$/i.test(l.validasiDosen)).map((l) => ({ ...l, bidang: NAMA_BIDANG[l.bidang] || TIDAK_DIKENAL, departemen: departemen(l) })),
      { namaUnduh: 'laporan-belum-disetujui', namaLembar: 'Belum disetujui' })),
    );
  }
  isi(wadah, bagian);
}
