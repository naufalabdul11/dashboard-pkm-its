// Data publik pengumuman PKM nasional (data/nasional.js, dibuat tools/olah_nasional.py): peringkat PT, total nasional,
// per bidang, klasemen medali, dan profil PT antar-tahun. Fungsi murni, tanpa DOM.

export const JENIS = ['pendanaan', 'insentif', 'pimnas'];
const MEDALI = ['emas', 'perak', 'perunggu', 'favorit'];
/** Nama lembaga pendidikan tinggi (data nasional memuat juga STKIP, IKIP, dsb.). */
export const POLA_LEMBAGA = /^((Universitas|Institut|Politeknik|Sekolah Tinggi|S\.T\.|Akademi|AMIK|STIKES|STIE|STMIK|STKIP|STIKI|STISIPOL|Stba|IKIP|IPB)(?!\p{L})[\p{L}\p{N} .,'`()&/-]{0,140}|[\p{L} .'-]{2,60} (University|Institute|Polytechnic))$/u;
const POLA_KODE = /^(\d{6}|NAMA:.+)$/;

const angka = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Nama tampil PT dari kode (kunci "NAMA:<nama>" untuk PT tanpa kode di dokumen lama). */
export function namaPT(N, kode) {
  return kode.startsWith('NAMA:') ? kode.slice(5) : N.pt[kode]?.nama || kode;
}

export function tahunTersedia(N) {
  return Object.keys(N.tahun).map(Number).sort((a, b) => b - a);
}

/** Tahun yang dibuka pertama: terbaru yang sudah punya data PIMNAS (musim lengkap), atau terbaru bila tidak ada. */
export function tahunAwal(N) {
  const t = tahunTersedia(N);
  return t.find((th) => N.tahun[th].pimnas) ?? t[0];
}

/** Peringkat kompetisi: nilai sama berbagi peringkat (1, 2, 2, 4). */
function beriPeringkat(baris, nilai) {
  baris.forEach((b) => { b.peringkat = 1 + baris.filter((x) => nilai(x) > nilai(b)).length; });
  return baris;
}

function urutan(N, tahun, jenis) {
  const data = N.tahun[tahun]?.[jenis];
  if (!data) return null;
  const baris = Object.entries(data).map(([kode, v]) => ({ kode, nama: namaPT(N, kode), total: v.total }))
    .sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama, 'id'));
  return beriPeringkat(baris, (x) => x.total);
}

/** n besar PT untuk satu jenis pengumuman; null bila tahun itu belum ada datanya. */
export function teratas(N, tahun, jenis, n = 10) {
  return urutan(N, tahun, jenis)?.slice(0, n) ?? null;
}

/** Total nasional per jenis: {judul, pt, dana}; null untuk jenis tanpa data. */
export function totalNasional(N, tahun) {
  const t = N.tahun[tahun] || {};
  return Object.fromEntries(JENIS.map((j) => {
    const d = t[j];
    if (!d) return [j, null];
    const v = Object.values(d);
    const dana = v.some((x) => angka(x.dana)) ? v.reduce((s, x) => s + (x.dana || 0), 0) : null;
    // danaLengkap: semua PT mencantumkan dana (Vokasi 2022/2024 hanya total judul, tanpa dana)
    return [j, { judul: v.reduce((s, x) => s + x.total, 0), pt: v.length, dana, danaLengkap: dana !== null && v.every((x) => angka(x.dana)) }];
  }));
}

/** Total nasional per bidang; judul dari dokumen tanpa rincian bidang (Vokasi 2022/2024) dihitung terpisah. */
export function perBidang(N, tahun, jenis) {
  const d = N.tahun[tahun]?.[jenis];
  if (!d) return null;
  const bidang = {};
  let tanpaRincian = 0;
  for (const v of Object.values(d)) {
    const rinci = Object.values(v.bidang || {}).reduce((s, x) => s + x, 0);
    for (const [b, n] of Object.entries(v.bidang || {})) bidang[b] = (bidang[b] || 0) + n;
    tanpaRincian += v.total - rinci;
  }
  return { bidang: Object.fromEntries(Object.entries(bidang).sort((a, b) => b[1] - a[1])), tanpaRincian };
}

/** Tahun terakhir yang juara umumnya dihitung dari perolehan emas (Pedoman PIMNAS 36 dan 37). */
const EMAS_SAMPAI = 2024;

/**
 * Klasemen medali; null bila tahun itu belum ada data medali. Aturan juara umum berbeda per tahun:
 * - 'emas' (sampai 2024): nilai = 0,8·3·emas presentasi + 0,2·3·emas poster; seri dipecah nilai perak, lalu perunggu.
 * - 'skor' (2025): 0,8·(3E+2P+1B) presentasi + 0,2·(3E+2P+1B) poster, seperti template awarding.
 */
