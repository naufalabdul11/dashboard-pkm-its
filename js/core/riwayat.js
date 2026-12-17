// Impor riwayat dari database manual KSN ("Database Pendanaan & PIMNAS 3 Tahun Terakhir.xlsx"):
// sheet "Pendanaan YYYY" dan "PIMNAS YYYY", satu blok per tim (baris ber-Judul = ketua, baris berikutnya = anggota).
import { normTeks } from './teks.js';
import { normBidang } from './bidang.js';
import { departemenDariNrp, cariDepartemen } from './rujukan.js';
import { TIDAK_DIKENAL } from './agregasi.js';
import { TABEL } from './arsip.js';

const POLA_SHEET = /^(Pendanaan|PIMNAS)\s+(\d{4})$/;
const INSENTIF = new Set(['AI', 'GFT']);

/** 'RE2' -> {bidang:'RE', kelas:'2'}; 'PKM-K (4)' -> {bidang:'K', kelas:'4'}; tak dikenal -> {null, null}. */
export function bidangKelas(teks) {
  const t = normTeks(teks).toUpperCase();
  const m = t.match(/^(?:PKM)?[-\s]*([A-Z]+)\s*\(?\s*(\d+)?\s*\)?$/);
  const bidang = m ? normBidang(m[1]) : null;
  return bidang ? { bidang, kelas: m[2] ?? null } : { bidang: null, kelas: null };
}

/** Sheet riwayat KSN ada di workbook ini? */
export function adaSheetRiwayat(sheets) {
  return Object.keys(sheets || {}).some((n) => POLA_SHEET.test(normTeks(n)));
}

const teksNrp = (v) => (typeof v === 'number' ? String(Math.round(v)) : normTeks(v));
const kunciJudul = (s) => normTeks(s).toLowerCase();

function kolom(kepala) {
  const h = kepala.map((x) => normTeks(x));
  const cari = (...cal) => { for (const c of cal) { const i = h.indexOf(c); if (i >= 0) return i; } return -1; };
  return {
    judul: h.findIndex((x) => /^judul/i.test(x)),
    bidang: h.findIndex((x) => /^bidang/i.test(x)),
    kelas: cari('Kelas PIMNAS'),
    nama: cari('Nama', 'Nama Mahasiswa', 'Mahasiswa'),
    nrp: cari('NRP', 'NIM'),
    departemen: cari('Departemen'),
    kode: cari('Kode Tim'),
  };
}

/**
 * @param {{[nama: string]: any[][]}} sheets
 * @returns {{db: Map<number, {tahun:number, tim:object[], anggota:object[], pt:object[]}>, peringatan: string[]}}
 */
