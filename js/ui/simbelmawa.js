// Halaman "Simbelmawa": progres unggah usulan per bidang terhadap tenggat, tim tertinggal, dan pelaporan.
import { ambil, setelTenggat } from '../state.js';
import { ringkasUsulan, ringkasPelaporan, sisaWaktu } from '../core/simbelmawa.js';
import { departemenDariProdi, departemenDariNrp } from '../core/rujukan.js';
import { BIDANG } from '../core/bidang.js';
import { TIDAK_DIKENAL } from '../core/agregasi.js';
import { el, kartu, tabel, grafik, ajakan, isi, judulHalaman } from './komponen.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const urutBidang = (kode) => { const i = BIDANG.findIndex((b) => b.kode === kode); return i < 0 ? 99 : i; };
const departemen = (x) => departemenDariProdi(x.prodi)?.departemen ?? departemenDariNrp(x.nim)?.departemen ?? TIDAK_DIKENAL;
const TAHAP = [['total', 'Terdaftar'], ['isian', 'Isian lengkap'], ['submit', 'Submit'], ['validasiDosen', 'Disetujui dosen'], ['validasiPimpinan', 'Disetujui pimpinan']];
const WARNA_TAHAP = ['#C9D4E4', '#7FA6DE', '#3D78D0', '#1F5FBF', '#0C2D5E'];

function teksSisa(s) {
  const w = sisaWaktu(s.tenggat);
  if (!w) return null;
  return w.lewat ? 'Tenggat terlewat' : `${w.hari} hari ${w.jam} jam`;
}

let batasCapaian = 50;

