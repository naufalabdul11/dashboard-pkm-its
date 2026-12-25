// Halaman Ringkasan: kartu angka utama dan funnel.
import { ambil } from '../state.js';
import { hitungFunnel, hasilAkhir } from '../core/agregasi.js';
import { el, kartu, grafik, ajakan, isi, bagian, judulHalaman, WARNA } from './komponen.js';
import { turunan, timReview, akunSimbelmawa, tahapPerjalanan, tahunDataset } from './turunan.js';
import { ikon } from './ikon.js';
import { cetakRingkasan } from './cetak.js';
import { muatContoh } from './contoh.js';

const BIRU = [WARNA.zirah, WARNA.kesatria, '#3D78D0', WARNA.kesatriaMuda, '#5A8BD6', WARNA.zirah];
const rp = (n) => `Rp${n.toLocaleString('id-ID')}`;
const ABU = WARNA.garis;
const NS = 'http://www.w3.org/2000/svg';

/** Perisai tahap (bentuk perisai lambang KSN). */
function perisai() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 46 56'); svg.setAttribute('class', 'perisai'); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M23 2 4 9v15c0 14 8.5 25 19 30 10.5-5 19-16 19-30V9z');
  svg.append(p);
  return svg;
}

/** Pita "Perjalanan PKM": lima perisai, garis terisi sampai tahap terakhir yang datanya ada. */
function pitaPerjalanan(s) {
  const t = tahapPerjalanan(s);
  const terakhir = t.reduce((n, x, i) => (x.angka !== null ? i : n), -1);
  const isiJalur = el('span', { class: 'isi-jalur', 'aria-hidden': 'true' });
  isiJalur.style.width = `${terakhir <= 0 ? 0 : (terakhir / (t.length - 1)) * 80}%`;
  return el('section', { class: 'perjalanan', 'aria-label': `Perjalanan PKM ${tahunDataset(s)}` },
    el('h2', {}, `Perjalanan PKM ${tahunDataset(s)}`),
    el('div', { class: 'jalur' }, isiJalur, t.map((x) => el('div', { class: `tahap${x.angka === null ? ' belum' : ''}${x.puncak ? ' puncak' : ''}` },
      perisai(), el('div', { class: 'angka' }, x.angka === null ? '—' : x.angka.toLocaleString('id-ID')),
      el('div', { class: 'nama' }, x.nama), el('div', { class: 'ket' }, x.ket)))));
}
const fmt = (n) => n.toLocaleString('id-ID');

/** Tombol muat data contoh, dengan keadaan memuat dan gagal. */
function tombolContoh() {
  return el('button', { id: 'tombol-contoh', class: 'tombol', type: 'button',
    onclick: async (e) => {
      const b = e.target;
      b.disabled = true; b.textContent = 'Memuat data contoh…';
      let ok = false;
      try { ok = await muatContoh(); } catch (err) { console.error(err); }
      if (!ok && b.isConnected) { b.disabled = false; b.textContent = 'Muat data contoh (gagal atau dibatalkan — coba lagi)'; }
    } }, 'Muat data contoh');
}