export function parseRiwayatKsn(sheets) {
  const peringatan = [];
  const perTahun = new Map(); // tahun -> {pendanaan: blok[], pimnas: blok[]}
  for (const [nama, aoa] of Object.entries(sheets || {})) {
    const m = normTeks(nama).match(POLA_SHEET);
    if (!m) continue;
    const jenis = m[1] === 'PIMNAS' ? 'pimnas' : 'pendanaan';
    const tahun = Number(m[2]);
    const semua = (aoa || []).filter((r) => r && r.some((v) => v !== null && v !== undefined && v !== ''));
    // kepala = baris (dalam 10 baris pertama) yang memuat kolom Judul dan Bidang; baris judul/tanda di atasnya dilewati
    const iKepala = Math.max(0, semua.slice(0, 10).findIndex((r) => r.some((x) => /^judul/i.test(normTeks(x))) && r.some((x) => /^bidang/i.test(normTeks(x)))));
    const kepala = semua[iKepala] || [];
    const isi = semua.slice(iKepala + 1);
    const c = kolom(kepala);
    if (c.judul < 0) { peringatan.push(`Sheet "${nama}": kolom Judul tidak ditemukan, sheet dilewati.`); continue; }
    if (c.nama < 0 || c.bidang < 0) { peringatan.push(`Sheet "${nama}": kolom Nama atau Bidang tidak ditemukan, sheet dilewati.`); continue; }
    const blok = [];
    for (const r of isi) {
      if (normTeks(r[c.judul])) {
        const bk = bidangKelas(r[c.bidang]);
        const kelasTeks = c.kelas >= 0 ? bidangKelas(r[c.kelas]).kelas ?? normTeks(r[c.kelas]).match(/(\d+)\s*$/)?.[1] ?? null : null;
        if (!bk.bidang) peringatan.push(`Sheet "${nama}": bidang "${normTeks(r[c.bidang])}" tidak dikenali (judul "${normTeks(r[c.judul])}").`);
        blok.push({ judul: normTeks(r[c.judul]), bidang: bk.bidang, kelas: kelasTeks ?? bk.kelas, kode: c.kode >= 0 ? normTeks(r[c.kode]) : '', anggota: [] });
      }
      const b = blok[blok.length - 1];
      if (b && normTeks(r[c.nama])) b.anggota.push({ nama: normTeks(r[c.nama]), nrp: c.nrp >= 0 ? teksNrp(r[c.nrp]) : '', departemen: c.departemen >= 0 ? normTeks(r[c.departemen]) : '' });
    }
    if (!perTahun.has(tahun)) perTahun.set(tahun, { pendanaan: null, pimnas: null });
    perTahun.get(tahun)[jenis] = blok;
  }
  const db = new Map();
  for (const tahun of [...perTahun.keys()].sort((a, b) => a - b)) {
    const { pendanaan, pimnas } = perTahun.get(tahun);
    const tim = [];
    const anggota = [];
    const perJudul = new Map();
    const perNrp = new Map();
    const tambah = (b, sumberSheet) => {
      const ketua = b.anggota[0] || null;
      const d = (ketua && (departemenDariNrp(ketua.nrp) || cariDepartemen(ketua.departemen))) || null;
      const r = Object.fromEntries(TABEL.tim.map((x) => [x.kunci, null]));
      Object.assign(r, {
        tahun, id: `R${tahun}-${sumberSheet === 'pimnas' ? 'M' : 'D'}${b.kode || tim.length + 1}`, judul: b.judul, bidang: b.bidang,
        departemen: d?.departemen ?? TIDAK_DIKENAL, fakultas: d?.fakultas ?? TIDAK_DIKENAL, hmd: d?.hmd ?? TIDAK_DIKENAL, sumber: 'riwayat',
        didanai: pendanaan ? false : null, insentif: pendanaan ? false : null, pimnas: pimnas ? false : null, kelas: null,
      });
      tim.push(r);
      perJudul.set(kunciJudul(b.judul), r);
      if (ketua?.nrp) perNrp.set(ketua.nrp, r);
      b.anggota.forEach((a, i) => anggota.push({ tahun, id: r.id, urutan: i + 1, nama: a.nama, nrp: a.nrp || null, departemen: a.departemen || null }));
      return r;
    };
    for (const b of pendanaan || []) {
      const r = tambah(b, 'pendanaan');
      r[INSENTIF.has(b.bidang) ? 'insentif' : 'didanai'] = true;
    }
    for (const b of pimnas || []) {
      const r = perJudul.get(kunciJudul(b.judul)) || (b.anggota[0]?.nrp && perNrp.get(b.anggota[0].nrp)) || null;
      if (r) { r.pimnas = true; r.kelas = b.kelas; continue; }
      if (pendanaan) peringatan.push(`PIMNAS ${tahun}: tim "${b.judul}" tidak ditemukan di sheet Pendanaan ${tahun}; dicatat sebagai tim PIMNAS saja.`);
      const t = tambah(b, 'pimnas');
      t.pimnas = true;
      t.kelas = b.kelas;
    }
    db.set(tahun, { tahun, tim, anggota, pt: [], medali: [] });
  }
  return { db, peringatan };
}

const MEDALI = { emas: 'emas', perak: 'perak', perunggu: 'perunggu', favorit: 'favorit' };

/** Sheet rekap prestasi kontingen PIMNAS (kolom "Bidang dan Kelas" ... "Juara" dengan sub-kolom Presentasi/Poster)? */
export function cariSheetPrestasi(sheets) {
  for (const [nama, aoa] of Object.entries(sheets || {})) {
    const i = (aoa || []).slice(0, 5).findIndex((r) => (r || []).some((c) => normTeks(c) === 'Bidang dan Kelas') && (r || []).some((c) => normTeks(c) === 'Juara'));
    if (i >= 0) return { nama, i };
  }
  return null;
}

/**
 * Medali PT kita dari rekap prestasi kontingen PIMNAS (bentuk "Rekap Prestasi Kontingen PIMNAS 37 (2024).xlsx").
 * @returns {{tahun, penilaian, bidang, kelas, peringkat, pt, idTim: null, judul}[]}
 */
export function parsePrestasiPimnas(sheets, { tahun, ptKita }) {
  const c = cariSheetPrestasi(sheets);
  if (!c) return [];
  const aoa = sheets[c.nama];
  const h = aoa[c.i].map((x) => normTeks(x));
  const sub = (aoa[c.i + 1] || []).map((x) => normTeks(x).toLowerCase());
  const iB = h.indexOf('Bidang dan Kelas');
  const iJ = h.findIndex((x) => /^judul/i.test(x));
  const kolom = { presentasi: sub.indexOf('presentasi'), poster: sub.indexOf('poster') };
  const hasil = [];
  for (const r of aoa.slice(c.i + 2)) {
    if (!r || !normTeks(r[iJ])) continue;
    const { bidang, kelas } = bidangKelas(r[iB]);
    for (const [penilaian, i] of Object.entries(kolom)) {
      if (i < 0) continue;
      const p = MEDALI[normTeks(r[i]).toLowerCase()];
      if (p) hasil.push({ tahun, penilaian, bidang, kelas, peringkat: p, pt: ptKita, idTim: null, judul: normTeks(r[iJ]) });
    }
  }
  return hasil;
}
