// Halaman "Unggah Data": seret-lepas file, deteksi jenis, laporan pembersihan.
import { deteksiWorkbook, JENIS, JENIS_WORKBOOK } from '../core/deteksi.js';
import { dariSheet, gabungArsip, bangunArsip, keSheet } from '../core/arsip.js';
import { parseRiwayatKsn, parsePrestasiPimnas } from '../core/riwayat.js';
import { normJudul } from '../core/teks.js';
import { dariTemplateExcel, pesertaDariState } from '../core/awarding.js';
import { simpanIsian, muatIsian } from '../io/simpanAwarding.js';
import * as lokal from '../io/simpanLokal.js';
import { parseDataTim } from '../core/dataTim.js';
import { bersihkan } from '../core/bersih.js';
import { bernilai } from '../core/review.js';
import { parseReview } from '../core/review.js';
import { parsePerangkingan } from '../core/perangkingan.js';
import { parseDataTimRingkas } from '../core/dataTimRingkas.js';
import { timReview, bedaNilai, tahunDataset, judulPT } from './turunan.js';
import { parseCalonAkun } from '../core/calonAkun.js';
import { turunan } from './turunan.js';
import { bacaTempelan } from '../core/tempelan.js';
import { kenaliTempelan, normalkanBaris, gabungTempelan } from '../core/simbelmawa.js';
import { BIDANG } from '../core/bidang.js';
import { ambil, setel, kosongkan, keluarDariContoh, setelTahun } from '../state.js';
import { bacaFile } from '../io/bacaFile.js';
import { unduhSheet } from '../io/unduh.js';
import { bacaPdf } from '../io/bacaPdf.js';
import { deteksiPdf, parsePengumuman } from '../core/pengumuman.js';
import { deteksiPenilaian, parsePenilaian } from '../core/penilaian.js';
import { parseDataHmd } from '../core/hmd.js';
import { el, tabel, judulHalaman } from './komponen.js';
import { ikon } from './ikon.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
export const LABEL_PDF = {
  pendanaan: 'PDF pengumuman skema pendanaan (Kemdiktisaintek)',
  insentif: 'PDF pengumuman skema insentif (Kemdiktisaintek)',
  pimnas: 'PDF pengumuman peserta PIMNAS (Kemdiktisaintek)',
  penilaian: 'PDF Hasil Penilaian (Simbelmawa)',
};

/** Tempelan tabel dari Simbelmawa (daftar usulan atau pelaporan): digabung ke tempelan sebelumnya. */
export function prosesTempelan({ html, teks } = {}, opsi = {}) {
  if (!opsi.dariContoh) keluarDariContoh();
  const tabel = bacaTempelan({ html, teks });
  const jenis = kenaliTempelan(tabel);
  if (!jenis) return { jenis: null, jumlah: 0, peringatan: ['Teks yang ditempel bukan tabel Simbelmawa (daftar usulan, rekap tahapan, pelaksanaan, pelaporan, atau registrasi PIMNAS).'] };
  const n = normalkanBaris(jenis, tabel);
  if (n.tolak) return { jenis: null, jumlah: 0, peringatan: [n.tolak] };
  if (!n.baris.length) return { jenis: null, jumlah: 0, peringatan: ['Tabel Simbelmawa dikenali, tetapi tidak ada baris tim yang terbaca. Coba salin ulang barisnya.'] };
  const lama = { usulan: [], pelaporan: [], rekapTahapan: [], pelaksanaan: [], pimnas: [], ...(ambil().simbelmawa || {}) };
  setel('simbelmawa', { ...lama, [jenis]: gabungTempelan(lama[jenis], n.baris) });
  return { jenis, jumlah: n.baris.length, peringatan: n.peringatan };
}

const LABEL_TEMPELAN = { usulan: 'daftar usulan', pelaporan: 'pelaporan', rekapTahapan: 'rekap tahapan', pelaksanaan: 'pelaksanaan kegiatan', pimnas: 'registrasi PIMNAS' };
export const labelTempelan = (jenis) => LABEL_TEMPELAN[jenis] || jenis;