/** Tim dengan capaian di bawah batas (bisa diubah) dan rekap per departemen ketua. */
function pemantauanPelaksanaan(pelaksanaan) {
  const daftar = el('div', {});
  const pesan = el('p', { id: 'pesan-batas-capaian', class: 'kecil', role: 'status' });
  const gambar = () => {
    const rendah = pelaksanaan.filter((x) => (x.capaian ?? 0) < batasCapaian).sort((a, b) => (a.capaian ?? 0) - (b.capaian ?? 0));
    daftar.replaceChildren(el('p', { class: 'kecil' }, `${rendah.length} dari ${pelaksanaan.length} tim di bawah ${batasCapaian}%.`),
      el('div', { id: 'tabel-capaian-rendah' }, tabel([{ kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' }, { kunci: 'departemen', label: 'Departemen' },
        { kunci: 'capaian', label: 'Capaian (%)' }, { kunci: 'sisaDana', label: 'Sisa dana (Rp)' }],
      rendah.map((x) => ({ ...x, departemen: departemen(x) })), { namaUnduh: `capaian-di-bawah-${batasCapaian}`, namaLembar: 'Capaian rendah' })));
  };
  const per = new Map();
  for (const x of pelaksanaan) {
    const d = departemen(x);
    if (!per.has(d)) per.set(d, { departemen: d, tim: 0, total: 0, sisaDana: 0 });
    const r = per.get(d);
    r.tim++; r.total += x.capaian ?? 0; r.sisaDana += x.sisaDana ?? 0;
  }
  const rekap = [...per.values()].map((r) => ({ ...r, rata: Math.round((r.total / r.tim) * 10) / 10 })).sort((a, b) => a.rata - b.rata || b.tim - a.tim);
  gambar();
  return el('div', {},
    el('h3', {}, 'Pemantauan capaian'),
    el('div', { class: 'baris-isian' },
      el('label', { for: 'batas-capaian' }, 'Tandai tim dengan capaian di bawah (%): '),
      el('input', { id: 'batas-capaian', type: 'text', inputmode: 'numeric', class: 'isian-kecil', value: String(batasCapaian),
        onchange: (e) => {
          const t = String(e.target.value).trim();
          const n = /^\d{1,3}$/.test(t) ? Number(t) : NaN;
          if (!(n >= 0 && n <= 100)) { pesan.textContent = 'Isi bilangan bulat 0–100.'; return; }
          pesan.textContent = '';
          batasCapaian = n;
          gambar();
        } }), pesan),
    daftar,
    el('h3', {}, 'Pelaksanaan per departemen ketua'),
    el('div', { id: 'tabel-pelaksanaan-dept' }, tabel([{ kunci: 'departemen', label: 'Departemen' }, { kunci: 'tim', label: 'Tim' }, { kunci: 'rata', label: 'Rata-rata capaian (%)' },
      { kunci: 'sisaDana', label: 'Total sisa dana (Rp)' }], rekap, { namaUnduh: 'pelaksanaan-per-departemen' })));
}

export function render(wadah) {
  const s = ambil();
  const usulan = s.simbelmawa?.usulan || [];
  const pelaporan = s.simbelmawa?.pelaporan || [];
  const rekap = s.simbelmawa?.rekapTahapan || [];
  const pelaksanaan = s.simbelmawa?.pelaksanaan || [];
  const pimnas = s.simbelmawa?.pimnas || [];
  if (!usulan.length && !pelaporan.length && !rekap.length && !pelaksanaan.length && !pimnas.length) {
    isi(wadah, judulHalaman('Simbelmawa', 'Progres unggah usulan, pelaksanaan, pelaporan, dan registrasi PIMNAS.'),
      ajakan('Salin tabel daftar usulan (per bidang) atau halaman pelaporan dari Simbelmawa, lalu tempel di halaman Unggah Data.', '#unggah', 'Buka halaman Unggah Data'));
    return;
  }
  const inputTenggat = el('input', { type: 'datetime-local', id: 'tenggat', value: s.tenggat || '', class: 'isian-kecil isian-waktu', 'aria-label': 'Tenggat unggah',
    onchange: (e) => { setelTenggat(e.target.value); render(wadah); } });
  const bagian = [judulHalaman('Simbelmawa', 'Progres unggah usulan, pelaksanaan, pelaporan, dan registrasi PIMNAS.'), el('div', { class: 'baris-isian' }, el('label', {}, 'Tenggat unggah: ', inputTenggat))];

  if (rekap.length) {
    const tot = (k) => rekap.reduce((n, b) => n + (b[k] ?? 0), 0);
    const urut = [...rekap].sort((a, b) => urutBidang(a.bidang) - urutBidang(b.bidang));
    bagian.push(
      el('h3', {}, 'Rekap tahapan resmi (Beranda operator)'),
      el('div', { class: 'kartu-baris' }, kartu('Usulan', tot('usulan'), null, { ikon: 'orang' }), kartu('Isian identitas', tot('isian'), null, { ikon: 'review' }), kartu('Unggah proposal', tot('unggah'), null, { ikon: 'unggah' }),
        kartu('Validasi dosen', tot('validasiDosen'), null, { ikon: 'nilai' }), kartu('Validasi pimpinan', tot('validasiPimpinan'), null, { ikon: 'penghargaan' })),
      el('div', { id: 'tabel-rekap-tahapan' }, tabel([{ kunci: 'bidang', label: 'Bidang' }, { kunci: 'usulan', label: 'Usulan' }, { kunci: 'isian', label: 'Isian identitas' },
        { kunci: 'unggah', label: 'Unggah proposal' }, { kunci: 'validasiDosen', label: 'Validasi dosen' }, { kunci: 'validasiPimpinan', label: 'Validasi pimpinan' }],
      urut.map((b) => ({ ...b, bidang: NAMA_BIDANG[b.bidang] || TIDAK_DIKENAL })), { namaUnduh: 'rekap-tahapan-simbelmawa', namaLembar: 'Rekap tahapan' })),
    );
  }

  if (usulan.length) {
    const r = ringkasUsulan(usulan);
    const jumlah = (k) => Object.values(r.perBidang).reduce((n, b) => n + b[k], 0);
    const kode = Object.keys(r.perBidang).sort((a, b) => urutBidang(a) - urutBidang(b));
    const barisBidang = kode.map((k) => ({ bidang: NAMA_BIDANG[k] || TIDAK_DIKENAL, ...r.perBidang[k] }));
    bagian.push(
      el('div', { class: 'kartu-baris' },
        kartu('Terdaftar', r.total, 'Tim di daftar usulan', { ikon: 'orang' }),
        kartu('Isian lengkap', jumlah('isian'), null, { ikon: 'review' }),
        kartu('Submit', jumlah('submit'), null, { ikon: 'unggah' }),
        kartu('Disetujui dosen', jumlah('validasiDosen'), null, { ikon: 'nilai' }),
        kartu('Disetujui pimpinan', jumlah('validasiPimpinan'), null, { ikon: 'penghargaan' }),
        kartu('Sisa waktu', teksSisa(s), s.tenggat ? null : 'Isi tenggat di atas', { ikon: 'waktu' })),
      el('h3', {}, 'Progres per bidang'),
      grafik({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 },
        grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
        xAxis: { type: 'category', data: kode.map((k) => k) }, yAxis: { type: 'value', minInterval: 1 },
        series: TAHAP.map(([k, label], i) => ({ name: label, type: 'bar', data: kode.map((b) => r.perBidang[b][k]), itemStyle: { color: WARNA_TAHAP[i] } })),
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

  if (pelaksanaan.length) {
    const rata = pelaksanaan.reduce((n, x) => n + (x.capaian ?? 0), 0) / pelaksanaan.length;
    const kurang = pelaksanaan.filter((x) => (x.capaian ?? 0) < 100);
    bagian.push(
      el('h3', {}, 'Pelaksanaan kegiatan'),
      el('div', { class: 'kartu-baris' }, kartu('Tim didanai', pelaksanaan.length, null, { ikon: 'dana' }), kartu('Rata-rata capaian', `${Math.round(rata)}%`, null, { ikon: 'banding' }),
        kartu('Capaian < 100%', kurang.length, null, { ikon: 'saring' }), kartu('Total sisa dana', `Rp${pelaksanaan.reduce((n, x) => n + (x.sisaDana ?? 0), 0).toLocaleString('id-ID')}`, null, { ikon: 'dana' })),
      el('div', { id: 'tabel-pelaksanaan' }, tabel([{ kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' },
        { kunci: 'departemen', label: 'Departemen' }, { kunci: 'capaian', label: 'Capaian (%)' }, { kunci: 'sisaDana', label: 'Sisa dana (Rp)' }, { kunci: 'waktuMenit', label: 'Waktu kegiatan (menit)' }],
      [...pelaksanaan].sort((a, b) => (a.capaian ?? 0) - (b.capaian ?? 0)).map((x) => ({ ...x, bidang: NAMA_BIDANG[x.bidang] || TIDAK_DIKENAL, departemen: departemen(x) })),
      { namaUnduh: 'pelaksanaan-kegiatan', namaLembar: 'Pelaksanaan' })),
      pemantauanPelaksanaan(pelaksanaan),
    );
  }

  if (pelaporan.length && pelaporan.some((l) => 'kemajuan' in l)) {
    const p = ringkasPelaporan(pelaporan);
    const ya = (b) => (b === null ? 'Tidak diketahui' : b ? 'Ada' : 'Belum');
    bagian.push(
      el('h3', {}, 'Pelaporan'),
      el('div', { class: 'kartu-baris' }, kartu('Tim', p.total, null, { ikon: 'orang' }), kartu('Laporan kemajuan', p.kemajuan, null, { ikon: 'review' }), kartu('Laporan akhir', p.akhir, null, { ikon: 'review' }), kartu('Belum laporan akhir', p.belum, null, { ikon: 'saring' })),
      el('h3', {}, 'Laporan belum lengkap'),
      el('div', { id: 'tabel-pelaporan-belum' }, tabel([{ kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' },
        { kunci: 'departemen', label: 'Departemen' }, { kunci: 'kemajuanT', label: 'Laporan kemajuan' }, { kunci: 'akhirT', label: 'Laporan akhir' }],
      pelaporan.filter((l) => l.kemajuan !== true || l.akhir !== true).map((l) => ({ ...l, bidang: NAMA_BIDANG[l.bidang] || TIDAK_DIKENAL, departemen: departemen(l), kemajuanT: ya(l.kemajuan), akhirT: ya(l.akhir) })),
      { namaUnduh: 'laporan-belum-lengkap', namaLembar: 'Belum lengkap' })),
    );
  } else if (pelaporan.length) {
    const p = ringkasPelaporan(pelaporan);
    const kode = Object.keys(p.perBidang).sort((a, b) => urutBidang(a) - urutBidang(b));
    bagian.push(
      el('h3', {}, 'Pelaporan'),
      el('div', { class: 'kartu-baris' }, kartu('Laporan terdaftar', p.total, null, { ikon: 'review' }), kartu('Disetujui dosen pendamping', p.disetujui, null, { ikon: 'nilai' }), kartu('Belum disetujui', p.belum, null, { ikon: 'saring' })),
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
  if (pimnas.length) {
    const hadir = pimnas.reduce((n, x) => n + (x.kehadiran ?? 0), 0);
    const anggota = pimnas.reduce((n, x) => n + (x.keanggotaan ?? 0), 0);
    bagian.push(
      el('h3', {}, 'Registrasi peserta PIMNAS'),
      el('div', { class: 'kartu-baris' }, kartu('Tim PIMNAS', pimnas.length, null, { ikon: 'pimnas' }), kartu('Mahasiswa hadir / terdaftar', `${hadir} / ${anggota}`, null, { ikon: 'orang' }),
        kartu('Tim belum lengkap hadir', pimnas.filter((x) => (x.kehadiran ?? 0) < (x.keanggotaan ?? 0)).length, null, { ikon: 'saring' })),
      el('div', { id: 'tabel-pimnas' }, tabel([{ kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' },
        { kunci: 'keanggotaan', label: 'Anggota' }, { kunci: 'kehadiran', label: 'Hadir' }, { kunci: 'pendamping', label: 'Pendamping' }],
      [...pimnas].sort((a, b) => ((a.kehadiran ?? 0) - (a.keanggotaan ?? 0)) - ((b.kehadiran ?? 0) - (b.keanggotaan ?? 0))).map((x) => ({ ...x, bidang: NAMA_BIDANG[x.bidang] || TIDAK_DIKENAL })),
      { namaUnduh: 'registrasi-pimnas', namaLembar: 'PIMNAS' })),
    );
  }
  isi(wadah, bagian);
}
