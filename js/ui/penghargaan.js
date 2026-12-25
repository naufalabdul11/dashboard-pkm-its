// Halaman "Penghargaan": enam kategori penghargaan Liga PKM ITS (rumus panduan) dengan langkah hitung.
import { tautanDok } from './tautanDok.js';
import { ambil } from '../state.js';
import { BIDANG } from '../core/bidang.js';
import { TEMPLAT_KOLOM } from '../core/hmd.js';
import { bahanPenghargaan, juaraUmum, terbanyakPerSkema, mahasiswaTerbanyak, terkontributif, terprogresif, medali, BOBOT_TERPROGRESIF } from '../core/penghargaan.js';
import { RUJUKAN } from '../data/rujukan.js';
import { unduhExcel } from '../io/unduh.js';
import { el, kartu, tabel, ajakan, isi, judulHalaman } from './komponen.js';
import { turunan, tahunDataset } from './turunan.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const GELAR = { 1: 'Juara 1 / Setara Emas', 2: 'Juara 2 / Setara Perak', 3: 'Juara 3 / Setara Perunggu' };
const dua = (x) => Math.round(x * 100) / 100;
const empat = (x) => Math.round(x * 10000) / 10000;

/** "Teknik Elektro, Teknik Telekomunikasi / HIMATEKTRO" */
function namaHmd(kode) {
  const dept = RUJUKAN.filter((r) => r.hmd === kode).map((r) => r.departemen);
  return dept.length ? `${dept.join(', ')} / ${kode}` : kode;
}

/** Baris templat Data HMD: semua HMD di rujukan, diisi dari Data HMD yang dimuat. */
export function barisTemplat(s) {
  const d = s.dataHmd?.hmd || {};
  return [...new Set(RUJUKAN.map((r) => r.hmd))].map((kode) => {
    const x = d[kode] || {};
    const v = (k) => (x[k] === undefined ? null : x[k]);
    return {
      [TEMPLAT_KOLOM[0]]: kode, [TEMPLAT_KOLOM[1]]: v('mahasiswa'), [TEMPLAT_KOLOM[2]]: v('pengurus'), [TEMPLAT_KOLOM[3]]: v('pengurusIkut'),
      [TEMPLAT_KOLOM[4]]: x.database === true ? 'Ya' : x.database === false ? 'Tidak' : null, [TEMPLAT_KOLOM[5]]: v('poin1'), [TEMPLAT_KOLOM[6]]: v('poin2'),
    };
  });
}

function kelengkapan(s) {
  const tahunLiga = s.dataTim ? tahunDataset(s) : null;
  const item = [
    [!!s.dataTim, 'Data Tim (SIM Puspresnas)', 'HMD tiap tim dan proposal Liga'],
    [!!(s.review || s.perangkingan), 'Laporan Review / Perangkingan (SIM Puspresnas)', 'nilai Liga dan anggota tim (anggota lengkap hanya dari Laporan Review)'],
    [!!s.pendanaan, 'Pengumuman skema pendanaan', 'Juara Umum, tim dan mahasiswa terbanyak, medali'],
    [!!s.insentif, 'Pengumuman skema insentif', 'medali AI dan GFT'],
    [!!s.simbelmawa?.usulan.length, 'Tempelan daftar usulan Simbelmawa', s.calonAkun && !s.simbelmawa?.usulan.length ? 'proposal ber-akun (sementara memakai calon akun)' : 'proposal ber-akun (Terkontributif, Terprogresif)'],
    [!!s.dataHmd, 'Data HMD (templat atau Google Form)', 'mahasiswa aktif, pengurus, database, nilai poin 1–2'],
    [!!s.penilaian, `Hasil Penilaian Simbelmawa${s.penilaian?.tahun ? ` (PKM ${s.penilaian.tahun})` : ''}`, 'nilai penilai nasional untuk medali'],
  ];
  const beda = s.penilaian?.tahun && tahunLiga && s.penilaian.tahun !== tahunLiga;
  return el('div', { id: 'kelengkapan' },
    el('ul', { class: 'kelengkapan' }, item.map(([ok, label, guna]) => el('li', { class: ok ? 'ok' : 'kurang' }, `${ok ? '✓' : '✗'} ${label} — ${guna}`))),
    beda ? el('p', { class: 'pesan-peringatan' }, `PDF Hasil Penilaian adalah PKM ${s.penilaian.tahun}, sedangkan Data Tim adalah Liga ${tahunLiga}. Nilai nasionalnya tidak akan cocok; unggah Hasil Penilaian tahun yang sama.`) : null,
    item.some(([ok]) => !ok) ? el('p', { class: 'catatan' }, 'Kategori yang bahannya belum lengkap tetap dihitung dari data yang ada. Lengkapi lewat ', el('a', { href: '#unggah' }, 'Unggah Data'), '.') : null);
}