export function kosongkanTempelan() {
  setel('simbelmawa', null);
}

/** Kenali dan baca PDF pengumuman, simpan ke state. Dari daftar judul hanya baris PT kita yang disimpan. */
export function prosesPdf(namaBerkas, halaman, opsi = {}) {
  if (!opsi.dariContoh) keluarDariContoh();
  if (deteksiPenilaian(halaman)) {
    const p = parsePenilaian(halaman);
    if (!p.proposal.length) return { jenis: null, peringatan: [`"${namaBerkas}": tidak ada proposal yang terbaca dari PDF Hasil Penilaian ini. Data sebelumnya tidak diubah.`] };
    const lama = ambil().penilaian;
    const gabung = lama && lama.tahun === p.tahun;
    const peringatan = [...p.peringatan];
    if (lama && !gabung) peringatan.push(`Hasil Penilaian PKM ${lama.tahun ?? '?'} (${lama.berkas}) diganti dengan PKM ${p.tahun ?? '?'} ("${namaBerkas}").`);
    // PDF pendanaan dan insentif dari Simbelmawa terpisah: gabungkan (NIM yang sama diganti)
    const per = new Map([...(gabung ? lama.proposal : []), ...p.proposal].map((x) => [x.nim, x]));
    const daftarBerkas = gabung ? lama.berkas.split(', ') : [];
    if (!daftarBerkas.includes(namaBerkas)) daftarBerkas.push(namaBerkas);
    setel('penilaian', { berkas: daftarBerkas.join(', '), tahun: p.tahun, proposal: [...per.values()], peringatan: [...(gabung ? lama.peringatan : []), ...peringatan] });
    return { jenis: 'penilaian', peringatan };
  }
  const jenis = deteksiPdf(halaman);
  if (!jenis) {
    return { jenis: null, peringatan: [`"${namaBerkas}": jenis PDF tidak dikenali. Gunakan PDF pengumuman skema pendanaan, skema insentif, atau peserta PIMNAS dari Kemdiktisaintek, atau PDF Hasil Penilaian dari Simbelmawa.`] };
  }
  const p = parsePengumuman(jenis, halaman, ambil().kodePT);
  if (!p.rekap.length) {
    // jangan menimpa unggahan sebelumnya yang benar dengan hasil kosong
    return { jenis: null, peringatan: [`"${namaBerkas}": tabel rekap perguruan tinggi tidak terbaca dari PDF ini (mungkin hasil scan atau format berubah). Data sebelumnya tidak diubah.`] };
  }
  setel(jenis, { berkas: namaBerkas, rekap: p.rekap, judulKita: p.judulKita, judulSemua: p.judulSemua, grandTotal: p.grandTotal, peringatan: p.peringatan, kodePT: ambil().kodePT });
  return { jenis, peringatan: p.peringatan };
}

const idDinilai = (s) => { const t = timReview(s); return t ? new Set(t.filter(bernilai).map((x) => x.id)) : null; };

/** Deteksi, parse, bersihkan, simpan ke state. @returns {{jenis: string|null, peringatan: string[]}} */
/** Gabungkan arsip (satu/beberapa tahun) atau database manual KSN ke database antar-tahun di memori. */
function prosesDatabase(namaBerkas, sheets, jenis) {
  const r = jenis === 'arsip' ? dariSheet(sheets) : (() => { const p = parseRiwayatKsn(sheets); return { ok: p.db.size > 0, db: p.db, pesan: p.peringatan.join(' '), peringatan: p.peringatan }; })();
  if (!r.ok) return { jenis: null, peringatan: [`"${namaBerkas}": ${r.pesan || 'tidak ada tahun yang bisa dibaca.'}`] };
  let db = ambil().basisData || new Map();
  const peringatan = [...(r.peringatan || [])];
  for (const arsip of r.db.values()) {
    const g = gabungArsip(db, arsip);
    db = g.db;
    if (g.diganti) peringatan.push(`Data ${arsip.tahun} di database menggantikan data ${arsip.tahun} sebelumnya.`);
  }
  setel('basisData', db);
  return { jenis, peringatan, tahun: [...r.db.keys()], simpan: simpanBilaAktif(db) };
}

