// Membaca PDF pengumuman Kemdiktisaintek: skema pendanaan, skema insentif, dan peserta PIMNAS.
// Aturan: docs/aturan-2025.md (g). Dari daftar judul, HANYA baris milik PT kita yang disimpan.
import { barisTabel, susunBaris } from './tabelPdf.js';
import { normTeks } from './teks.js';
import { normBidang } from './bidang.js';

const BID8 = ['K', 'KC', 'KI', 'PI', 'PM', 'RE', 'RSH', 'VGK'];
const pas = (s) => new RegExp(`^${s}$`);
const kolomBidang = (daftar) => daftar.map((k) => ({ nama: k, label: pas(k), geser: -3 }));

// Definisi tabel per jenis PDF. Posisi kolom = posisi x kata header + geser (isi sel bisa rata kanan/tengah).
const DEF = {
  pendanaan: {
    bidang: BID8,
    rekap: {
      kunciAkhir: [/^VGK$/, /^Pendanaan/],
      kolom: [{ nama: 'no', label: /^No$/, geser: -3 }, { nama: 'kelas', label: /^kelas$/, geser: -3 },
        { nama: 'kode', label: /^Kode PT/, geser: -2 }, ...kolomBidang(BID8),
        { nama: 'total', label: /^Judul$/, geser: -3 }, { nama: 'dana', label: /^Pendanaan/, geser: -3 }],
      tambahan: (p) => [{ nama: 'lldikti', x0: p.no + 25 }, { nama: 'pt', x0: p.kode + 30 }],
    },
    judul: {
      kunciAkhir: [/^NIM$/, /^Judul$/],
      kolom: [{ nama: 'no', label: /^No$/, geser: -3 }, { nama: 'kelas', label: /^kelas$/, geser: -3 },
        { nama: 'kode', label: /^kode PT/i, geser: -3 }, { nama: 'pt', label: /^Perguruan Tinggi/, geser: -3 },
        { nama: 'bidang', label: /^Bidang$/, geser: -3 }, { nama: 'judul', label: /^Judul$/, geser: -3 },
        { nama: 'nim', label: /^NIM$/, geser: -3 }, { nama: 'ketua', label: /^Nama Ketua/, geser: -5 },
        { nama: 'dana', label: /^Pendanaan/, geser: -3 }],
      tambahan: (p) => [{ nama: 'lldikti', x0: p.no + 25 }],
    },
  },
  insentif: {
    bidang: ['AI', 'GFT'],
    rekap: {
      kunciAkhir: [/^AI$/, /^GFT$/],
      kolom: [{ nama: 'no', label: /^No$/, geser: -3 }, { nama: 'kode', label: /^Kode PT/, geser: -3 },
        { nama: 'pt', label: /^Perguruan Tinggi/, geser: -3 }, ...kolomBidang(['AI', 'GFT']),
        { nama: 'total', label: /^Total$/, ke: 1, geser: -3 }, { nama: 'dana', label: /^Total$/, ke: 2, geser: -3 },
        { nama: 'pph', label: /^Pph/, geser: -3 }, { nama: 'terima', label: /^Penerimaan/, geser: -3 }],
    },
    judul: {
      kunciAkhir: [/^Nim Ketua/, /^Judul$/],
      kolom: [{ nama: 'no', label: /^No$/, geser: -3 }, { nama: 'kode', label: /^Kode PT/, geser: -3 },
        { nama: 'pt', label: /^Perguruan Tinggi/, geser: -3 }, { nama: 'bidang', label: /^Bidang$/, geser: -3 },
        { nama: 'judul', label: /^Judul$/, geser: -3 }, { nama: 'ketua', label: /^Nama Ketua/, geser: -3 },
        { nama: 'nim', label: /^Nim Ketua/, geser: -3 }, { nama: 'dana', label: /^Insentif/, geser: -3 },
        { nama: 'pph', label: /^Pph/, geser: -3 }, { nama: 'terima', label: /^Penerimaan/, geser: -3 }],
    },
  },
  pimnas: {
    bidang: ['GFT', ...BID8],
    rekap: {
      kunciAkhir: [/^GFT$/, /^Total$/],
      kolom: [{ nama: 'no', label: /^No$/, geser: -5 }, { nama: 'pt', label: /^Perguruan Tinggi/, geser: -20 },
        ...kolomBidang(['GFT', ...BID8]), { nama: 'total', label: /^Total$/, geser: -3 }],
    },
    judul: {
      kunciAkhir: [/^Nama Ketua/, /^Judul$/],
      kolom: [{ nama: 'no', label: /^No$/, geser: -5 }, { nama: 'bidang', label: /^Bidang$/, geser: -25 },
        { nama: 'pt', label: /^Perguruan Tinggi/, geser: -15 }, { nama: 'ketua', label: /^Nama Ketua/, geser: -40 },
        { nama: 'judul', label: /^Judul$/, geser: -150 }],
    },
  },
};

