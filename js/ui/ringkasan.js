// Halaman Ringkasan: kartu angka utama dan funnel.
import { ambil } from '../state.js';
import { hitungFunnel, hasilAkhir } from '../core/agregasi.js';
import { el, kartu, grafik, ajakan, isi } from './komponen.js';
import { turunan, timReview } from './turunan.js';
import { cetakRingkasan } from './cetak.js';
import { muatContoh } from './contoh.js';

const BIRU = ['#013880', '#1d6fd1', '#3d8fe6', '#f2b705', '#0a7a6f', '#0b5e57'];
const rp = (n) => `Rp${n.toLocaleString('id-ID')}`;
const ABU = '#cfd6e3';
const fmt = (n) => n.toLocaleString('id-ID');

export function render(wadah) {
  const s = ambil();
  if (!s.dataTim && !s.calonAkun && !s.pendanaan && !s.insentif && !s.pimnas && !s.simbelmawa) {
    isi(wadah, el('h2', {}, 'Ringkasan'),
      ajakan('Mulai dengan mengunggah Data Tim dari SIM Puspresnas. Semua pengolahan terjadi di browser Anda.', '#unggah', 'Buka halaman Unggah Data →'),
      el('p', { class: 'catatan' }, 'Ingin melihat contohnya dulu? Muat data sintetis (nama, NRP, dan judul buatan):'),
      el('button', { id: 'tombol-contoh', class: 'tombol', type: 'button',
        onclick: async (e) => {
          const b = e.target;
          b.disabled = true; b.textContent = 'Memuat data contoh…';
          let ok = false;
          try { ok = await muatContoh(); } catch (err) { console.error(err); }
          if (!ok && b.isConnected) { b.disabled = false; b.textContent = 'Muat data contoh (gagal atau dibatalkan — coba lagi)'; }
        } }, 'Muat data contoh'));
    return;
  }
  const f = hitungFunnel({ mentah: s.dataTim?.mentah ?? null, bersih: s.dataTim?.bersih ?? null, review: timReview(s), calon: s.calonAkun?.calon ?? null, akun: s.simbelmawa?.usulan.length || null });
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
  isi(wadah,
    el('div', { class: 'judul-aksi' }, el('h2', {}, 'Ringkasan'),
      el('button', { id: 'tombol-cetak', class: 'tombol', type: 'button', onclick: () => cetakRingkasan(ambil()) }, 'Unduh ringkasan PDF')),
    el('p', { class: 'catatan' }, 'Ringkasan PDF dibuka di dialog cetak: pilih "Simpan sebagai PDF" sebagai printer.'),
    el('div', { class: 'kartu-baris' },
      kartu('Pendaftar', pendaftar, s.dataTim ? `Ekspor: ${s.dataTim.berkas}` : 'Data Tim belum diunggah'),
      kartu('Setelah pembersihan', bersih, s.dataTim ? `${fmt(pendaftar - bersih)} entri dibuang` : null),
      kartu('Bernilai', bernilai, bernilai === null ? tanpaReview : 'Nilai rata-rata > 0'),
      kartu('Nilai ≥ 300', min300, min300 === null ? tanpaReview : persen === null ? 'Belum ada tim yang bernilai' : `${persen.toLocaleString('id-ID')}% dari yang bernilai`),
      kartu('Calon akun Simbelmawa', calon, calon === null ? 'Pengumuman calon akun belum diunggah'
        : cocok ? `${fmt(cocok.cocok.length)} cocok dengan Data Tim` : 'Unggah Data Tim untuk mencocokkan'),
      kartu('Akun Simbelmawa', akun, akun === null ? 'Tempel daftar usulan dari Simbelmawa' : 'Tim terdaftar, dari tempelan Simbelmawa')),
    el('h3', {}, 'Funnel Liga PKM'),
    grafik(opsi, { namaUnduh: 'funnel-liga-pkm', label: 'Funnel tahap Liga PKM', tinggi: 380 }),
    el('h3', {}, 'Hasil akhir'),
    el('p', { class: 'catatan' }, 'Didanai, insentif, dan PIMNAS ditampilkan terpisah dari funnel: insentif tidak berasal dari tim didanai, dan peserta PIMNAS bisa berasal dari keduanya.'),
    el('div', { class: 'kartu-baris', id: 'kartu-hasil' },
      hasil.map((h) => kartu(h.label, h.nilai, h.nilai === null ? 'PDF pengumuman belum diunggah' : h.dana ? rp(h.dana) : null))),
    hasil.some((h) => h.nilai !== null) ? grafik({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 8, right: 24, top: 16, bottom: 8, containLabel: true },
      xAxis: { type: 'category', data: hasil.map((h) => h.label) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [{ type: 'bar', data: hasil.map((h, i) => ({ value: h.nilai ?? 0, itemStyle: { color: ['#013880', '#0a7a6f', '#f2b705'][i] } })), label: { show: true, position: 'top' } }],
    }, { namaUnduh: 'hasil-akhir-pkm', label: 'Grafik hasil akhir', tinggi: 300 }) : null);
}
