// Tempelan Simbelmawa: jenis, normalisasi baris, penggabungan, ringkasan, dan sisa waktu (docs/aturan-2025.md (h)).
import { normTeks, normJudul } from './teks.js';
import { normBidang } from './bidang.js';

const kecil = (s) => normTeks(s).toLowerCase();

/** 'usulan' | 'pelaporan' | null */
export function kenaliTempelan(tabel) {
  if (!tabel || !tabel.baris?.length) return null;
  if (tabel.kolom) {
    const k = tabel.kolom.map(kecil);
    if (k.includes('isian identitas') && k.includes('status submit')) return 'usulan';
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
  pelaporan: { no: ['no.', 'no'], pengusul: ['pengusul'], judul: ['judul'], skema: ['skema'],
    laporan: ['laporan akhir', 'laporan kemajuan'], dosen: ['validasi dosen pendamping'] },
};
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

const kunci = (x) => x.nim || `${normJudul(x.judul)}|${x.bidang}`;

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

/** @returns {{total, disetujui, belum, perBidang: {[kode]: {total, disetujui}}}} */
export function ringkasPelaporan(baris) {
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