/**
 * Simpan database ke laptop bila pengguna menyalakan "Simpan di laptop ini" (asinkron; galat hanya dicatat).
 * Tidak pernah saat dashboard berisi data contoh, supaya database asli yang tersimpan tidak tertimpa data sintetis.
 * @returns {boolean} true bila penyimpanan dimulai
 */
export function simpanBilaAktif(db, idb = globalThis.indexedDB) {
  if (!lokal.aktif() || ambil().contoh) return false;
  return lokal.simpan(db, idb).then((h) => {
    if (!h.ok) lokal.setelAktif(false); // jangan biarkan pengguna mengira data tersimpan
    return h;
  });
}

/** Hapus data yang diunggah (tahun berjalan); database antar-tahun tetap. */
export function kosongkanUnggahan() {
  kosongkan({ pertahankanDatabase: true });
}

/** Pesan untuk hasil simpan otomatis (Promise dari simpanBilaAktif) bila gagal. */
async function pesanSimpan(p) {
  if (!p) return;
  const h = await p;
  if (!h.ok) pesanTerakhir.push({ jenis: 'galat', teks: `${h.pesan} "Simpan di laptop ini" dimatikan.` });
}

/** Masukkan data tahun yang sedang dimuat ke database antar-tahun. */
export function masukkanTahunIni() {
  let arsip = bangunArsip(ambil());
  // tanpa isian awarding tahun ini, medali yang sudah ada di database (mis. dari rekap prestasi) dipertahankan
  const lama = ambil().basisData?.get(arsip.tahun);
  if (!arsip.medali.length && lama?.medali?.length) arsip = { ...arsip, medali: lama.medali };
  const g = gabungArsip(ambil().basisData || new Map(), arsip);
  setel('basisData', g.db);
  return { tahun: arsip.tahun, jumlah: arsip.tim.length, diganti: g.diganti, simpan: simpanBilaAktif(g.db) };
}