export function klasemenMedali(N, tahun) {
  const t = N.tahun[tahun];
  if (!t?.medali) return null;
  const aturan = Number(tahun) <= EMAS_SAMPAI ? 'emas' : 'skor';
  const baris = Object.entries(t.medali).map(([kode, m]) => {
    const jumlah = (k) => (m.presentasi?.[k] || 0) + (m.poster?.[k] || 0);
    const bobot = (k) => 8 * (m.presentasi?.[k] || 0) + 2 * (m.poster?.[k] || 0); // ×10 supaya perbandingan memakai bilangan bulat
    return { kode, nama: namaPT(N, kode), ...Object.fromEntries(MEDALI.map((k) => [k, jumlah(k)])),
      emasPresentasi: m.presentasi?.emas || 0, emasPoster: m.poster?.emas || 0, skor: m.skor,
      nilai: aturan === 'emas' ? (3 * bobot('emas')) / 10 : m.skor,
      urut: aturan === 'emas' ? [bobot('emas'), bobot('perak'), bobot('perunggu')] : [m.skor] };
  });
  const banding = (a, b) => { const i = a.urut.findIndex((x, n) => x !== b.urut[n]); return i < 0 ? 0 : b.urut[i] - a.urut[i]; };
  baris.sort((a, b) => banding(a, b) || a.nama.localeCompare(b.nama, 'id'));
  for (const b of baris) b.peringkat = 1 + baris.filter((x) => banding(x, b) < 0).length;
  return { sumber: t.sumberMedali || null, aturan, baris };
}

/** Tren satu PT di semua tahun: {total, peringkat, dari} per jenis (0 bila tidak muncul), null bila jenis belum ada datanya. */
export function profilPT(N, kode) {
  return tahunTersedia(N).reverse().map((tahun) => {
    const baris = { tahun };
    for (const j of JENIS) {
      const u = urutan(N, tahun, j);
      if (!u) { baris[j] = null; continue; }
      const r = u.find((x) => x.kode === kode);
      baris[j] = { total: r?.total ?? 0, peringkat: r?.peringkat ?? null, dari: u.length };
    }
    const k = klasemenMedali(N, tahun);
    const m = k?.baris.find((x) => x.kode === kode);
    baris.medali = k ? { skor: m?.nilai ?? 0, peringkat: m?.peringkat ?? null, dari: k.baris.length } : null;
    return baris;
  });
}

