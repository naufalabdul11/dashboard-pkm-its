// Tempelan Simbelmawa: jenis, normalisasi baris, penggabungan, ringkasan, dan sisa waktu (docs/aturan-2025.md (h)).
import { normTeks, normJudul } from './teks.js';
import { normBidang } from './bidang.js';

const kecil = (s) => normTeks(s).toLowerCase();

/** 'usulan' | 'pelaporan' | 'rekapTahapan' | 'pelaksanaan' | 'pimnas' | null */
export function kenaliTempelan(tabel) {
  if (!tabel || !tabel.baris?.length) return null;
  if (tabel.kolom) {
    const k = tabel.kolom.map(kecil);
    if (k.includes('isian identitas') && k.includes('status submit')) return 'usulan';
    if (k.includes('usulan') && k.includes('unggah proposal') && k.includes('validasi pimpinan') && !k.includes('pengusul')) return 'rekapTahapan';
    if (k.includes('persentase capaian') && k.includes('sisa dana')) return 'pelaksanaan';
    if (k.includes('keanggotaan') && k.includes('kehadiran')) return 'pimnas';
    if (k.includes('laporan kemajuan') && k.includes('laporan akhir') && k.includes('pendanaan')) return 'pelaporan';
    if (k.includes('validasi dosen pendamping') || ((k.includes('laporan kemajuan') || k.includes('laporan akhir')) && k.includes('skema'))) return 'pelaporan';
    return null; // header ada tetapi bukan header Simbelmawa: tolak
  }
  const sel = tabel.baris.flat().map(normTeks);
  const adaNim = sel.some((c) => /\d{8,}/.test(c));
  if (sel.some((c) => /^(sudah|belum) submit$/i.test(c) || /^isian identitas/i.test(c) || /harap melengkapi/i.test(c))) return 'usulan';
  const adaStatus = sel.some((c) => /^(disetujui|belum diproses|ditolak)$/i.test(c));
  if (adaNim && adaStatus && sel.some((c) => /^PKM-[A-Z]+$/.test(c))) return 'pelaporan';
  return null;
}