export function prosesWorkbook(namaBerkas, sheets, opsi = {}) {
  if (!opsi.dariContoh) keluarDariContoh();
  const d = deteksiWorkbook(sheets);
  if (!d.jenis) {
    return { jenis: null, peringatan: [`"${namaBerkas}": format tidak dikenali. Gunakan ekspor Data Tim atau Laporan Review dari SIM Puspresnas, Excel pengumuman calon akun Simbelmawa, atau templat/form Data HMD.`] };
  }
  if (d.jenis === 'arsip' || d.jenis === 'riwayatKsn') return prosesDatabase(namaBerkas, sheets, d.jenis);
  if (d.jenis === 'prestasiPimnas') {
    const nb = String(namaBerkas);
    const tahun = Number((nb.match(/\((20\d\d)\)/) || nb.match(/(20\d\d)/) || [])[1]) || tahunDataset(ambil());
    const { kita } = pesertaDariState(ambil());
    if (!kita) return { jenis: null, peringatan: [`"${namaBerkas}": PT kita belum dikenal (isi kode PT di halaman Pendanaan atau unggah PDF pengumuman).`] };
    const m = parsePrestasiPimnas(sheets, { tahun, ptKita: kita });
    if (!m.length) return { jenis: null, peringatan: [`"${namaBerkas}": tidak ada medali yang terbaca (periksa kolom "Judul PKM" dan "Juara"). Database tidak diubah.`] };
    let db = ambil().basisData || new Map();
    const lama = db.get(tahun) || { tahun, tim: [], anggota: [], pt: [], medali: [] };
    const perJudul = new Map(lama.tim.map((t) => [normJudul(t.judul), t.id]));
    const medali = [...(lama.medali || []).filter((x) => x.pt !== kita), ...m.map(({ judul, ...x }) => ({ ...x, idTim: perJudul.get(normJudul(judul)) || null }))];
    db = new Map(db).set(tahun, { ...lama, medali });
    db = new Map([...db.entries()].sort((a, b) => a[0] - b[0]));
    setel('basisData', db);
    return { jenis: 'prestasiPimnas', tahun: [tahun], peringatan: [`${m.length} medali ${kita} tahun ${tahun} dimasukkan ke database (tahun dibaca dari nama berkas).`], simpan: simpanBilaAktif(db) };
  }
  if (d.jenis === 'awarding') {
    const tahun = tahunDataset(ambil());
    const isian = { ...dariTemplateExcel(sheets), tahun };
    const contoh = opsi.dariContoh || ambil().contoh;
    const ada = !contoh && ((ambil().awarding?.tahun === tahun && Object.keys(ambil().awarding.entri).length) || Object.keys(muatIsian(tahun)?.entri || {}).length);
    if (ada && !globalThis.confirm(`Isian awarding PKM ${tahun} yang sudah ada akan diganti isi "${namaBerkas}". Lanjutkan?`)) {
      return { jenis: 'awarding', peringatan: [`Impor "${namaBerkas}" dibatalkan; isian awarding tidak diubah.`] };
    }
    setel('awarding', isian);
    if (!contoh) simpanIsian(tahun, isian);
    return { jenis: 'awarding', peringatan: [`${Object.keys(isian.entri).length} kelas terisi; buka halaman Awarding PIMNAS.`] };
  }
  const baris = sheets[d.sheet];
  if (d.jenis === 'dataTim' || d.jenis === 'dataTimRingkas') {
    const ringkas = d.jenis === 'dataTimRingkas';
    const p = ringkas ? parseDataTimRingkas(baris) : parseDataTim(baris);
    const b = bersihkan(p.tim, { dinilai: idDinilai(ambil()) });
    setel('dataTim', {
      berkas: namaBerkas, sheet: d.sheet, mentah: p.tim, bersih: b.bersih, dibuang: b.dibuang,
      judulBedaBidang: b.judulBedaBidang, peringatan: [...d.peringatan, ...p.peringatan],
      format: ringkas ? 'ringkas' : 'lengkap', anggota: ringkas ? p.anggota : null, pembimbing: ringkas ? p.pembimbing : null,
    });
    return { jenis: d.jenis, peringatan: [...d.peringatan, ...p.peringatan] };
  }
  if (d.jenis === 'dataHmdTemplat' || d.jenis === 'dataHmdForm') {
    const jenis = d.jenis === 'dataHmdTemplat' ? 'templat' : 'form';
    const h = parseDataHmd(baris, jenis);
    const lama = ambil().dataHmd;
    const peringatan = [...d.peringatan, ...h.peringatan];
    if (jenis === 'form' && lama) {
      // form tidak memuat nilai poin 1–2 dari panitia: pertahankan yang sudah ada
      let n = 0;
      for (const [kode, x] of Object.entries(h.hmd)) {
        const l = lama.hmd[kode];
        if (l && (l.poin1 !== null || l.poin2 !== null)) { x.poin1 = l.poin1; x.poin2 = l.poin2; n++; }
      }
      if (n) peringatan.push(`Nilai poin 1 dan 2 (panitia) untuk ${n} HMD dipertahankan dari Data HMD sebelumnya (${lama.berkas}).`);
    }
    setel('dataHmd', { berkas: namaBerkas, sheet: d.sheet, jenis, hmd: h.hmd, peringatan });
    return { jenis: d.jenis, peringatan };
  }
  if (d.jenis === 'calonAkun') {
    const c = parseCalonAkun(baris);
    setel('calonAkun', { berkas: namaBerkas, sheet: d.sheet, calon: c.calon, peringatan: [...d.peringatan, ...c.peringatan] });
    return { jenis: d.jenis, peringatan: [...d.peringatan, ...c.peringatan] };
  }
  const r = d.jenis === 'perangkingan' ? parsePerangkingan(baris) : parseReview(baris);
  setel(d.jenis, { berkas: namaBerkas, sheet: d.sheet, tim: r.tim, peringatan: [...d.peringatan, ...r.peringatan] });
  const beda = bedaNilai(ambil());
  const catatanBeda = beda ? [`${beda} ID Tim berbeda nilai rata-rata antara Perangkingan dan Laporan Review; nilai dari Perangkingan yang dipakai.`] : [];
  // duplikat: simpan yang sudah dinilai — bersihkan ulang Data Tim yang sudah dimuat
  const dt = ambil().dataTim;
  if (dt) {
    const b = bersihkan(dt.mentah, { dinilai: idDinilai(ambil()) });
    setel('dataTim', { ...dt, bersih: b.bersih, dibuang: b.dibuang, judulBedaBidang: b.judulBedaBidang });
  }
  return { jenis: d.jenis, peringatan: [...d.peringatan, ...r.peringatan, ...catatanBeda] };
}