/** 'pendanaan' | 'insentif' | 'pimnas' | null, dari teks halaman. */
export function deteksiPdf(halaman) {
  const teks = (halaman || []).slice(0, 12).map((h) => h.teks || (h.butir || []).map((b) => b.s).join(' ')).join(' ').replace(/\s+/g, ' ');
  if (/Daftar Perguruan Tinggi Peserta PIMNAS/.test(teks)) return 'pimnas';
  if (/Daftar Rekap Perguruan Tinggi/.test(teks) && /Skema Insentif/.test(teks)) return 'insentif';
  if (/Daftar Rekap Perguruan Tinggi/.test(teks) && /Skema Pendanaan/.test(teks)) return 'pendanaan';
  return null;
}

/** Bangun spek barisTabel dari baris header halaman ini; null bila halaman bukan tabel jenis ini. */
function spekHalaman(def, baris) {
  const cocokSemua = (r) => def.kunciAkhir.every((re) => r.butir.some((b) => re.test(normTeks(b.s))));
  let iAkhir = -1;
  baris.forEach((r, i) => { if (cocokSemua(r)) iAkhir = i; });
  if (iAkhir < 0) return null;
  // Label dicari di baris header terakhir dulu, lalu baris-baris di atasnya (terdekat dulu),
  // supaya kata di judul halaman (mis. "Daftar Judul ...") tidak terambil sebagai kolom.
  const lapisan = baris.slice(Math.max(0, iAkhir - 4), iAkhir + 1).reverse().map((r) => [...r.butir].sort((a, b) => a.x - b.x));
  const pos = {};
  for (const k of def.kolom) {
    let b = null;
    for (const lap of lapisan) {
      const cocok = lap.filter((x) => k.label.test(normTeks(x.s)));
      if (cocok.length >= (k.ke || 1)) { b = cocok[(k.ke || 1) - 1]; break; }
    }
    if (!b) return null;
    pos[k.nama] = b.x;
  }
  const kolom = def.kolom.map((k) => ({ nama: k.nama, x0: pos[k.nama] + k.geser }));
  if (def.tambahan) kolom.push(...def.tambahan(pos));
  const yAkhir = baris[iAkhir].y;
  return { kolom, kolomNomor: 'no', batasAtas: (r) => Math.abs(r.y - yAkhir) < 0.01 };
}

const bulat = (s) => (/^\d+$/.test(normTeks(s)) ? Number(normTeks(s)) : 0);
const rupiah = (s) => {
  const t = normTeks(s).replace(/\./g, '');
  return /^\d+$/.test(t) ? Number(t) : null;
};
const kode6 = (s) => (/^\d{1,6}$/.test(normTeks(s)) ? normTeks(s).padStart(6, '0') : null);
const kodeDalam = (s) => (normTeks(s).match(/\((\d{6})\)/) || [])[1] || null;
const tanpaKode = (s) => normTeks(normTeks(s).replace(/\(\d{6}\)/g, ''));

/**
 * @returns {{rekap: {kodePT: string, nama: string, perBidang: {[kode: string]: number}, total: number, dana: number|null}[],
 *   judulKita: {bidang: string|null, judul: string, ketua: string, nim: string, dana: number|null}[],
 *   judulSemua: {kodePT: string, pt: string, bidang: string|null, judul: string, ketua: string, nim: string, dana: number|null}[] (semua PT; data publik pengumuman),
 *   grandTotal: {judul: number|null, dana: number|null}, peringatan: string[]}}
 */
