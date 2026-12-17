// Arsip tahunan: model tabel relasional ("siap SQL") untuk menyimpan data satu tahun dan menggabungkan banyak tahun.
// Arsip ditulis sebagai workbook: sheet `meta` + `<tahun>_<tabel>` (satu tahun) atau `<tabel>` berkolom `tahun` (database).
// Data pribadi (nama, NRP) ada di tabel `anggota`: arsip hanya untuk internal KSN.
import { turunan, judulPT, tahunDataset, timReview } from '../ui/turunan.js';
import { departemenDariNrp } from './rujukan.js';
import { normTeks } from './teks.js';
import { TIDAK_DIKENAL } from './agregasi.js';
import { PERINGKAT, normPT, pesertaDariState } from './awarding.js';
import { muatIsian } from '../io/simpanAwarding.js';

export const SKEMA = 'dashboard-pkm-its';
export const VERSI = 1;

const k = (kunci, tipe) => ({ kunci, tipe });
/** Kolom tiap tabel dan tipenya ('angka' | 'teks' | 'ya' = boolean/null). Urutan kolom = urutan di sheet. */
export const TABEL = {
  tim: [k('tahun', 'angka'), k('id', 'teks'), k('judul', 'teks'), k('bidang', 'teks'), k('departemen', 'teks'), k('fakultas', 'teks'),
    k('hmd', 'teks'), k('sumber', 'teks'), k('liga', 'ya'), k('nilai', 'angka'), k('minimal300', 'ya'), k('calonAkun', 'ya'),
    k('akun', 'ya'), k('didanai', 'ya'), k('insentif', 'ya'), k('pimnas', 'ya'), k('kelas', 'teks'), k('dana', 'angka')],
  anggota: [k('tahun', 'angka'), k('id', 'teks'), k('urutan', 'angka'), k('nama', 'teks'), k('nrp', 'teks'), k('departemen', 'teks')],
  pt: [k('tahun', 'angka'), k('jenis', 'teks'), k('kodePT', 'teks'), k('pt', 'teks'), k('total', 'angka'), k('perBidang', 'teks')],
  // opsional (arsip lama tanpa sheet medali tetap sah): peraih medali awarding PIMNAS, semua PT
  medali: [k('tahun', 'angka'), k('penilaian', 'teks'), k('bidang', 'teks'), k('kelas', 'teks'), k('peringkat', 'teks'), k('pt', 'teks'), k('idTim', 'teks')],
};
const NAMA_TABEL = Object.keys(TABEL);
const JENIS_PDF = [['didanai', 'pendanaan'], ['insentif', 'insentif'], ['pimnas', 'pimnas']];

const baris = (tabel, o) => Object.fromEntries(TABEL[tabel].map(({ kunci }) => [kunci, o[kunci] ?? null]));

/**
 * Bangun arsip satu tahun dari state dashboard.
 * @returns {{tahun: number, tim: object[], anggota: object[], pt: object[]}}
 */