let pesanTerakhir = [];

async function terimaFile(files, gambarUlang) {
  pesanTerakhir = [];
  for (const f of files) {
    try {
      if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
        pesanTerakhir.push({ jenis: 'ok', teks: `Memproses PDF "${f.name}"… (PDF besar bisa beberapa detik)` });
        gambarUlang();
        await new Promise((r) => setTimeout(r, 30)); // beri waktu pesan tampil sebelum pembacaan PDF
        const h = prosesPdf(f.name, (await bacaPdf(f)).halaman);
        pesanTerakhir.pop();
        if (h.jenis) pesanTerakhir.push({ jenis: 'ok', teks: `"${f.name}" dimuat sebagai ${LABEL_PDF[h.jenis]}.` });
        h.peringatan.forEach((p) => pesanTerakhir.push({ jenis: h.jenis ? 'peringatan' : 'galat', teks: p }));
        continue;
      }
      const h = prosesWorkbook(f.name, await bacaFile(f));
      if (h.jenis) pesanTerakhir.push({ jenis: 'ok', teks: `"${f.name}" dimuat sebagai ${(JENIS[h.jenis] || JENIS_WORKBOOK[h.jenis]).label}${h.tahun ? ` (tahun ${h.tahun.join(', ')})` : ''}.` });
      h.peringatan.forEach((p) => pesanTerakhir.push({ jenis: h.jenis ? 'peringatan' : 'galat', teks: p }));
      await pesanSimpan(h.simpan);
    } catch (e) {
      pesanTerakhir.push({ jenis: 'galat', teks: `"${f.name}" gagal dibaca: ${e.message}` });
    }
  }
  gambarUlang();
}

function daftarDimuat(s) {
  const baris = [];
  if (s.dataTim) baris.push({ jenis: s.dataTim.format === 'ringkas' ? JENIS.dataTimRingkas.label : JENIS.dataTim.label, berkas: s.dataTim.berkas, sheet: s.dataTim.sheet, jumlah: s.dataTim.mentah.length });
  if (s.review) baris.push({ jenis: JENIS.review.label, berkas: s.review.berkas, sheet: s.review.sheet, jumlah: s.review.tim.length });
  if (s.perangkingan) baris.push({ jenis: JENIS.perangkingan.label, berkas: s.perangkingan.berkas, sheet: s.perangkingan.sheet, jumlah: s.perangkingan.tim.length });
  if (s.calonAkun) baris.push({ jenis: JENIS.calonAkun.label, berkas: s.calonAkun.berkas, sheet: s.calonAkun.sheet, jumlah: s.calonAkun.calon.length });
  if (s.dataHmd) baris.push({ jenis: s.dataHmd.jenis === 'templat' ? JENIS.dataHmdTemplat.label : JENIS.dataHmdForm.label, berkas: s.dataHmd.berkas, sheet: s.dataHmd.sheet, jumlah: Object.keys(s.dataHmd.hmd).length });
  if (s.penilaian) baris.push({ jenis: LABEL_PDF.penilaian, berkas: s.penilaian.berkas, sheet: `PKM ${s.penilaian.tahun ?? '?'}`, jumlah: s.penilaian.proposal.length });
  for (const k of ['pendanaan', 'insentif', 'pimnas']) {
    if (s[k]) baris.push({ jenis: LABEL_PDF[k], berkas: s[k].berkas, sheet: `${s[k].rekap.length} PT`, jumlah: judulPT(s, k).length });
  }
  return tabel([
    { kunci: 'jenis', label: 'Jenis data' }, { kunci: 'berkas', label: 'Berkas' },
    { kunci: 'sheet', label: 'Sheet' }, { kunci: 'jumlah', label: 'Jumlah tim' },
  ], baris);
}