/** Cari PT lewat nama atau alias (tanpa membedakan huruf besar). */
export function cariPT(N, q) {
  const t = String(q || '').trim().toLowerCase();
  if (!t) return [];
  const hasil = [];
  for (const [kode, v] of Object.entries(N.pt)) {
    const nama = [v.nama, ...(v.alias || [])].map((x) => x.toLowerCase());
    if (nama.some((x) => x === t)) return [{ kode, nama: v.nama }];
    if (nama.some((x) => x.includes(t))) hasil.push({ kode, nama: v.nama });
  }
  return hasil.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

const KUNCI = { akar: ['versi', 'dibuat', 'sumber', 'pt', 'tahun'], tahun: ['pendanaan', 'insentif', 'pimnas', 'medali', 'sumberMedali', 'catatan'],
  entri: ['total', 'bidang', 'dana', 'tanpaRincian'], medali: ['presentasi', 'poster', 'skor'], sumber: ['tahun', 'jenis', 'jalur', 'berkas', 'url'] };
const POLA_BIDANG = /^[A-Z]{1,4}$/;
const POLA_CATATAN = /^[\p{L}\p{N} .,:;()'/+–-]{1,240}$/u;
const POLA_BERKAS = /^[\p{L}\p{N} .,()_-]{1,120}\.(pdf|xlsx|csv)$/u;
const POLA_URL = /^https:\/\/[\w.-]+\/[^\s<>"']*$/;
/** Deret 8 digit atau lebih (NIM, NRP, NIDN, nomor HP) tidak boleh ada di teks data publik. */
const tanpaNomor = (t) => !/\d{8,}/.test(String(t));

/** Pemeriksa privasi: hanya kunci yang diizinkan, angka, kode PT, dan nama lembaga. {ok, masalah[]} */
export function periksaNasional(N) {
  const masalah = [];
  const salah = (p) => { if (masalah.length < 20) masalah.push(p); };
  const hanya = (o, izin, jalur) => { for (const k of Object.keys(o || {})) if (!izin.includes(k)) salah(`${jalur}: kunci "${k}" tidak diizinkan`); };
  if (!N || typeof N !== 'object' || !N.pt || !N.tahun) return { ok: false, masalah: ['bukan data nasional'] };
  hanya(N, KUNCI.akar, 'akar');
  for (const [kode, v] of Object.entries(N.pt)) {
    if (!/^\d{6}$/.test(kode)) salah(`pt ${kode}: kode bukan 6 digit`);
    hanya(v, ['nama', 'alias'], `pt ${kode}`);
    for (const n of [v.nama, ...(v.alias || [])]) if (typeof n !== 'string' || !POLA_LEMBAGA.test(n) || !tanpaNomor(n)) salah(`pt ${kode}: bukan nama lembaga`);
  }
  for (const s of N.sumber || []) {
    hanya(s, KUNCI.sumber, 'sumber');
    if (!POLA_BERKAS.test(s.berkas || '') || !tanpaNomor(s.berkas)) salah(`sumber: nama berkas "${String(s.berkas).slice(0, 40)}"`);
    if (!(POLA_URL.test(s.url || '') || (String(s.url).startsWith('(') && POLA_CATATAN.test(s.url) && tanpaNomor(s.url)))) salah('sumber: url tidak wajar');
  }
  for (const [th, t] of Object.entries(N.tahun)) {
    if (!/^\d{4}$/.test(th)) salah(`tahun ${th}`);
    hanya(t, KUNCI.tahun, th);
    for (const c of t.catatan || []) if (!POLA_CATATAN.test(c) || !tanpaNomor(c)) salah(`${th}: catatan tidak wajar`);
    for (const j of JENIS) {
      for (const [kode, v] of Object.entries(t[j] || {})) {
        if (!POLA_KODE.test(kode) || (kode.startsWith('NAMA:') && (!POLA_LEMBAGA.test(kode.slice(5)) || !tanpaNomor(kode)))) salah(`${th} ${j}: kunci PT "${kode}"`);
        hanya(v, KUNCI.entri, `${th} ${j} ${kode}`);
        if (!angka(v.total) || (v.dana !== null && v.dana !== undefined && !angka(v.dana))) salah(`${th} ${j} ${kode}: bukan angka`);
        for (const [b, n] of Object.entries(v.bidang || {})) if (!POLA_BIDANG.test(b) || !angka(n)) salah(`${th} ${j} ${kode}: bidang`);
      }
    }
    for (const [kode, m] of Object.entries(t.medali || {})) {
      if (!POLA_KODE.test(kode)) salah(`${th} medali: kunci PT "${kode}"`);
      hanya(m, KUNCI.medali, `${th} medali ${kode}`);
      if (!angka(m.skor)) salah(`${th} medali ${kode}: skor`);
      for (const p of ['presentasi', 'poster']) for (const [k, n] of Object.entries(m[p] || {})) if (!MEDALI.includes(k) || !angka(n)) salah(`${th} medali ${kode}: ${p}`);
    }
  }
  return { ok: masalah.length === 0, masalah };
}

/** Ringkasan satu PT pada satu tahun: {total, peringkat, dari, dana} per jenis (null bila jenis belum ada datanya) dan medali. */
export function ringkasPT(N, tahun, kode) {
  const hasil = {};
  for (const j of JENIS) {
    const u = urutan(N, tahun, j);
    if (!u) { hasil[j] = null; continue; }
    const r = u.find((x) => x.kode === kode);
    const dana = N.tahun[tahun][j][kode]?.dana;
    hasil[j] = { total: r?.total ?? 0, peringkat: r?.peringkat ?? null, dari: u.length, dana: angka(dana) ? dana : null };
  }
  const k = klasemenMedali(N, tahun);
  const m = k?.baris.find((x) => x.kode === kode);
  hasil.medali = k ? { skor: m?.nilai ?? 0, peringkat: m?.peringkat ?? null, dari: k.baris.length } : null;
  return hasil;
}

/** Banding dua PT per bidang: [{bidang, a: {pendanaan, insentif, pimnas}, b: {...}}], urut jumlah gabungan turun. */
export function bandingNasional(N, tahun, kodeA, kodeB) {
  const t = N.tahun[tahun] || {};
  const per = (kode) => {
    const h = {};
    for (const j of JENIS) for (const [b, n] of Object.entries(t[j]?.[kode]?.bidang || {})) (h[b] ||= { pendanaan: 0, insentif: 0, pimnas: 0 })[j] += n;
    return h;
  };
  const a = per(kodeA); const b = per(kodeB);
  const nol = () => ({ pendanaan: 0, insentif: 0, pimnas: 0 });
  const jumlah = (x) => x.pendanaan + x.insentif + x.pimnas;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .map((k) => ({ bidang: k, a: a[k] || nol(), b: b[k] || nol() }))
    .sort((x, y) => jumlah(y.a) + jumlah(y.b) - jumlah(x.a) - jumlah(x.b) || x.bidang.localeCompare(y.bidang));
}

/** Peringkat pendanaan nasional sebuah PT per tahun: {tahun: peringkat|null}. */
export function peringkatPerTahun(N, kode) {
  return Object.fromEntries(tahunTersedia(N).reverse().map((th) => [th, urutan(N, th, 'pendanaan')?.find((x) => x.kode === kode)?.peringkat ?? null]));
}