const PETA = {
  usulan: { no: ['no.', 'no'], pengusul: ['pengusul'], judul: ['judul'], isian: ['isian identitas'], bidang: ['bidang'],
    submit: ['status submit'], dosen: ['validasi dosen'], pimpinan: ['validasi pimpinan'] },
  pelaporan: { no: ['no.', 'no'], pengusul: ['pengusul'], judul: ['judul'], skema: ['skema', 'bidang'],
    laporan: ['laporan akhir', 'laporan kemajuan'], dosen: ['validasi dosen pendamping'] },
};
// tabel Simbelmawa 2026 (selalu dengan header)
const PETA2 = {
  rekapTahapan: { bidang: 'bidang', usulan: 'usulan', isian: 'isian identitas', unggah: 'unggah proposal', validasiDosen: 'validasi dosen', validasiPimpinan: 'validasi pimpinan' },
  pelaksanaan: { pengusul: 'pengusul', judul: 'judul', bidang: 'bidang', dana: 'pendanaan', capaian: 'persentase capaian', sisaDana: 'sisa dana', waktu: 'waktu kegiatan (menit)' },
  pelaporan: { pengusul: 'pengusul', judul: 'judul', bidang: 'bidang', dana: 'pendanaan', kemajuan: 'laporan kemajuan', akhir: 'laporan akhir' },
  pimnas: { usulan: 'usulan', bidang: 'bidang', dana: 'pendanaan', keanggotaan: 'keanggotaan', kehadiran: 'kehadiran', pendamping: 'pendamping' },
};
const bulat = (s) => { const d = String(s ?? '').replace(/[^\d]/g, ''); return d ? Number(d) : null; };
// "87,5" -> 87.5 (koma desimal); "100" -> 100
const desimal = (s) => { const t = String(s ?? '').trim().replace(/\./g, '').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
// "Rp7.800.000" / "-Rp1.500" -> rupiah bertanda
const uang = (s) => { const n = bulat(s); return n === null ? null : (/-/.test(String(s)) ? -n : n); };
// status ikon: centang = true; ikon lain tanpa centang = null (tidak diketahui); kosong = false
const adaTanda = (s) => (/✓/.test(String(s ?? '')) ? true : /\?/.test(String(s ?? '')) ? null : false);

/** Baris tabel Simbelmawa 2026 (Rekap Tahapan, Pelaksanaan, Pelaporan berikon, Registrasi PIMNAS). */
function normalkanBaris2(jenis, tabel) {
  const k = tabel.kolom.map(kecil);
  const pos = Object.fromEntries(Object.entries(PETA2[jenis]).map(([n, label]) => [n, k.indexOf(label)]));
  const sel = (b, n) => (pos[n] >= 0 ? b[pos[n]] ?? '' : '');
  const baris = [];
  const peringatan = [];
  for (const b of tabel.baris) {
    if (jenis === 'rekapTahapan') {
      const bidang = normBidang(sel(b, 'bidang'));
      if (!bidang) continue;
      baris.push({ bidang, usulan: bulat(sel(b, 'usulan')), isian: bulat(sel(b, 'isian')), unggah: bulat(sel(b, 'unggah')),
        validasiDosen: bulat(sel(b, 'validasiDosen')), validasiPimpinan: bulat(sel(b, 'validasiPimpinan')) });
      continue;
    }
    if (jenis === 'pimnas') {
      const garis = String(sel(b, 'usulan')).split('\n').map(normTeks).filter(Boolean);
      const p = pengusul(garis.slice(1).join('\n'));
      if (!p.nim && !garis[0]) continue;
      baris.push({ ...p, judul: garis[0] || '', bidang: normBidang(sel(b, 'bidang')), dana: bulat(sel(b, 'dana')),
        keanggotaan: bulat(sel(b, 'keanggotaan')), kehadiran: bulat(sel(b, 'kehadiran')), pendamping: bulat(sel(b, 'pendamping')) });
      continue;
    }
    const p = pengusul(sel(b, 'pengusul'));
    const [judul, ...lain] = String(sel(b, 'judul')).split('\n').map(normTeks).filter(Boolean);
    if (!p.nim && !judul) continue;
    const dasar = { ...p, judul: judul || '', pendamping: normTeks(lain.join(' ').replace(/^Pendamping:\s*/i, '')), bidang: normBidang(sel(b, 'bidang')), dana: uang(sel(b, 'dana')) };
    if (jenis === 'pelaksanaan') {
      baris.push({ ...dasar, capaian: desimal(sel(b, 'capaian')), sisaDana: uang(sel(b, 'sisaDana')), waktuMenit: bulat(sel(b, 'waktu')) });
    } else {
      baris.push({ ...dasar, kemajuan: adaTanda(sel(b, 'kemajuan')), akhir: adaTanda(sel(b, 'akhir')) });
    }
  }
  if (jenis === 'pelaporan' && tabel.sumber === 'teks') {
    // ikon status hilang di teks biasa: jangan simpan apa pun (akan terbaca "Belum" semua dan menimpa data yang benar)
    return { baris: [], peringatan: [], tolak: 'Status laporan di Simbelmawa berupa ikon centang yang hilang saat disalin sebagai teks biasa. Tempel ulang langsung dari tabel di browser (format HTML) supaya status terbaca; data sebelumnya tidak diubah.' };
  }
  if (jenis === 'pelaporan' && baris.some((x) => x.kemajuan === null || x.akhir === null)) {
    peringatan.push('Sebagian status laporan berupa ikon yang tidak dikenali dan dicatat "tidak diketahui". Laporkan ke pengelola dashboard bila tampilan Simbelmawa berubah.');
  }
  return { baris, peringatan };
}
const BAWAAN = {
  usulan: { no: 0, pengusul: 1, judul: 2, isian: 3, bidang: 5, submit: 6, dosen: 7, pimpinan: 8 },
  pelaporan: { no: 0, pengusul: 1, judul: 2, skema: 3, laporan: 4, dosen: 5 },
};

/** "NAMA - NIM\nProdi" (usulan) atau "NAMA\nNIM\nProdi" (pelaporan) -> {ketua, nim, prodi} */
function pengusul(sel) {
  const garis = String(sel || '').split('\n').map(normTeks).filter(Boolean);
  const nim = (String(sel || '').match(/\d{8,}/) || [''])[0];
  const pertama = garis[0] || '';
  const ketua = normTeks(pertama.replace(nim, '').replace(/\s*-\s*$/, ''));
  const prodi = garis.slice(1).filter((g) => g !== nim).join(' ');
  return { ketua, nim, prodi };
}

const kekurangan = (s) => normTeks(s).split(/(?:^|,\s*)\d+\.\s*/).map(normTeks).filter(Boolean);

/** @returns {{baris: object[], peringatan: string[]}} */
export function normalkanBaris(jenis, tabel) {
  const k = tabel.kolom ? tabel.kolom.map(kecil) : null;
  // tabel 2026: Rekap Tahapan, Pelaksanaan, Registrasi PIMNAS, dan Pelaporan berikon (Laporan Kemajuan + Laporan Akhir + Pendanaan)
  if (jenis in PETA2 && k && (jenis !== 'pelaporan' || (k.includes('laporan kemajuan') && k.includes('laporan akhir') && k.includes('pendanaan')))) {
    return normalkanBaris2(jenis, tabel);
  }
  const pos = {};
  for (const [nama, label] of Object.entries(PETA[jenis])) {
    const i = k ? k.findIndex((x) => label.includes(x)) : -1;
    pos[nama] = i >= 0 ? i : BAWAAN[jenis][nama];
  }
  const ambil = (b, n) => normTeks(b[pos[n]] ?? '').replace(/ ?\n ?/g, '\n');
  const baris = [];
  let dilewati = 0;
  for (const b of tabel.baris) {
    const p = pengusul(b[pos.pengusul]);
    const judul = normTeks(b[pos.judul]);
    if (!p.nim && !judul) { dilewati++; continue; }
    if (jenis === 'usulan') {
      const isian = normTeks(b[pos.isian]);
      const lengkap = /^isian identitas sudah lengkap/i.test(isian);
      baris.push({ ...p, judul, bidang: normBidang(b[pos.bidang]), isianLengkap: lengkap, kekurangan: lengkap ? [] : kekurangan(isian),
        submit: /^sudah submit/i.test(ambil(b, 'submit')), validasiDosen: normTeks(b[pos.dosen]), validasiPimpinan: normTeks(b[pos.pimpinan]) });
    } else {
      baris.push({ ...p, judul, bidang: normBidang(b[pos.skema]), laporan: normTeks(b[pos.laporan]), validasiDosen: normTeks(b[pos.dosen]) });
    }
  }
  return { baris, peringatan: dilewati ? [`${dilewati} baris tempelan tanpa NIM dan judul dilewati.`] : [] };
}

const kunci = (x) => (x.usulan !== undefined && x.nim === undefined ? `bidang|${x.bidang}` : x.nim || `${normJudul(x.judul)}|${x.bidang}`);

/** Gabungkan tempelan baru ke yang lama: tim yang sama diganti versi baru, urutan lama dipertahankan. */
export function gabungTempelan(lama, baru) {
  const m = new Map((lama || []).map((x) => [kunci(x), x]));
  for (const x of baru || []) m.set(kunci(x), x);
  return [...m.values()];
}

const DISETUJUI = (s) => /^disetujui$/i.test(normTeks(s));
const TAHAP = ['Isian belum lengkap', 'Isian lengkap', 'Sudah submit', 'Disetujui dosen', 'Disetujui pimpinan'];
export function tahapUsulan(u) {
  if (!u.isianLengkap) return 0;
  if (!u.submit) return 1;
  if (!DISETUJUI(u.validasiDosen)) return 2;
  if (!DISETUJUI(u.validasiPimpinan)) return 3;
  return 4;
}

/** @returns {{total, perBidang: {[kode]: {total, isian, submit, validasiDosen, validasiPimpinan}}, tertinggal: object[]}} */
export function ringkasUsulan(baris) {
  const perBidang = {};
  for (const u of baris) {
    const k = u.bidang || '?';
    perBidang[k] ||= { total: 0, isian: 0, submit: 0, validasiDosen: 0, validasiPimpinan: 0 };
    const r = perBidang[k];
    r.total++;
    if (u.isianLengkap) r.isian++;
    if (u.submit) r.submit++;
    if (DISETUJUI(u.validasiDosen)) r.validasiDosen++;
    if (DISETUJUI(u.validasiPimpinan)) r.validasiPimpinan++;
  }
  const tertinggal = baris.map((u) => ({ ...u, iTahap: tahapUsulan(u), tahap: TAHAP[tahapUsulan(u)] }))
    .filter((u) => u.iTahap < 4)
    .sort((a, b) => a.iTahap - b.iTahap || String(a.bidang).localeCompare(String(b.bidang)) || a.judul.localeCompare(b.judul, 'id'));
  return { total: baris.length, perBidang, tertinggal };
}

/** @returns {{total, disetujui, belum, kemajuan, akhir, perBidang: {[kode]: {total, disetujui, kemajuan, akhir}}}} */
export function ringkasPelaporan(baris) {
  if (baris.some((l) => 'kemajuan' in l)) {
    // format 2026: status laporan kemajuan/akhir (ikon), tanpa validasi dosen
    const perBidang = {};
    for (const l of baris) {
      const k = l.bidang || '?';
      perBidang[k] ||= { total: 0, kemajuan: 0, akhir: 0, disetujui: 0 };
      perBidang[k].total++;
      if (l.kemajuan) perBidang[k].kemajuan++;
      if (l.akhir) { perBidang[k].akhir++; perBidang[k].disetujui++; }
    }
    const akhir = baris.filter((l) => l.akhir).length;
    return { total: baris.length, kemajuan: baris.filter((l) => l.kemajuan).length, akhir, disetujui: akhir, belum: baris.length - akhir, perBidang };
  }
  const perBidang = {};
  let disetujui = 0;
  for (const l of baris) {
    const k = l.bidang || '?';
    perBidang[k] ||= { total: 0, disetujui: 0 };
    perBidang[k].total++;
    if (DISETUJUI(l.validasiDosen)) { perBidang[k].disetujui++; disetujui++; }
  }
  return { total: baris.length, disetujui, belum: baris.length - disetujui, perBidang };
}

/** Sisa waktu menuju tenggat (waktu lokal browser). null bila tenggat kosong/tidak valid. */
export function sisaWaktu(tenggatIso, sekarang = new Date()) {
  if (!tenggatIso) return null;
  const t = new Date(tenggatIso);
  if (Number.isNaN(t.getTime())) return null;
  const ms = t - sekarang;
  if (ms < 0) return { lewat: true, hari: 0, jam: 0 };
  return { lewat: false, hari: Math.floor(ms / 86400000), jam: Math.floor((ms % 86400000) / 3600000) };
}