const kartuJuara = (peringkat, label = (x) => namaHmd(x.hmd), nilai = (x) => x.nilai) => el('div', { class: 'kartu-baris' },
  peringkat.filter((x) => x.peringkat <= 3).map((x) => kartu(GELAR[x.peringkat], label(x), `Nilai: ${typeof nilai(x) === 'number' ? dua(nilai(x)).toLocaleString('id-ID') : nilai(x)}`, { ikon: 'pimnas', kelas: x.peringkat === 1 ? 'emas' : '' })));
const pengecualian = (daftar) => (daftar.length
  ? el('details', { class: 'pengecualian' }, el('summary', {}, `${new Set(daftar).size} catatan / data yang tidak ikut dihitung`), el('ul', {}, [...new Set(daftar)].map((p) => el('li', {}, p))))
  : null);
const bagian = (kunci, judul, keterangan, ...anak) => el('section', { 'data-kategori': kunci, class: 'kategori' }, el('h3', {}, judul), el('p', { class: 'catatan' }, keterangan), ...anak);

function rincianPerSkema(hasil, skema, kolomNilai, namaUnduh, barisDari) {
  const baris = skema.flatMap((sk) => hasil[sk].peringkat.map((x) => ({ skema: NAMA_BIDANG[sk] || sk, ...barisDari(x) })));
  const juara = skema.flatMap((sk) => hasil[sk].peringkat.filter((x) => x.peringkat <= 3).map((x) => ({ skema: NAMA_BIDANG[sk] || sk, ...barisDari(x) })));
  return [
    tabel([{ kunci: 'skema', label: 'Skema' }, { kunci: 'peringkat', label: 'Peringkat' }, ...kolomNilai], juara),
    el('details', {}, el('summary', {}, 'Peringkat lengkap'), tabel([{ kunci: 'skema', label: 'Skema' }, { kunci: 'peringkat', label: 'Peringkat' }, ...kolomNilai], baris, { namaUnduh })),
    pengecualian(skema.flatMap((sk) => hasil[sk].pengecualian)),
  ];
}