function laporanPembersihan(dt) {
  if (!dt) return el('p', { class: 'kosong' }, 'Unggah Data Tim untuk melihat laporan pembersihan.');
  const ALASAN = { 'uji-coba': 'Entri uji coba', duplikat: 'Duplikat judul + bidang' };
  const dibuang = dt.dibuang.map((d) => ({
    id: d.tim.id, judul: d.tim.judul, bidang: NAMA_BIDANG[d.tim.bidang] || d.tim.bidangAsli,
    alasan: ALASAN[d.alasan], keterangan: d.keterangan,
  }));
  const beda = dt.judulBedaBidang.flatMap((g, i) => g.map((t) => ({
    grup: i + 1, id: t.id, judul: t.judul, bidang: NAMA_BIDANG[t.bidang] || t.bidangAsli,
  })));
  const nUji = dt.dibuang.filter((d) => d.alasan === 'uji-coba').length;
  return el('div', {},
    el('p', {}, `${dt.mentah.length.toLocaleString('id-ID')} pendaftar → ${nUji} entri uji coba dibuang → `,
      `${(dt.dibuang.length - nUji)} duplikat dibuang → `, el('strong', {}, `${dt.bersih.length.toLocaleString('id-ID')} tim bersih`), '.'),
    tabel([
      { kunci: 'id', label: 'ID Tim', ringkas: true }, { kunci: 'judul', label: 'Judul' }, { kunci: 'bidang', label: 'Bidang' },
      { kunci: 'alasan', label: 'Alasan' }, { kunci: 'keterangan', label: 'Keterangan' },
    ], dibuang, { namaUnduh: 'laporan-pembersihan', namaLembar: 'Dibuang' }),
    el('h3', {}, 'Judul sama dengan bidang berbeda (tetap dihitung)'),
    tabel([
      { kunci: 'grup', label: 'Grup' }, { kunci: 'id', label: 'ID Tim', ringkas: true }, { kunci: 'judul', label: 'Judul' }, { kunci: 'bidang', label: 'Bidang' },
    ], beda, { namaUnduh: 'judul-beda-bidang', namaLembar: 'Judul beda bidang' }));
}

function laporanCalon(s) {
  const { cocok } = turunan(s);
  if (!cocok) return null;
  const baris = cocok.takCocok.map((c) => ({ no: c.no, bidang: NAMA_BIDANG[c.bidang] || c.bidangAsli, judul: c.judul, ketua: c.ketua }));
  return el('div', {},
    el('h3', {}, 'Calon akun yang tidak cocok dengan Data Tim'),
    el('p', {}, `${cocok.cocok.length.toLocaleString('id-ID')} dari ${s.calonAkun.calon.length.toLocaleString('id-ID')} calon cocok dengan tim bersih `,
      '(dicocokkan lewat judul + bidang, judul saja, lalu nama ketua + bidang).'),
    tabel([{ kunci: 'no', label: 'No' }, { kunci: 'bidang', label: 'Bidang' }, { kunci: 'judul', label: 'Judul' }, { kunci: 'ketua', label: 'Ketua' }],
      baris, { namaUnduh: 'calon-akun-tidak-cocok', namaLembar: 'Tidak cocok' }));
}