export function bangunArsip(s) {
  const tahun = tahunDataset(s);
  const t = turunan(s);
  const adaNilai = !!timReview(s);
  const adaLiga = !!s.dataTim;
  const tim = [];
  const anggota = [];
  const perId = new Map();
  // tahap dari PDF: ID tim Liga yang cocok, dan item yang tidak cocok
  const cocokId = {};
  const takCocok = [];
  for (const [tahap, pdf] of JENIS_PDF) {
    if (!s[pdf]) continue;
    const h = t.hasil[tahap];
    cocokId[tahap] = new Map((h?.cocok || []).map((x) => [x.tim.id, x.item]));
    // judulPT membuat objek baru tiap panggilan: bandingkan dengan kunci, bukan identitas objek
    const kunciItem = (x) => `${normTeks(x.nim)}|${normTeks(x.judul).toLowerCase()}`;
    const sudah = new Set((h?.cocok || []).map((x) => kunciItem(x.item)));
    for (const item of judulPT(s, pdf)) if (!sudah.has(kunciItem(item))) takCocok.push({ tahap, item });
  }
  const akunId = s.simbelmawa?.usulan?.length ? new Set((t.hasil.simbelmawa?.cocok || []).map((x) => x.tim.id)) : null;
  const tahapDari = (tahap, id) => (cocokId[tahap] ? cocokId[tahap].has(id) : null);
  for (const g of t.tim) {
    const danaItem = cocokId.didanai?.get(g.id) || cocokId.insentif?.get(g.id);
    const r = baris('tim', {
      tahun, id: g.id, judul: g.judul, bidang: g.bidang, departemen: g.departemen, fakultas: g.fakultas, hmd: g.hmd, sumber: 'liga',
      liga: true, nilai: g.review?.nilaiRata ?? null, minimal300: adaNilai ? (g.review?.nilaiRata ?? 0) >= 300 : null,
      calonAkun: s.calonAkun ? !!g.calonAkun : null, akun: akunId ? akunId.has(g.id) : null,
      didanai: tahapDari('didanai', g.id), insentif: tahapDari('insentif', g.id), pimnas: tahapDari('pimnas', g.id), dana: danaItem?.dana ?? null,
    });
    tim.push(r);
    perId.set(g.id, r);
    g.anggota.forEach((a, i) => anggota.push(baris('anggota', { tahun, id: g.id, urutan: i + 1, nama: a.nama, nrp: a.nrp, departemen: a.departemen })));
  }
  // tim pengumuman yang tidak cocok dengan tim Liga: satu tim per NIM ketua (atau judul) lintas jenis pengumuman
  const kunciP = new Map();
  for (const { tahap, item } of takCocok) {
    const kunci = normTeks(item.nim) || normTeks(item.judul).toLowerCase();
    let r = kunciP.get(kunci);
    if (!r) {
      const d = departemenDariNrp(item.nim);
      r = baris('tim', {
        tahun, id: `P-${normTeks(item.nim) || kunciP.size + 1}`, judul: item.judul, bidang: item.bidang, departemen: d?.departemen ?? TIDAK_DIKENAL,
        fakultas: d?.fakultas ?? TIDAK_DIKENAL, hmd: d?.hmd ?? TIDAK_DIKENAL, sumber: 'pengumuman', liga: adaLiga ? false : null,
        didanai: cocokId.didanai ? false : null, insentif: cocokId.insentif ? false : null, pimnas: cocokId.pimnas ? false : null,
      });
      kunciP.set(kunci, r);
      tim.push(r);
      anggota.push(baris('anggota', { tahun, id: r.id, urutan: 1, nama: item.ketua, nrp: item.nim, departemen: d?.departemen ?? null }));
    }
    r[tahap] = true;
    if (tahap !== 'pimnas' && r.dana === null) r.dana = item.dana ?? null;
  }
  const pt = [];
  for (const [tahap, pdf] of JENIS_PDF) {
    for (const r of s[pdf]?.rekap || []) {
      pt.push(baris('pt', { tahun, jenis: tahap === 'didanai' ? 'pendanaan' : tahap, kodePT: r.kodePT, pt: r.nama, total: r.total, perBidang: JSON.stringify(r.perBidang || {}) }));
    }
  }
  const medali = [];
  // isian awarding: dari state (tahun yang sama) atau dari penyimpanan browser bila halaman Awarding belum dibuka
  const awarding = s.awarding && (s.awarding.tahun ?? tahun) === tahun ? s.awarding : (s.contoh ? null : muatIsian(tahun));
  if (awarding) {
    const { daftar, kita } = pesertaDariState(s);
    const namaKita = normPT(kita, daftar)?.nama;
    // NIM ketua di PDF -> ID tim arsip: dari pencocokan pengumuman (tim Liga) dan tim pengumuman (P-…); cadangan NRP ketua Liga
    const ketuaKe = new Map(anggota.filter((a) => a.urutan === 1 && a.nrp).map((a) => [normTeks(a.nrp), a.id]));
    for (const c of Object.values(cocokId)) for (const [id, item] of c) if (normTeks(item.nim)) ketuaKe.set(normTeks(item.nim), id);
    for (const [kunci, e] of Object.entries(awarding.entri || {})) {
      const [penilaian, bidang, kelas] = kunci.split('|');
      for (const p of PERINGKAT) {
        const n = normPT(e[p], daftar);
        if (!n) continue;
        const nim = n.nama === namaKita ? normTeks(e.timKita?.[p]) : '';
        medali.push(baris('medali', { tahun, penilaian, bidang, kelas, peringkat: p, pt: n.nama, idTim: nim ? (ketuaKe.get(nim) || `P-${nim}`) : null }));
      }
    }
  }
  return { tahun, tim, anggota, pt, medali };
}

const keAoa = (tabel, rows) => {
  const kol = TABEL[tabel].map((c) => c.kunci);
  return [kol, ...rows.map((r) => kol.map((c) => r[c]))];
};
const meta = () => [['kunci', 'nilai'], ['skema', SKEMA], ['versi', VERSI], ['dibuat', new Date().toISOString().slice(0, 10)]];

