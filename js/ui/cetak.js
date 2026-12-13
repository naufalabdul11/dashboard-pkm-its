// Ringkasan satu halaman A4 untuk dicetak / disimpan sebagai PDF lewat dialog cetak browser.
import { hitungFunnel, hasilAkhir, rincian } from '../core/agregasi.js';
import { peringkatPT } from '../core/peringkat.js';
import { BIDANG } from '../core/bidang.js';
import { bahanPenghargaan, juaraUmum, terbanyakPerSkema, mahasiswaTerbanyak, terkontributif, terprogresif, medali } from '../core/penghargaan.js';
import { el } from './komponen.js';
import { turunan, timReview } from './turunan.js';

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('id-ID') : n);
const BELUM = 'belum diunggah';
const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));

function tabelKecil(kolom, baris, kelas = '') {
  return el('table', { class: `cetak-tabel ${kelas}` },
    el('thead', {}, el('tr', {}, kolom.map((k) => el('th', {}, k.label)))),
    el('tbody', {}, baris.map((b) => el('tr', {}, kolom.map((k) => el('td', typeof b[k.kunci] === 'number' ? { class: 'angka' } : {}, b[k.kunci] === null || b[k.kunci] === undefined ? '—' : fmt(b[k.kunci])))))));
}
const kosong = (teks) => el('p', { class: 'cetak-kosong' }, teks);

function sumberData(s) {
  const d = [];
  if (s.dataTim) d.push(`Data Tim (${s.dataTim.berkas})`);
  if (s.review) d.push(`Laporan Review (${s.review.berkas})`);
  if (s.perangkingan) d.push(`Perangkingan (${s.perangkingan.berkas})`);
  if (s.calonAkun) d.push(`Calon akun (${s.calonAkun.berkas})`);
  for (const [k, label] of [['pendanaan', 'Pendanaan'], ['insentif', 'Insentif'], ['pimnas', 'PIMNAS']]) if (s[k]) d.push(`${label} (${s[k].berkas})`);
  if (s.simbelmawa?.usulan.length) d.push(`Tempelan Simbelmawa (${s.simbelmawa.usulan.length} tim)`);
  if (s.dataHmd) d.push(`Data HMD (${s.dataHmd.berkas})`);
  if (s.penilaian) d.push(`Hasil Penilaian (${s.penilaian.berkas})`);
  return d.length ? d.join(' · ') : 'tidak ada';
}

function bagianPenghargaan(s, d) {
  if (!s.dataTim) return kosong(`Penghargaan: Data Tim ${BELUM}.`);
  if (!(s.pendanaan || s.insentif)) return kosong(`Penghargaan: pengumuman pendanaan ${BELUM}.`);
  const B = bahanPenghargaan(s, d);
  const satu = (r) => r.peringkat.filter((x) => x.peringkat === 1).map((x) => x.hmd).join(', ') || '—';
  const ps = terbanyakPerSkema(B);
  const md = medali(B);
  const baris = [
    { kategori: 'Juara Umum', juara: satu(juaraUmum(B)) },
    { kategori: 'Mahasiswa terbanyak', juara: satu(mahasiswaTerbanyak(B)) },
    { kategori: 'HMD Terkontributif', juara: s.dataHmd ? satu(terkontributif(B)) : `Data HMD ${BELUM}` },
    { kategori: 'HMD Terprogresif', juara: s.dataHmd ? satu(terprogresif(B)) : `Data HMD ${BELUM}` },
    { kategori: 'Tim terbanyak per skema', juara: Object.entries(ps).filter(([, r]) => r.peringkat.length).map(([k, r]) => `${k}: ${satu(r)}`).join('; ') || '—' },
    { kategori: 'Medali emas per skema', juara: s.penilaian ? Object.entries(md).filter(([, r]) => r.peringkat.length).map(([k, r]) => `${k}: ${satu(r)}`).join('; ') || '—' : `Hasil Penilaian ${BELUM}` },
  ];
  return tabelKecil([{ kunci: 'kategori', label: 'Penghargaan Liga (juara 1)' }, { kunci: 'juara', label: 'HMD' }], baris);
}

/** @returns {HTMLElement} <section id="cetak"> */
export function isiCetak(s) {
  const d = turunan(s);
  const f = hitungFunnel({ mentah: s.dataTim?.mentah ?? null, bersih: s.dataTim?.bersih ?? null, review: timReview(s), calon: s.calonAkun?.calon ?? null, akun: s.simbelmawa?.usulan.length || null });
  const hasil = hasilAkhir(s);
  const pdf = { didanai: s.pendanaan, insentif: s.insentif, pimnas: s.pimnas };
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const top = (kunci) => rincian(d.tim, kunci).slice(0, 5).map((r) => ({ ...r, nama: kunci === 'bidang' ? (NAMA_BIDANG[r.nama] || r.nama) : r.nama }));
  const kolomRincian = (judul) => [{ kunci: 'nama', label: judul }, { kunci: 'pendaftar', label: 'Pendaftar' }, { kunci: 'minimal300', label: '≥300' }, { kunci: 'didanai', label: 'Didanai' }];
  return el('section', { id: 'cetak' },
    el('header', { class: 'cetak-kepala' },
      el('h1', {}, 'Ringkasan Data PKM ITS'),
      el('p', {}, `Dicetak ${tanggal} · Sumber: ${sumberData(s)}`)),
    el('div', { class: 'cetak-dua' },
      el('div', {}, el('h2', {}, 'Funnel Liga PKM'),
        tabelKecil([{ kunci: 'label', label: 'Tahap' }, { kunci: 'nilai', label: 'Jumlah' }], f.map((x) => ({ label: x.label, nilai: x.nilai ?? BELUM }))
          .map((x) => x), 'cetak-funnel')),
      el('div', {}, el('h2', {}, 'Hasil akhir'),
        tabelKecil([{ kunci: 'label', label: 'Pengumuman' }, { kunci: 'nilai', label: 'Judul' }, { kunci: 'peringkat', label: 'Peringkat PT' }],
          hasil.map((h) => {
            const p = pdf[h.kunci];
            const pr = p ? peringkatPT(p.rekap, s.kodePT).total : null;
            return { label: h.label, nilai: h.nilai ?? BELUM, peringkat: h.kunci === 'pimnas' || !pr?.peringkat ? '—' : `${pr.peringkat} dari ${pr.dari}` };
          })))),
    s.dataTim ? el('div', { class: 'cetak-dua' },
      el('div', {}, el('h2', {}, '5 besar bidang'), tabelKecil(kolomRincian('Bidang'), top('bidang'))),
      el('div', {}, el('h2', {}, '5 besar departemen'), tabelKecil(kolomRincian('Departemen'), top('departemen'))))
      : kosong(`Rincian per bidang dan departemen: Data Tim ${BELUM}.`),
    el('h2', {}, 'Penghargaan Liga'),
    bagianPenghargaan(s, d),
    el('footer', { class: 'cetak-kaki' }, 'Diolah di browser dengan Dashboard Data PKM ITS; tidak ada data yang dikirim ke server. Angka mengikuti aturan di docs/aturan-2025.md.'));
}

/** Sisipkan ringkasan, buka dialog cetak, lalu bersihkan. */
export function cetakRingkasan(s) {
  document.getElementById('cetak')?.remove();
  const c = isiCetak(s);
  document.body.append(c);
  document.body.classList.add('mencetak');
  const bersih = () => { c.remove(); document.body.classList.remove('mencetak'); window.removeEventListener('afterprint', bersih); };
  window.addEventListener('afterprint', bersih);
  window.print();
}