export function render(wadah) {
  const s = ambil();
  if (!s.dataTim) {
    isi(wadah, judulHalaman('Penghargaan Liga', 'Enam kategori penghargaan Liga menurut Panduan Liga PKM ITS.'),
      ajakan('Mulai dengan mengunggah Data Tim dan Laporan Review, lalu pengumuman pendanaan dan bahan penghargaan lainnya.', '#unggah', 'Buka halaman Unggah Data'));
    return;
  }
  const B = bahanPenghargaan(s, turunan(s));
  const ju = juaraUmum(B);
  const ps = terbanyakPerSkema(B);
  const mt = mahasiswaTerbanyak(B);
  const tk = terkontributif(B);
  const tp = terprogresif(B);
  const md = medali(B);
  const skemaPendanaan = Object.keys(ps);
  const semuaSkema = Object.keys(md);
  const hmdKol = { kunci: 'hmd', label: 'Departemen / HMD' };

  isi(wadah,
    judulHalaman('Penghargaan Liga', 'Enam kategori penghargaan Liga menurut Panduan Liga PKM ITS.'),
    el('p', { class: 'catatan' }, 'Dihitung dengan rumus Panduan Liga PKM ITS. HMD sebuah tim mengikuti departemen ketuanya. Perbedaan dengan cara hitung manual 2025 dijelaskan di ', tautanDok('aturan-2025.md', 'dokumen aturan'), '.'),
    el('h3', {}, 'Kelengkapan bahan'),
    kelengkapan(s),
    el('div', { class: 'aksi' }, el('button', { id: 'unduh-templat-hmd', class: 'tombol kecil', type: 'button',
      onclick: () => unduhExcel('templat-data-hmd', [{ nama: 'Data HMD', kolom: TEMPLAT_KOLOM.map((k) => ({ kunci: k, label: k })), baris: barisTemplat(s) }]) },
    'Unduh templat Data HMD'), el('span', { class: 'kecil' }, ' Isi atau koreksi di Excel, termasuk nilai poin 1–2 dari panitia (0–1), lalu unggah kembali.')),

    bagian('juaraUmum', '1. Juara Umum', 'HMD dengan tim mendapat pendanaan terbanyak (skema pendanaan + skema insentif, seperti penetapan 2025). Bila seri, dipecah dengan akumulasi nilai Liga tim-tim tersebut.',
      kartuJuara(ju.peringkat),
      tabel([{ kunci: 'peringkat', label: 'Peringkat' }, hmdKol, { kunci: 'tim', label: 'Tim mendapat pendanaan' }, { kunci: 'insentif', label: 'di antaranya insentif' }, { kunci: 'akumulasi', label: 'Akumulasi nilai Liga' }],
        ju.peringkat.map((x) => ({ peringkat: x.peringkat, hmd: namaHmd(x.hmd), tim: x.nilai, insentif: x.rincian.insentif, akumulasi: dua(x.rincian.akumulasiNilai) })), { namaUnduh: 'juara-umum' }),
      pengecualian(ju.pengecualian)),

    bagian('terbanyakPerSkema', '2. HMD Tim Terbanyak Didanai Tiap Skema', 'Delapan skema pendanaan; tiga HMD teratas per skema. Peringkat sama bila jumlah timnya sama.',
      ...rincianPerSkema(ps, skemaPendanaan, [hmdKol, { kunci: 'tim', label: 'Tim didanai' }], 'tim-terbanyak-per-skema', (x) => ({ peringkat: x.peringkat, hmd: namaHmd(x.hmd), tim: x.nilai }))),

    bagian('mahasiswaTerbanyak', '3. HMD dengan Mahasiswa Terbanyak Mendapat Pendanaan', 'Ketua dan anggota tim yang mendapat pendanaan (skema pendanaan + insentif) dihitung ke HMD departemen masing-masing (dari NRP). Susunan anggota diambil dari tim Liga yang cocok.',
      kartuJuara(mt.peringkat),
      tabel([{ kunci: 'peringkat', label: 'Peringkat' }, hmdKol, { kunci: 'mhs', label: 'Mahasiswa' }],
        mt.peringkat.map((x) => ({ peringkat: x.peringkat, hmd: namaHmd(x.hmd), mhs: x.nilai })), { namaUnduh: 'mahasiswa-terbanyak' }),
      pengecualian(mt.pengecualian)),

    bagian('terkontributif', '4. HMD Terkontributif', 'Skor = [0,4 × (kuantitas ÷ kuantitas tertinggi) + 0,6 × kualitas] × 100. Kuantitas = proposal ber-akun Simbelmawa ÷ mahasiswa aktif; kualitas = total nilai Liga ÷ (700 × jumlah proposal ber-akun yang punya nilai Liga).',
      kartuJuara(tk.peringkat),
      tabel([{ kunci: 'peringkat', label: 'Peringkat' }, hmdKol, { kunci: 'proposal', label: 'Proposal ber-akun' }, { kunci: 'mahasiswa', label: 'Mahasiswa aktif' },
        { kunci: 'kuantitas', label: 'Kuantitas' }, { kunci: 'relatif', label: 'Kuantitas ÷ tertinggi' }, { kunci: 'total', label: 'Total nilai Liga' },
        { kunci: 'kualitas', label: 'Kualitas' }, { kunci: 'skor', label: 'Skor' }],
      tk.peringkat.map((x) => ({ peringkat: x.peringkat, hmd: namaHmd(x.hmd), proposal: x.rincian.proposal, mahasiswa: x.rincian.mahasiswa, kuantitas: empat(x.rincian.kuantitas),
        relatif: empat(x.rincian.kuantitasRelatif), total: dua(x.rincian.totalNilai), kualitas: empat(x.rincian.kualitas), skor: dua(x.nilai) })), { namaUnduh: 'hmd-terkontributif' }),
      pengecualian(tk.pengecualian)),

    bagian('terprogresif', '5. HMD Terprogresif', `Skor = Σ bobot × capaian (0–1). Bobot ${BOBOT_TERPROGRESIF.join('/')}%: (1) unggahan medsos, (2) agenda — keduanya nilai panitia; (3) proposal ber-akun ÷ proposal Liga; (4) mahasiswa ikut Liga ÷ mahasiswa aktif; (5) pengurus ikut PKM ÷ total pengurus; (6) database PKM.`,
      kartuJuara(tp.peringkat),
      tabel([{ kunci: 'peringkat', label: 'Peringkat' }, hmdKol, ...[1, 2, 3, 4, 5, 6].map((i) => ({ kunci: `p${i}`, label: `Poin ${i} (${BOBOT_TERPROGRESIF[i - 1]}%)` })), { kunci: 'skor', label: 'Skor' }],
        tp.peringkat.map((x) => ({ peringkat: x.peringkat, hmd: namaHmd(x.hmd), ...Object.fromEntries(x.rincian.nilaiPoin.map((v, i) => [`p${i + 1}`, dua(v)])), skor: dua(x.nilai) })), { namaUnduh: 'hmd-terprogresif' }),
      pengecualian(tp.pengecualian)),

    bagian('medali', '6. Tim Peraih Medali Tiap Skema', 'Tim didanai dan insentif; total = nilai Liga + nilai penilai nasional (Hasil Penilaian Simbelmawa). Tiga tim teratas per skema.',
      ...rincianPerSkema(md, semuaSkema, [{ kunci: 'judul', label: 'Judul' }, hmdKol, { kunci: 'liga', label: 'Nilai Liga' }, { kunci: 'nasional', label: 'Nilai nasional' }, { kunci: 'total', label: 'Total' }],
        'medali-per-skema', (x) => ({ peringkat: x.peringkat, judul: x.tim.judul, hmd: namaHmd(x.hmd), liga: dua(x.rincian.nilaiLiga), nasional: x.rincian.nilaiNasional, total: dua(x.nilai) }))),
  );
}