export function parsePengumuman(jenis, halaman, kodePT = '002002') {
  const def = DEF[jenis];
  const rekap = [];
  const judulKita = [];
  const judulSemua = [];
  const grandTotal = { judul: null, dana: null };
  const peringatan = [];
  let halRekap = 0;
  let halJudul = 0;
  for (const h of halaman || []) {
    const baris = susunBaris(h.butir || []);
    for (const [bagian, d] of [['rekap', def.rekap], ['judul', def.judul]]) {
      const spek = spekHalaman(d, baris);
      if (!spek) continue;
      const t = barisTabel([h], spek);
      if (bagian === 'rekap') {
        halRekap++;
        for (const r of t.baris) {
          const kode = jenis === 'pimnas' ? kodeDalam(r.pt) : kode6(r.kode);
          if (!kode) { peringatan.push(`Baris rekap no ${r.no} tanpa kode PT dilewati.`); continue; }
          rekap.push({
            kodePT: kode, nama: jenis === 'pimnas' ? tanpaKode(r.pt) : normTeks(r.pt),
            perBidang: Object.fromEntries(def.bidang.map((k) => [k, bulat(r[k])])),
            total: bulat(r.total), dana: jenis === 'pimnas' ? null : rupiah(r.dana),
          });
        }
        for (const tot of t.total) {
          if (Object.values(tot).some((v) => /grand total/i.test(v))) {
            grandTotal.judul = rupiah(tot.total) ?? grandTotal.judul; // "1.590" -> 1590
            grandTotal.dana = rupiah(tot.dana) ?? grandTotal.dana;
          }
        }
      } else {
        halJudul++;
        // sebagian PDF (insentif) hanya mencantumkan Grand Total dana di lampiran daftar judul
        for (const tot of t.total) {
          if (Object.values(tot).some((v) => /grand total/i.test(v)) && grandTotal.dana === null) grandTotal.dana = rupiah(tot.dana);
        }
        for (const r of t.baris) {
          const kode = jenis === 'pimnas' ? kodeDalam(r.pt) : kode6(r.kode);
          if (!kode) continue;
          let ketua = normTeks(r.ketua);
          let nim = normTeks(r.nim);
          if (jenis === 'pimnas') {
            const m = ketua.match(/^(.*?)\s*\((\d+)\)\s*$/);
            if (m) { ketua = normTeks(m[1]); nim = m[2]; }
          }
          const j = { bidang: normBidang(r.bidang), judul: normTeks(r.judul), ketua, nim, dana: jenis === 'pimnas' ? null : rupiah(r.dana) };
          judulSemua.push({ kodePT: kode, pt: jenis === 'pimnas' ? tanpaKode(r.pt) : normTeks(r.pt), ...j });
          if (kode === kodePT) judulKita.push(j);
        }
      }
      break;
    }
  }
  if (!halRekap) peringatan.push('Tabel rekap perguruan tinggi tidak ditemukan di PDF ini.');
  if (!halJudul) peringatan.push('Tabel daftar judul tidak ditemukan di PDF ini.');
  const kita = rekap.find((r) => r.kodePT === kodePT);
  if (halRekap && !kita) peringatan.push(`Kode PT ${kodePT} tidak ditemukan di rekap.`);
  // pemeriksaan jumlah: menangkap baris yang hilang/tergeser saat membaca tabel PDF
  const jumlahRekap = rekap.reduce((n, r) => n + r.total, 0);
  if (grandTotal.judul !== null && grandTotal.judul !== jumlahRekap) {
    peringatan.push(`Jumlah judul di rekap (${jumlahRekap}) tidak sama dengan Grand Total PDF (${grandTotal.judul}); periksa hasil pembacaan.`);
  }
  if (kita && halJudul && judulKita.length !== kita.total) {
    peringatan.push(`Daftar judul PT kita berisi ${judulKita.length} baris, sedangkan rekap mencatat ${kita.total}; periksa hasil pembacaan.`);
  }
  return { rekap, judulKita, judulSemua, grandTotal, peringatan };
}