/** Arsip tahunan dan database antar-tahun. */
function bagianArsip(s, gambar) {
  const adaTahunIni = !!(s.dataTim || s.pendanaan || s.insentif || s.pimnas || s.review || s.perangkingan);
  const tahun = tahunDataset(s);
  const db = s.basisData;
  return el('section', { class: 'panel bagian' },
    el('h2', {}, ikon('database'), 'Arsip dan database antar-tahun'),
    el('p', { class: 'catatan' }, `Simpan data PKM ${tahun} sebagai arsip Excel bertabel, atau masukkan ke database supaya bisa dibandingkan dengan tahun lain di halaman Database dan Perbandingan. `,
      'Arsip berisi data pribadi (nama dan NRP anggota tim): simpan hanya di penyimpanan internal KSN.'),
    el('div', { class: 'aksi-judul' },
      el('button', { id: 'tombol-simpan-arsip', class: 'tombol', type: 'button', disabled: adaTahunIni ? null : '',
        onclick: () => unduhSheet(`Arsip PKM ${tahun}`, keSheet(bangunArsip(ambil()))) }, `Simpan arsip ${tahun} (Excel)`),
      el('button', { id: 'tombol-masuk-db', class: 'tombol garis', type: 'button', disabled: adaTahunIni ? null : '',
        onclick: async () => {
          const h = masukkanTahunIni();
          pesanTerakhir = [{ jenis: 'ok', teks: `${h.jumlah.toLocaleString('id-ID')} tim PKM ${h.tahun} ${h.diganti ? 'menggantikan data tahun itu di database' : 'dimasukkan ke database'}.` }];
          gambar();
          await pesanSimpan(h.simpan);
          gambar();
        } }, `Masukkan ${tahun} ke database`)),
    el('p', { class: 'kecil' }, db?.size
      ? `Database berisi ${db.size} tahun: ${[...db.keys()].join(', ')}. Buka halaman Database atau Perbandingan.`
      : 'Database masih kosong. Unggah arsip tahunan atau database manual KSN (sheet "Pendanaan 2023", "PIMNAS 2023", dan seterusnya), atau masukkan tahun ini.'));
}