/** Arsip satu tahun -> sheet `meta` dan `<tahun>_<tabel>` (array 2D). */
export function keSheet(arsip) {
  return Object.fromEntries([['meta', meta()], ...NAMA_TABEL.map((n) => [`${arsip.tahun}_${n}`, keAoa(n, arsip[n] || [])])]);
}

/** Database (Map tahun -> arsip) -> sheet `meta` dan `<tabel>` berisi semua tahun. */
export function dbKeSheet(db) {
  const tahun = [...db.keys()].sort((a, b) => a - b);
  return Object.fromEntries([['meta', meta()], ...NAMA_TABEL.map((n) => [n, keAoa(n, tahun.flatMap((t) => db.get(t)[n] || []))])]);
}

function nilaiSel(v, tipe) {
  if (v === undefined || v === null || (typeof v === 'string' && !v.trim())) return null;
  if (tipe === 'ya') {
    if (typeof v === 'boolean') return v;
    const t = String(v).trim().toLowerCase();
    if (['true', 'ya', '1'].includes(t)) return true;
    if (['false', 'tidak', '0'].includes(t)) return false;
    return null;
  }
  if (tipe === 'angka') {
    if (typeof v === 'number') return v;
    const t = String(v).trim().replace(/\s/g, '');
    const n = Number(/,\d+$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t);
    return Number.isFinite(n) ? n : null;
  }
  return typeof v === 'number' ? String(v) : String(v);
}

function bacaTabel(tabel, aoa) {
  const [kepala, ...isi] = aoa || [];
  if (!kepala) return { ok: false, pesan: `sheet ${tabel} kosong` };
  const idx = TABEL[tabel].map((c) => kepala.indexOf(c.kunci));
  const kurang = TABEL[tabel].filter((c, i) => idx[i] < 0).map((c) => c.kunci);
  if (kurang.length) return { ok: false, pesan: `kolom arsip tidak lengkap di sheet ${tabel}: ${kurang.join(', ')}` };
  const rows = isi.filter((r) => r && r.some((v) => v !== null && v !== undefined && v !== ''))
    .map((r) => Object.fromEntries(TABEL[tabel].map((c, i) => [c.kunci, nilaiSel(r[idx[i]], c.tipe)])));
  return { ok: true, rows };
}

/**
 * Baca arsip satu tahun atau database (beberapa tahun) dari sheet (array 2D per nama sheet).
 * @returns {{ok: true, db: Map<number, object>} | {ok: false, pesan: string}}
 */
export function dariSheet(sheets) {
  const m = Object.fromEntries((sheets.meta || []).slice(1).filter((r) => r && r[0]).map((r) => [String(r[0]).trim(), r[1]]));
  if (m.skema !== SKEMA) return { ok: false, pesan: 'Berkas ini bukan arsip dashboard (sheet "meta" tidak ditemukan atau skemanya lain).' };
  if (Number(m.versi) > VERSI) return { ok: false, pesan: `Arsip memakai versi skema ${m.versi}, sedangkan dashboard ini hanya memahami versi ${VERSI}. Perbarui dashboard.` };
  const db = new Map();
  const pastikan = (th) => { if (!db.has(th)) db.set(th, { tahun: th, tim: [], anggota: [], pt: [], medali: [] }); return db.get(th); };
  let ada = false;
  for (const [nama, aoa] of Object.entries(sheets)) {
    const mm = nama.match(/^(?:(\d{4})_)?(tim|anggota|pt|medali)$/);
    if (!mm) continue;
    const r = bacaTabel(mm[2], aoa);
    if (!r.ok) return { ok: false, pesan: `Arsip rusak: ${r.pesan}.` };
    ada = true;
    for (const row of r.rows) {
      const th = mm[1] ? Number(mm[1]) : row.tahun;
      if (!Number.isInteger(th)) return { ok: false, pesan: `Arsip rusak: baris tanpa tahun di sheet ${nama}.` };
      pastikan(th)[mm[2]].push({ ...row, tahun: th });
    }
    if (mm[1]) pastikan(Number(mm[1]));
  }
  if (!ada) return { ok: false, pesan: 'Arsip tidak berisi sheet tim, anggota, atau pt.' };
  return { ok: true, db: new Map([...db.entries()].sort((a, b) => a[0] - b[0])) };
}

/** Masukkan arsip satu tahun ke database; tahun yang sama diganti seluruhnya. Database lama tidak diubah. */
export function gabungArsip(db, arsip) {
  const baru = new Map(db);
  const diganti = baru.has(arsip.tahun);
  baru.set(arsip.tahun, arsip);
  return { db: new Map([...baru.entries()].sort((a, b) => a[0] - b[0])), diganti };
}
