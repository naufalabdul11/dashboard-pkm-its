// PDF "Hasil Penilaian" Simbelmawa: nilai penilai nasional per proposal (dipakai untuk medali per skema).
// Yang disimpan hanya NIM ketua, bidang, judul, kelolosan, total nilai, dan dana disetujui — nama tidak disimpan.
import { susunBaris } from './tabelPdf.js';
import { normTeks } from './teks.js';
import { normBidang } from './bidang.js';

const teksHalaman = (h) => susunBaris(h.butir || []).map((r) => r.butir.map((b) => b.s).join(' ')).join('\n');

export function deteksiPenilaian(halaman) {
  const t = (halaman || []).slice(0, 3).map(teksHalaman).join('\n');
  return /Hasil Penilaian/.test(t) && /PENILAIAN TAHAP 1/.test(t);
}

const ambil = (blok, re) => (blok.match(re) || [])[1] ?? null;

/** @returns {{tahun: number|null, proposal: {nim, bidang, judul, lolosTahap1, totalNilai, danaDisetujui}[], peringatan: string[]}} */
export function parsePenilaian(halaman) {
  const semua = (halaman || []).map(teksHalaman).join('\n');
  const tahunSemua = [...semua.matchAll(/Program Kreativitas Mahasiswa Tahun (\d{4})/g)].map((m) => Number(m[1]));
  const tahun = tahunSemua[0] ?? null;
  const proposal = [];
  const peringatan = [];
  for (const blok of semua.split(/Hasil Penilaian/).slice(1)) {
    // pdf.js bisa memecah angka/kode menjadi beberapa butir ("50 05211003", "P KMKC"): spasi di dalamnya dibuang
    const digit = (t) => (t === null ? null : t.replace(/\s+/g, ''));
    const nim = digit(ambil(blok, /Ketua Tim\s*:?\s*(\d[\d ]{7,}\d)\s*\//));
    if (!nim || nim.length < 8) { peringatan.push('Satu blok Hasil Penilaian tanpa NIM ketua dilewati.'); continue; }
    const bidangTeks = ambil(blok, /Bidang kegiatan\s*:\s*([^\n]+)/) || '';
    const judul = normTeks(ambil(blok, /Judul Proposal\s*:\s*([\s\S]*?)\(1\) PROPOSAL/) || '');
    const lolos = ambil(blok, /Kelolosan\s*:?\s*(Ya|Tidak)\b/);
    const total = digit(ambil(blok, /Total Nilai[ \t]+(\d[\d ]*)/));
    const dana = digit(ambil(blok, /Disetuju[a-z]*\s+Belmawa\s*\(Rp\.\)\s*:[ \t]*(\d[\d ]*)/));
    proposal.push({
      nim, bidang: normBidang(bidangTeks.split('/').pop().replace(/\s+/g, '')), judul,
      lolosTahap1: lolos === null ? null : lolos === 'Ya', totalNilai: total === null ? null : Number(total), danaDisetujui: dana === null ? null : Number(dana),
    });
  }
  if (new Set(tahunSemua).size > 1) peringatan.push(`PDF memuat lebih dari satu tahun: ${[...new Set(tahunSemua)].join(', ')}.`);
  return { tahun, proposal, peringatan };
}