export function render(wadah) {
  const gambar = () => {
    const s = ambil();
    const input = el('input', { type: 'file', multiple: '', accept: '.xlsx,.xls,.csv,.pdf', id: 'pilih-file', class: 'tersembunyi',
      onchange: (e) => terimaFile([...e.target.files], gambar) });
    const zona = el('label', { class: 'zona-unggah', for: 'pilih-file',
      ondragover: (e) => { e.preventDefault(); zona.classList.add('aktif'); },
      ondragleave: () => zona.classList.remove('aktif'),
      ondrop: (e) => { e.preventDefault(); zona.classList.remove('aktif'); terimaFile([...e.dataTransfer.files], gambar); } },
      ikon('unggah', { kelas: 'ikon-besar' }), el('strong', {}, 'Seret file ke sini'), el('span', {}, 'atau klik untuk memilih file Excel atau PDF. Bisa beberapa sekaligus.'),
      el('span', { class: 'kecil' }, 'Jenis file dikenali otomatis: Data Tim dan Laporan Review (SIM Puspresnas), Excel calon akun Simbelmawa, templat/form Data HMD, PDF pengumuman pendanaan, insentif, serta PIMNAS (Kemdiktisaintek), dan PDF Hasil Penilaian (Simbelmawa).'));
    const peringatan = ['dataTim', 'review', 'perangkingan', 'calonAkun', 'pendanaan', 'insentif', 'pimnas', 'dataHmd', 'penilaian'].flatMap((k) => s[k]?.peringatan || []);
    wadah.replaceChildren(...[
      judulHalaman('Unggah data', 'Seret ekspor SIM Puspresnas dan PDF pengumuman, atau tempel tabel dari Simbelmawa.'),
      el('div', { class: 'baris-isian' },
        el('label', { for: 'tahun-dataset' }, 'Tahun data (PKM): '),
        el('input', { type: 'number', id: 'tahun-dataset', class: 'isian-kecil', min: '2018', max: '2099', value: String(tahunDataset(s)),
          onchange: (e) => { setelTahun(e.target.value); gambar(); } }),
        el('span', { class: 'kecil' }, s.tahun ? ' (diisi manual)' : ' (otomatis dari Data Tim; ekspor SIM terbaru tidak mencantumkan tahun — ubah bila perlu)')),
      zona, input,
      pesanTerakhir.length ? el('ul', { class: 'pesan' }, pesanTerakhir.map((p) => el('li', { class: p.jenis }, p.teks))) : null,
      el('h3', {}, 'Data yang sudah dimuat'),
      daftarDimuat(s),
      peringatan.length ? el('div', {}, el('h3', {}, 'Peringatan'), el('ul', { class: 'pesan' }, peringatan.map((p) => el('li', { class: 'peringatan' }, p)))) : null,
      bagianArsip(s, gambar),
      el('h3', {}, 'Laporan Pembersihan'),
      laporanPembersihan(s.dataTim),
      laporanCalon(s),
      el('h3', {}, 'Tempel dari Simbelmawa'),
      el('p', { class: 'catatan' }, 'Di Simbelmawa (akun operator PT), seleksi tabel di Beranda (Rekap Tahapan), Identitas Usulan (per bidang), Pelaksanaan Kegiatan, Pelaporan Kegiatan, atau PIMNAS → Registrasi Peserta, tekan Ctrl+C, lalu klik kotak di bawah dan tekan Ctrl+V. Tempel per halaman boleh berulang; tim yang sama diperbarui, tidak digandakan.'),
      el('textarea', { id: 'tempel-simbel', class: 'kotak-tempel', rows: '3', placeholder: 'Klik di sini lalu tekan Ctrl+V…', 'aria-label': 'Kotak tempel Simbelmawa',
        onpaste: (e) => {
          e.preventDefault();
          const cd = e.clipboardData;
          const h = prosesTempelan({ html: cd?.getData('text/html') || '', teks: cd?.getData('text/plain') || '' });
          pesanTerakhir = h.jenis
            ? [{ jenis: 'ok', teks: `${h.jumlah} baris ${labelTempelan(h.jenis)} Simbelmawa ditempel.` }, ...h.peringatan.map((t) => ({ jenis: 'peringatan', teks: t }))]
            : h.peringatan.map((t) => ({ jenis: 'galat', teks: t }));
          gambar();
        } }),
      s.simbelmawa ? el('div', { class: 'baris-isian' },
        el('span', {}, `Tersimpan: ${[['usulan', 'tim usulan'], ['rekapTahapan', 'baris rekap tahapan'], ['pelaksanaan', 'tim pelaksanaan'], ['pelaporan', 'tim pelaporan'], ['pimnas', 'tim PIMNAS']]
          .filter(([k]) => s.simbelmawa[k]?.length).map(([k, l]) => `${s.simbelmawa[k].length} ${l}`).join(', ')}.`),
        el('button', { class: 'tombol kecil', type: 'button', onclick: () => { kosongkanTempelan(); gambar(); } }, 'Kosongkan tempelan')) : null,
      el('div', { class: 'aksi-bawah' },
        el('button', { id: 'tombol-hapus-unggahan', class: 'tombol bahaya', type: 'button', onclick: () => { pesanTerakhir = []; kosongkanUnggahan(); gambar(); } }, 'Hapus data yang diunggah'),
        el('span', { class: 'kecil' }, ' Database antar-tahun tidak ikut terhapus; kelola di halaman Database.')),
    ].filter(Boolean));
  };
  gambar();
}