export function render(wadah) {
  const s = ambil();
  if (!s.dataTim && !s.calonAkun && !s.pendanaan && !s.insentif && !s.pimnas && !s.simbelmawa) {
    const pilihan = (namaIkon, judul, teks, tombol) => el('section', { class: 'pilihan' }, ikon(namaIkon), el('h2', {}, judul), el('p', {}, teks), tombol);
    isi(wadah, judulHalaman('Selamat datang di Dashboard PKM ITS', 'Data Program Kreativitas Mahasiswa, dari Liga PKM ITS sampai PIMNAS. Mau mulai dari mana?'),
      el('div', { class: 'pilihan-baris' },
        pilihan('pimnas', 'PKM ITS dalam Angka', 'Tim didanai, insentif, PIMNAS, dan medali ITS dari tahun ke tahun.', el('a', { class: 'tombol', href: 'publik.html' }, 'Lihat PKM ITS')),
        pilihan('banding', 'PKM Nasional dalam Angka', 'Peringkat dan klasemen medali seluruh perguruan tinggi, 2018–2026.', el('a', { class: 'tombol', href: 'nasional.html' }, 'Lihat PKM Nasional')),
        pilihan('ringkasan', 'Coba dashboard', 'Jelajahi semua fitur dengan data sintetis: nama, NRP, dan judul buatan.', tombolContoh())),
      el('h2', { class: 'judul-pengurus' }, 'Untuk pengurus KSN'),
      ajakan('Mulai dengan mengunggah Data Tim dari SIM Puspresnas. Semua pengolahan terjadi di browser Anda.', '#unggah', 'Buka halaman Unggah Data →'));
    return;
  }
  const f = hitungFunnel({ mentah: s.dataTim?.mentah ?? null, bersih: s.dataTim?.bersih ?? null, review: timReview(s), calon: s.calonAkun?.calon ?? null, akun: akunSimbelmawa(s) });
  const [pendaftar, bersih, bernilai, min300, calon, akun] = f.map((x) => x.nilai);
  const hasil = hasilAkhir(s);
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
  const tombolCetak = el('button', { id: 'tombol-cetak', class: 'tombol garis', type: 'button', title: 'Dibuka di dialog cetak: pilih "Simpan sebagai PDF"', onclick: () => cetakRingkasan(ambil()) },
    ikon('cetak'), 'Unduh ringkasan PDF');
  isi(wadah,
    judulHalaman(`Ringkasan PKM ${tahunDataset(s)}`, 'Dari pendaftar Liga PKM ITS sampai peserta PIMNAS.', tombolCetak),
    pitaPerjalanan(s),
    el('div', { class: 'kartu-baris' },
      kartu('Pendaftar', pendaftar, s.dataTim ? `Ekspor: ${s.dataTim.berkas}` : 'Data Tim belum diunggah', { ikon: 'orang' }),
      kartu('Setelah pembersihan', bersih, s.dataTim ? `${fmt(pendaftar - bersih)} entri dibuang` : null, { ikon: 'saring' }),
      kartu('Bernilai', bernilai, bernilai === null ? tanpaReview : 'Nilai rata-rata > 0', { ikon: 'nilai' }),
      kartu('Nilai ≥ 300', min300, min300 === null ? tanpaReview : persen === null ? 'Belum ada tim yang bernilai' : `${persen.toLocaleString('id-ID')}% dari yang bernilai`, { ikon: 'liga' }),
      kartu('Calon akun Simbelmawa', calon, calon === null ? 'Pengumuman calon akun belum diunggah'
        : cocok ? `${fmt(cocok.cocok.length)} cocok dengan Data Tim` : 'Unggah Data Tim untuk mencocokkan', { ikon: 'review' }),
      kartu('Akun Simbelmawa', akun, akun === null ? 'Tempel daftar usulan dari Simbelmawa' : 'Tim terdaftar di Simbelmawa', { ikon: 'simbel' })),
    bagian('Hasil akhir', 'pimnas',
      el('p', { class: 'catatan' }, 'Didanai, insentif, dan PIMNAS ditampilkan terpisah: insentif tidak berasal dari tim didanai, dan peserta PIMNAS bisa berasal dari keduanya.'),
      el('div', { class: 'kartu-baris', id: 'kartu-hasil' },
        hasil.map((h) => kartu(h.label, h.nilai, h.nilai === null ? 'PDF pengumuman belum diunggah' : h.dana ? rp(h.dana) : null,
          { ikon: h.kunci === 'pimnas' ? 'pimnas' : 'dana', kelas: h.kunci === 'pimnas' && h.nilai > 0 ? 'emas' : '' })))),
    bagian('Funnel lengkap Liga PKM', 'ringkasan', grafik(opsi, { namaUnduh: 'funnel-liga-pkm', label: 'Funnel tahap Liga PKM', tinggi: 360 })),
    hasil.some((h) => h.nilai !== null) ? bagian('Tim didanai, insentif, dan PIMNAS', 'pimnas', grafik({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 8, right: 24, top: 16, bottom: 8, containLabel: true },
      xAxis: { type: 'category', data: hasil.map((h) => h.label) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [{ type: 'bar', data: hasil.map((h, i) => ({ value: h.nilai ?? 0, itemStyle: { color: [WARNA.kesatria, WARNA.zirah, WARNA.emas][i] } })), label: { show: true, position: 'top' } }],
    }, { namaUnduh: 'hasil-akhir-pkm', label: 'Grafik hasil akhir', tinggi: 300 })) : null);
}
